<?php
class PedidoController
{
    private Pedido $pedidos;
    private Vendedor $vendedores;

    public function __construct()
    {
        $this->pedidos    = new Pedido();
        $this->vendedores = new Vendedor();
    }

    /** POST /api/pedidos  (cliente cria o agendamento) */
    public function criar(): void
    {
        $u = AuthMiddleware::exigirCliente();
        $dados = Request::corpo();

        (new Validator($dados))
            ->obrigatorio('vendedor_id', 'Vendedor')
            ->obrigatorio('data_retirada', 'Data de retirada')->data('data_retirada', 'Data de retirada')
            ->obrigatorio('horario_retirada', 'Horario de retirada')->hora('horario_retirada', 'Horario de retirada')
            ->obrigatorio('itens', 'Itens do pedido')
            ->maximo('observacao', 300, 'Observacao')
            ->validar();

        $vendedorId = Validator::id($dados['vendedor_id'], 'Vendedor');
        $vendedor   = $this->vendedores->porId($vendedorId);

        if (!$vendedor) {
            Response::erro('Vendedor nao encontrado.', 404);
        }
        if (!(int)$vendedor['aceita_pedidos']) {
            Response::erro('Este vendedor esta com os pedidos pausados no momento.', 409);
        }
        // Conta unica: a pessoa pode vender e comprar, mas nao de si mesma
        if ((int)$vendedor['usuario_id'] === (int)$u['id']) {
            Response::erro('Voce nao pode fazer um pedido no seu proprio ponto de venda.', 422);
        }

        // Forma de pagamento escolhida pelo cliente
        $tipoPagamento = (string)($dados['tipo_pagamento'] ?? 'retirada');
        if (!in_array($tipoPagamento, ['retirada', 'pix'], true)) {
            Response::erro('Forma de pagamento invalida.', 422);
        }
        if ($tipoPagamento === 'pix') {
            if (!(int)$vendedor['aceita_pix'] || empty($vendedor['chave_pix'])) {
                Response::erro('Este vendedor nao esta aceitando Pix no momento.', 409);
            }
        } elseif (!(int)$vendedor['aceita_retirada']) {
            Response::erro('Este vendedor aceita apenas pagamento por Pix.', 409);
        }
        if (!is_array($dados['itens']) || count($dados['itens']) === 0) {
            Response::erro('Adicione pelo menos um produto ao carrinho.', 422);
        }
        if (count($dados['itens']) > 30) {
            Response::erro('O pedido tem itens demais.', 422);
        }

        // A retirada precisa ser no futuro
        $quando = strtotime($dados['data_retirada'] . ' ' . $dados['horario_retirada']);
        if ($quando === false || $quando < time() - 300) {
            Response::erro('Escolha uma data e um horario que ainda nao passaram.', 422);
        }
        if ($quando > strtotime('+30 days')) {
            Response::erro('O agendamento pode ser feito com no maximo 30 dias de antecedencia.', 422);
        }

        try {
            $novo = $this->pedidos->criar(
                (int)$u['id'],
                $vendedorId,
                $dados['itens'],
                $dados['data_retirada'],
                strlen($dados['horario_retirada']) === 5 ? $dados['horario_retirada'] . ':00' : $dados['horario_retirada'],
                isset($dados['observacao']) ? trim($dados['observacao']) : null,
                $tipoPagamento
            );
        } catch (RuntimeException $e) {
            Response::erro($e->getMessage(), 422);
            return;
        } catch (Throwable $e) {
            Response::erro('Nao foi possivel registrar o pedido.', 500, DEBUG ? ['detalhe' => $e->getMessage()] : []);
            return;
        }

        Response::criado(['pedido' => $this->montar($this->pedidos->porId($novo['id']))], 'Agendamento confirmado.');
    }

    /** GET /api/pedidos?filtro=ativos|historico|status */
    public function listar(): void
    {
        $u = AuthMiddleware::exigirLogin();
        $filtro = Request::query('filtro');
        $data   = Request::query('data');

        // Conta unica: o app diz de que lado esta olhando (como=vendedor|cliente).
        // Sem o parametro, quem tem ponto de venda ve as vendas.
        $como       = Request::query('como');
        $vendedorId = Auth::vendedorId();
        $comoVendedor = $como === 'vendedor' || ($como === null && $vendedorId);

        if ($comoVendedor) {
            if (!$vendedorId) Response::ok(['pedidos' => []]);
            $lista = $this->pedidos->doVendedor($vendedorId, $filtro, $data);
        } else {
            $lista = $this->pedidos->doCliente((int)$u['id'], $filtro);
        }

        Response::ok(['pedidos' => array_map([$this, 'montarResumo'], $lista)]);
    }

