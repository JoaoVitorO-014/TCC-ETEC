<?php
class VendedorController
{
    private Vendedor $vendedores;
    private Produto $produtos;
    private Avaliacao $avaliacoes;

    public function __construct()
    {
        $this->vendedores = new Vendedor();
        $this->produtos   = new Produto();
        $this->avaliacoes = new Avaliacao();
    }

    /** GET /api/vendedores?busca=texto */
    public function listar(): void
    {
        $busca = (string)Request::query('busca', '');
        $lista = $this->vendedores->listar($busca);
        Response::ok(['vendedores' => array_map([$this, 'formatar'], $lista)]);
    }

    /** GET /api/vendedores/mapa */
    public function mapa(): void
    {
        $lista = $this->vendedores->paraMapa();
        $pontos = array_map(function ($v) {
            return [
                'id'               => (int)$v['id'],
                'nome_ponto'       => $v['nome_ponto'],
                'descricao'        => $v['descricao'],
                'latitude'         => (float)$v['latitude'],
                'longitude'        => (float)$v['longitude'],
                'referencia'       => $v['referencia'],
                'horario'          => $v['horario'],
                'nota_media'       => (float)$v['nota_media'],
                'total_avaliacoes' => (int)$v['total_avaliacoes'],
                'aceita_pedidos'   => (bool)$v['aceita_pedidos'],
            ];
        }, $lista);

        Response::ok(['pontos' => $pontos]);
    }

    /** GET /api/vendedores/{id} */
    public function detalhe($id): void
    {
        $id = Validator::id($id, 'Vendedor');
        $v  = $this->vendedores->porId($id);
        if (!$v) Response::erro('Vendedor nao encontrado.', 404);

        Response::ok([
            'vendedor'   => $this->formatar($v),
            'produtos'   => array_map([ProdutoController::class, 'formatar'], $this->produtos->porVendedor($id, true)),
            'avaliacoes' => $this->avaliacoes->porVendedor($id, 10),
        ]);
    }

    /** GET /api/vendedores/meu  (vendedor logado) */
    public function meu(): void
    {
        [$u, $vendedorId] = AuthMiddleware::exigirVendedor();
        $v = $this->vendedores->porId($vendedorId);
        Response::ok([
            'vendedor' => $this->formatar($v, true),
            'resumo'   => $this->vendedores->resumo($vendedorId),
        ]);
    }

    /** POST /api/vendedores  (cria o ponto para um usuario vendedor que ainda nao tem) */
    public function criar(): void
    {
        // Conta unica: qualquer pessoa logada pode abrir o seu ponto de venda
        $u = AuthMiddleware::exigirLogin();
        if (Auth::vendedorId()) {
            Response::erro('Voce ja possui um ponto de venda cadastrado.', 409);
        }

        $dados = Request::corpo();
        (new Validator($dados))
            ->obrigatorio('nome_ponto', 'Nome do ponto')->minimo('nome_ponto', 3, 'Nome do ponto')->maximo('nome_ponto', 120, 'Nome do ponto')
            ->maximo('descricao', 400, 'Descricao')
            ->numero('latitude', 'Latitude', -90, 90)
            ->numero('longitude', 'Longitude', -180, 180)
            ->validar();

        $pix = $this->lerPix($dados);

        $id = $this->vendedores->criar((int)$u['id'], array_merge([
            'nome_ponto' => trim($dados['nome_ponto']),
            'descricao'  => $dados['descricao'] ?? null,
            'latitude'   => $dados['latitude'] ?? null,
            'longitude'  => $dados['longitude'] ?? null,
            'referencia' => $dados['referencia'] ?? null,
            'horario'    => $dados['horario'] ?? null,
        ], $pix));

        // a conta passa a ter perfil de vendedor tambem (continua podendo comprar)
        (new Usuario())->marcarComoVendedor((int)$u['id']);

        Response::criado(['vendedor' => $this->formatar($this->vendedores->porId($id), true)], 'Ponto de venda criado.');
    }

