<?php
/**
 * Chat de cada pedido: cliente e vendedor conversam e o comprovante do Pix
 * e enviado por aqui.
 */
class ChatController
{
    private Mensagem $mensagens;
    private Pedido $pedidos;

    public function __construct()
    {
        $this->mensagens = new Mensagem();
        $this->pedidos   = new Pedido();
    }

    /** GET /api/pedidos/{id}/mensagens?depois=12 */
    public function listar($id): void
    {
        $u = AuthMiddleware::exigirLogin();
        $pedido = $this->pedidoPermitido($u, $id);

        $depois = (int)Request::query('depois', 0);
        $lista  = $this->mensagens->doPedido((int)$pedido['id'], $depois);

        $this->mensagens->marcarLidas((int)$pedido['id'], (int)$u['id']);

        Response::ok([
            'mensagens' => array_map([$this, 'formatar'], $lista),
            'pedido'    => [
                'id'               => (int)$pedido['id'],
                'codigo'           => $pedido['codigo'],
                'total'            => (float)$pedido['total'],
                'status'           => $pedido['status'],
                'nome_ponto'       => $pedido['nome_ponto'],
                'cliente_nome'     => $pedido['cliente_nome'],
                'tipo_pagamento'   => $pedido['tipo_pagamento'],
                'pagamento_status' => $pedido['pagamento_status'],
            ],
        ]);
    }

    /**
     * POST /api/pedidos/{id}/mensagens
     * corpo: { texto, imagem (caminho vindo do upload), comprovante: true|false }
     */
    public function enviar($id): void
    {
        $u = AuthMiddleware::exigirLogin();
        $pedido = $this->pedidoPermitido($u, $id);

        $dados  = Request::corpo();
        $texto  = isset($dados['texto']) ? trim((string)$dados['texto']) : '';
        // a imagem precisa ser um arquivo que o proprio servidor salvou em /uploads/comprovantes
        $imagem = Upload::exigirCaminho($dados['imagem'] ?? null, 'comprovantes', null, 'A imagem');
        $comprovante = !empty($dados['comprovante']);

        // so conta como comprovante se de fato veio com a imagem
        if ($comprovante && !$imagem) {
            Response::erro('Envie a imagem do comprovante.', 422);
        }

        if ($texto === '' && !$imagem) {
            Response::erro('Escreva uma mensagem ou envie uma imagem.', 422);
        }
        if (mb_strlen($texto) > 600) {
            Response::erro('A mensagem e muito longa (maximo 600 caracteres).', 422);
        }

        $mensagemId = $this->mensagens->criar(
            (int)$pedido['id'],
            (int)$u['id'],
            $texto !== '' ? $texto : null,
            $imagem,
            $comprovante
        );

        // Quando o cliente manda o comprovante, o pedido passa a "aguardando
        // conferencia" e fica amarelo na lista do vendedor.
        if ($comprovante
            && $imagem
            && (int)$pedido['cliente_id'] === (int)$u['id']
            && $pedido['tipo_pagamento'] === 'pix'
            && $pedido['pagamento_status'] !== 'pago') {
            $this->pedidos->definirPagamento((int)$pedido['id'], 'comprovante_enviado');
        }

        Response::criado(
            ['mensagem' => $this->formatar($this->mensagens->porId($mensagemId))],
            $comprovante ? 'Comprovante enviado.' : 'Mensagem enviada.'
        );
    }

    // ------------------------------------------------------------------

    /** Garante que quem esta pedindo e o cliente ou o vendedor daquele pedido. */
    private function pedidoPermitido(array $u, $id): array
    {
        $id = Validator::id($id, 'Pedido');
        $p  = $this->pedidos->porId($id);
        if (!$p) Response::erro('Pedido nao encontrado.', 404);

        $ehCliente  = (int)$p['cliente_id'] === (int)$u['id'];
        $vendedorId = Auth::vendedorId();
        $ehVendedor = $vendedorId && (int)$p['vendedor_id'] === (int)$vendedorId;

        if (!$ehCliente && !$ehVendedor) {
            Response::erro('Voce nao participa desta conversa.', 403);
        }
        return $p;
    }

    private function formatar(array $m): array
    {
        return [
            'id'             => (int)$m['id'],
            'pedido_id'      => (int)$m['pedido_id'],
            'remetente_id'   => (int)$m['remetente_id'],
            'remetente_nome' => $m['remetente_nome'],
            'remetente_foto' => Upload::url($m['remetente_foto'] ?? null),
            'texto'          => $m['texto'],
            'imagem_url'     => Upload::url($m['imagem'] ?? null),
            'comprovante'    => (bool)$m['comprovante'],
            'lida'           => (bool)$m['lida'],
            'criado_em'      => $m['criado_em'],
        ];
    }
}