    /** GET /api/pedidos/{id} */
    public function detalhe($id): void
    {
        $u  = AuthMiddleware::exigirLogin();
        $id = Validator::id($id, 'Pedido');
        $p  = $this->pedidos->porId($id);

        if (!$p) Response::erro('Pedido nao encontrado.', 404);
        $this->garantirAcesso($u, $p);

        Response::ok(['pedido' => $this->montar($p)]);
    }

    /** PUT /api/pedidos/{id}/status  (vendedor) */
    public function alterarStatus($id): void
    {
        [$u, $vendedorId] = AuthMiddleware::exigirVendedor();
        $id = Validator::id($id, 'Pedido');
        $p  = $this->pedidos->porId($id);

        if (!$p) Response::erro('Pedido nao encontrado.', 404);
        if ((int)$p['vendedor_id'] !== $vendedorId) {
            Response::erro('Este pedido nao pertence ao seu ponto de venda.', 403);
        }

        $novo = (string)Request::campo('status', '');
        if (!in_array($novo, Pedido::STATUS, true)) {
            Response::erro('Status invalido.', 422, ['permitidos' => Pedido::STATUS]);
        }

        $permitidos = Pedido::FLUXO_VENDEDOR[$p['status']] ?? [];
        if (!in_array($novo, $permitidos, true)) {
            Response::erro(
                'Nao e possivel mudar de "' . self::rotulo($p['status']) . '" para "' . self::rotulo($novo) . '".',
                409,
                ['permitidos' => $permitidos]
            );
        }

        $this->pedidos->alterarStatus($id, $novo);
        Response::ok(['pedido' => $this->montar($this->pedidos->porId($id))], 'Status atualizado.');
    }

    /** PUT /api/pedidos/{id}/cancelar  (cliente cancela enquanto ainda da tempo) */
    public function cancelar($id): void
    {
        $u  = AuthMiddleware::exigirLogin();
        $id = Validator::id($id, 'Pedido');
        $p  = $this->pedidos->porId($id);

        if (!$p) Response::erro('Pedido nao encontrado.', 404);
        $this->garantirAcesso($u, $p);

        if ($this->ehCliente($u, $p) && !in_array($p['status'], ['pendente', 'aceito'], true)) {
            Response::erro('Este pedido nao pode mais ser cancelado. Fale com o vendedor.', 409);
        }
        if (in_array($p['status'], ['retirado', 'cancelado', 'recusado'], true)) {
            Response::erro('Este pedido ja foi finalizado.', 409);
        }

        $this->pedidos->alterarStatus($id, 'cancelado');
        Response::ok(['pedido' => $this->montar($this->pedidos->porId($id))], 'Pedido cancelado.');
    }

    /** PUT /api/pedidos/{id}/agendamento  (cliente muda data/hora antes de o vendedor aceitar) */
    public function reagendar($id): void
    {
        $u  = AuthMiddleware::exigirCliente();
        $id = Validator::id($id, 'Pedido');
        $p  = $this->pedidos->porId($id);

        if (!$p) Response::erro('Pedido nao encontrado.', 404);
        if ((int)$p['cliente_id'] !== (int)$u['id']) Response::erro('Acesso negado.', 403);
        if ($p['status'] !== 'pendente') {
            Response::erro('So da para remarcar enquanto o pedido esta pendente.', 409);
        }

        $dados = Request::corpo();
        (new Validator($dados))
            ->obrigatorio('data_retirada', 'Data de retirada')->data('data_retirada', 'Data de retirada')
            ->obrigatorio('horario_retirada', 'Horario de retirada')->hora('horario_retirada', 'Horario de retirada')
            ->validar();

        $quando = strtotime($dados['data_retirada'] . ' ' . $dados['horario_retirada']);
        if ($quando === false || $quando < time() - 300) {
            Response::erro('Escolha uma data e um horario que ainda nao passaram.', 422);
        }
        if ($quando > strtotime('+30 days')) {
            Response::erro('O agendamento pode ser feito com no maximo 30 dias de antecedencia.', 422);
        }

        $this->pedidos->reagendar($id, $dados['data_retirada'], $dados['horario_retirada']);
        Response::ok(['pedido' => $this->montar($this->pedidos->porId($id))], 'Agendamento remarcado.');
    }