    /** PUT /api/vendedores/meu */
    public function atualizar(): void
    {
        [$u, $vendedorId] = AuthMiddleware::exigirVendedor();
        $atual = $this->vendedores->porId($vendedorId);
        $dados = Request::corpo();

        (new Validator($dados))
            ->obrigatorio('nome_ponto', 'Nome do ponto')->minimo('nome_ponto', 3, 'Nome do ponto')->maximo('nome_ponto', 120, 'Nome do ponto')
            ->maximo('descricao', 400, 'Descricao')
            ->maximo('referencia', 180, 'Referencia')
            ->maximo('horario', 120, 'Horario')
            ->numero('latitude', 'Latitude', -90, 90)
            ->numero('longitude', 'Longitude', -180, 180)
            ->validar();

        $pix = $this->lerPix($dados, $atual);

        $fotoCapa = array_key_exists('foto_capa', $dados)
            ? Upload::exigirCaminho($dados['foto_capa'], null, $atual['foto_capa'], 'A foto de capa')
            : $atual['foto_capa'];

        $this->vendedores->atualizar($vendedorId, array_merge($pix, [
            'nome_ponto'     => trim($dados['nome_ponto']),
            'descricao'      => $dados['descricao']  ?? $atual['descricao'],
            'latitude'       => ($dados['latitude']  ?? '') !== '' ? (float)$dados['latitude']  : $atual['latitude'],
            'longitude'      => ($dados['longitude'] ?? '') !== '' ? (float)$dados['longitude'] : $atual['longitude'],
            'referencia'     => $dados['referencia'] ?? $atual['referencia'],
            'horario'        => $dados['horario']    ?? $atual['horario'],
            'foto_capa'      => $fotoCapa,
            'aceita_pedidos' => isset($dados['aceita_pedidos']) ? (int)(bool)$dados['aceita_pedidos'] : (int)$atual['aceita_pedidos'],
        ]));

        Response::ok(['vendedor' => $this->formatar($this->vendedores->porId($vendedorId), true)], 'Ponto de venda atualizado.');
    }

    /** PUT /api/vendedores/meu/localizacao */
    public function localizacao(): void
    {
        [$u, $vendedorId] = AuthMiddleware::exigirVendedor();
        $dados = Request::corpo();

        (new Validator($dados))
            ->obrigatorio('latitude', 'Latitude')->numero('latitude', 'Latitude', -90, 90)
            ->obrigatorio('longitude', 'Longitude')->numero('longitude', 'Longitude', -180, 180)
            ->maximo('referencia', 180, 'Referencia')
            ->validar();

        $this->vendedores->atualizarLocalizacao(
            $vendedorId,
            (float)$dados['latitude'],
            (float)$dados['longitude'],
            isset($dados['referencia']) ? trim($dados['referencia']) : null
        );

        Response::ok(['vendedor' => $this->formatar($this->vendedores->porId($vendedorId), true)], 'Localizacao salva.');
    }

    /**
     * GET /api/vendedores/meus-clientes
     * Lista quem ja comprou do vendedor, com o que ainda esta em aberto.
     */
    public function clientes(): void
    {
        [$u, $vendedorId] = AuthMiddleware::exigirVendedor();
        $pedidos = new Pedido();

        $lista = array_map(function ($c) {
            return [
                'id'            => (int)$c['id'],
                'nome'          => $c['nome'],
                'telefone'      => $c['telefone'],
                'foto_url'      => Upload::url($c['foto'] ?? null),
                'total_pedidos' => (int)$c['total_pedidos'],
                'total_gasto'   => (float)$c['total_gasto'],
                'em_aberto'     => (int)$c['em_aberto'],
                'ultima_compra' => $c['ultima_compra'],
            ];
        }, $pedidos->clientesDoVendedor($vendedorId));

        Response::ok(['clientes' => $lista]);
    }