    /** GET /api/pedidos/agenda  (vendedor) */
    public function agenda(): void
    {
        [$u, $vendedorId] = AuthMiddleware::exigirVendedor();
        $lista = $this->pedidos->agenda($vendedorId);

        $agrupado = [];
        foreach ($lista as $p) {
            $data = $p['data_retirada'];
            if (!isset($agrupado[$data])) $agrupado[$data] = ['data' => $data, 'pedidos' => []];
            $agrupado[$data]['pedidos'][] = [
                'id'               => (int)$p['id'],
                'codigo'           => $p['codigo'],
                'horario_retirada' => substr($p['horario_retirada'], 0, 5),
                'status'           => $p['status'],
                'status_rotulo'    => self::rotulo($p['status']),
                'total'            => (float)$p['total'],
                'itens'            => (int)$p['itens'],
                'cliente_nome'     => $p['cliente_nome'],
            ];
        }

        Response::ok(['agenda' => array_values($agrupado)]);
    }

    // ------------------------------------------------------------------

    /**
     * O pedido pode ser aberto por quem comprou OU por quem vendeu.
     * Como a conta e unica, testamos os dois lados.
     */
    private function garantirAcesso(array $u, array $pedido): void
    {
        if ((int)$pedido['cliente_id'] === (int)$u['id']) return;

        $vendedorId = Auth::vendedorId();
        if ($vendedorId && (int)$pedido['vendedor_id'] === (int)$vendedorId) return;

        Response::erro('Acesso negado.', 403);
    }

    /** Diz se quem esta pedindo e o cliente daquele pedido. */
    private function ehCliente(array $u, array $pedido): bool
    {
        return (int)$pedido['cliente_id'] === (int)$u['id'];
    }

    private function montarResumo(array $p): array
    {
        return [
            'id'               => (int)$p['id'],
            'codigo'           => $p['codigo'],
            'vendedor_id'      => (int)$p['vendedor_id'],
            'nome_ponto'       => $p['nome_ponto'],
            'cliente_nome'     => $p['cliente_nome'],
            'data_retirada'    => $p['data_retirada'],
            'horario_retirada' => substr($p['horario_retirada'], 0, 5),
            'total'            => (float)$p['total'],
            'status'           => $p['status'],
            'status_rotulo'    => self::rotulo($p['status']),
            'avaliado'         => (int)$p['avaliado'] > 0,
            'criado_em'        => $p['criado_em'],
            'tipo_pagamento'   => $p['tipo_pagamento'],
            'pagamento_status' => $p['pagamento_status'],
            'pagamento_rotulo' => self::rotuloPagamento($p['tipo_pagamento'], $p['pagamento_status']),
            'pagamento_cor'    => self::corPagamento($p['tipo_pagamento'], $p['pagamento_status']),
            'pago'             => $p['pagamento_status'] === 'pago',
            'pago_em'          => $p['pago_em'],
            'tem_chat'         => (int)$p['mensagens'] > 0,
        ];
    }

    /**
     * A cor que o vendedor ve na lista:
     *   azul    = vai pagar na retirada
     *   amarelo = escolheu Pix e ainda nao foi confirmado
     *   verde   = pago
     */
    public static function corPagamento(string $tipo, string $situacao): string
    {
        if ($situacao === 'pago') return 'verde';
        return $tipo === 'pix' ? 'amarelo' : 'azul';
    }

    public static function rotuloPagamento(string $tipo, string $situacao): string
    {
        if ($situacao === 'pago') {
            return $tipo === 'pix' ? 'Pix confirmado' : 'Pago na retirada';
        }
        if ($tipo === 'pix') {
            return $situacao === 'comprovante_enviado'
                ? 'Pix - comprovante enviado'
                : 'Pix - aguardando pagamento';
        }
        return 'Paga na retirada';
    }