    /** Le e valida os campos do Pix enviados pelo app. */
    private function lerPix(array $dados, ?array $atual = null): array
    {
        $aceitaPix = array_key_exists('aceita_pix', $dados)
            ? (int)filter_var($dados['aceita_pix'], FILTER_VALIDATE_BOOLEAN)
            : (int)($atual['aceita_pix'] ?? 0);

        $aceitaRetirada = array_key_exists('aceita_retirada', $dados)
            ? (int)filter_var($dados['aceita_retirada'], FILTER_VALIDATE_BOOLEAN)
            : (int)($atual['aceita_retirada'] ?? 1);

        $chave  = array_key_exists('chave_pix', $dados) ? trim((string)$dados['chave_pix']) : (string)($atual['chave_pix'] ?? '');
        $tipo   = array_key_exists('tipo_chave_pix', $dados) ? $dados['tipo_chave_pix'] : ($atual['tipo_chave_pix'] ?? null);
        $nome   = array_key_exists('nome_recebedor', $dados) ? trim((string)$dados['nome_recebedor']) : (string)($atual['nome_recebedor'] ?? '');
        $cidade = array_key_exists('cidade_recebedor', $dados) ? trim((string)$dados['cidade_recebedor']) : (string)($atual['cidade_recebedor'] ?? 'IPAUSSU');

        $tiposValidos = ['cpf', 'cnpj', 'email', 'telefone', 'aleatoria'];
        if ($tipo !== null && $tipo !== '' && !in_array($tipo, $tiposValidos, true)) {
            Response::erro('Tipo de chave Pix invalido.', 422, ['permitidos' => $tiposValidos]);
        }

        if ($aceitaPix) {
            if ($chave === '') {
                Response::erro('Para aceitar Pix voce precisa informar a sua chave.', 422, [
                    'erros' => ['chave_pix' => 'Informe a sua chave Pix.'],
                ]);
            }
            if (!Pix::chaveValida($chave, $tipo ?: null)) {
                Response::erro('A chave Pix nao confere com o tipo escolhido.', 422, [
                    'erros' => ['chave_pix' => 'Confira a chave e o tipo selecionado.'],
                ]);
            }
            if ($nome === '') {
                Response::erro('Informe o nome que aparece na sua conta do banco.', 422, [
                    'erros' => ['nome_recebedor' => 'Informe o nome do recebedor.'],
                ]);
            }
        }

        if (!$aceitaPix && !$aceitaRetirada) {
            Response::erro('Escolha pelo menos uma forma de pagamento.', 422);
        }

        return [
            'chave_pix'        => $chave !== '' ? $chave : null,
            'tipo_chave_pix'   => $tipo ?: null,
            'nome_recebedor'   => $nome !== '' ? $nome : null,
            'cidade_recebedor' => $cidade !== '' ? $cidade : 'IPAUSSU',
            'aceita_pix'       => $aceitaPix,
            'aceita_retirada'  => $aceitaRetirada,
        ];
    }

    /**
     * Normaliza tipos para o app (evita string onde deveria ser numero).
     * A chave Pix so vai completa para o dono do ponto; para os outros vai
     * apenas a informacao de quais formas de pagamento ele aceita.
     */
    public function formatar(array $v, bool $completo = false): array
    {
        $v['id']               = (int)$v['id'];
        $v['usuario_id']       = (int)$v['usuario_id'];
        $v['latitude']         = $v['latitude']  !== null ? (float)$v['latitude']  : null;
        $v['longitude']        = $v['longitude'] !== null ? (float)$v['longitude'] : null;
        $v['nota_media']       = (float)$v['nota_media'];
        $v['total_avaliacoes'] = (int)$v['total_avaliacoes'];
        $v['aceita_pedidos']   = (bool)$v['aceita_pedidos'];
        $v['aceita_pix']       = (bool)($v['aceita_pix'] ?? 0);
        $v['aceita_retirada']  = (bool)($v['aceita_retirada'] ?? 1);
        $v['foto_url']         = Upload::url($v['foto'] ?? null);
        $v['capa_url']         = Upload::url($v['foto_capa'] ?? null);

        if (!$completo) {
            unset($v['chave_pix'], $v['tipo_chave_pix'], $v['nome_recebedor'], $v['cidade_recebedor']);
        }
        return $v;
    }
}