    private function montar(array $p): array
    {
        $base = $this->montarResumo($p);
        return array_merge($base, [
            'cliente_id'      => (int)$p['cliente_id'],
            'cliente_telefone'=> $p['cliente_telefone'],
            'referencia'      => $p['referencia'],
            'latitude'        => $p['latitude']  !== null ? (float)$p['latitude']  : null,
            'longitude'       => $p['longitude'] !== null ? (float)$p['longitude'] : null,
            'forma_pagamento' => $p['forma_pagamento'],
            'observacao'      => $p['observacao'],
            'atualizado_em'   => $p['atualizado_em'],
            'proximos_status' => Pedido::FLUXO_VENDEDOR[$p['status']] ?? [],
            'pix'             => $this->montarPix($p),
            'itens'           => array_map(function ($i) {
                return [
                    'id'             => (int)$i['id'],
                    'produto_id'     => $i['produto_id'] !== null ? (int)$i['produto_id'] : null,
                    'nome_produto'   => $i['nome_produto'],
                    'preco_unitario' => (float)$i['preco_unitario'],
                    'quantidade'     => (int)$i['quantidade'],
                    'subtotal'       => (float)$i['subtotal'],
                    'imagem_url'     => Upload::url($i['imagem'] ?? null),
                ];
            }, $this->pedidos->itens((int)$p['id'])),
        ]);
    }

    /**
     * PUT /api/pedidos/{id}/pagamento   (somente o vendedor)
     * corpo: { pago: true|false }
     *
     * E aqui que o vendedor, depois de conferir no banco que o dinheiro caiu,
     * muda o pedido de amarelo para verde.
     */
    public function alterarPagamento($id): void
    {
        [$u, $vendedorId] = AuthMiddleware::exigirVendedor();
        $id = Validator::id($id, 'Pedido');
        $p  = $this->pedidos->porId($id);

        if (!$p) Response::erro('Pedido nao encontrado.', 404);
        if ((int)$p['vendedor_id'] !== $vendedorId) {
            Response::erro('Este pedido nao pertence ao seu ponto de venda.', 403);
        }

        $dados = Request::corpo();
        if (!array_key_exists('pago', $dados)) {
            Response::erro('Informe se o pagamento foi recebido.', 422);
        }
        $pago = filter_var($dados['pago'], FILTER_VALIDATE_BOOLEAN);

        if ($pago) {
            if (in_array($p['status'], ['cancelado', 'recusado'], true)) {
                Response::erro('Um pedido cancelado ou recusado nao pode ser marcado como pago.', 409);
            }
            $this->pedidos->definirPagamento($id, 'pago');
            $mensagem = 'Pagamento confirmado.';
        } else {
            // volta para o amarelo/azul conforme a forma escolhida
            $volta = ($p['tipo_pagamento'] === 'pix' && (int)$p['mensagens'] > 0)
                ? 'comprovante_enviado'
                : 'pendente';
            $this->pedidos->definirPagamento($id, $volta);
            $mensagem = 'Confirmacao desfeita.';
        }

        Response::ok(['pedido' => $this->montar($this->pedidos->porId($id))], $mensagem);
    }

    /** Monta o Pix Copia e Cola do pedido (so quando o cliente escolheu Pix). */
    private function montarPix(array $p): ?array
    {
        if ($p['tipo_pagamento'] !== 'pix' || empty($p['chave_pix'])) {
            return null;
        }

        $chave = Pix::normalizar((string)$p['chave_pix'], $p['tipo_chave_pix'] ?? null);
        $nome  = $p['nome_recebedor'] ?: $p['nome_ponto'];

        return [
            'chave'     => $chave,
            'tipo'      => $p['tipo_chave_pix'],
            'recebedor' => $nome,
            'cidade'    => $p['cidade_recebedor'] ?: 'IPAUSSU',
            'valor'     => (float)$p['total'],
            'copia_cola' => Pix::payload(
                $chave,
                $nome,
                (string)($p['cidade_recebedor'] ?: 'IPAUSSU'),
                (float)$p['total'],
                (string)$p['codigo']
            ),
        ];
    }

    public static function rotulo(string $status): string
    {
        $mapa = [
            'pendente'   => 'Aguardando confirmacao',
            'aceito'     => 'Aceito',
            'em_preparo' => 'Em preparo',
            'pronto'     => 'Pronto para retirada',
            'retirado'   => 'Retirado',
            'cancelado'  => 'Cancelado',
            'recusado'   => 'Recusado',
        ];
        return $mapa[$status] ?? $status;
    }
}
