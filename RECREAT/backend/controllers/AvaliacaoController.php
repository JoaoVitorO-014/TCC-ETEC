<?php
class AvaliacaoController
{
    private Avaliacao $avaliacoes;
    private Pedido $pedidos;

    public function __construct()
    {
        $this->avaliacoes = new Avaliacao();
        $this->pedidos    = new Pedido();
    }

    /** POST /api/avaliacoes  (cliente avalia um pedido ja retirado) */
    public function criar(): void
    {
        $u = AuthMiddleware::exigirCliente();
        $dados = Request::corpo();

        (new Validator($dados))
            ->obrigatorio('pedido_id', 'Pedido')
            ->obrigatorio('nota', 'Nota')->numero('nota', 'Nota', 1, 5)
            ->maximo('comentario', 400, 'Comentario')
            ->validar();

        $pedidoId = Validator::id($dados['pedido_id'], 'Pedido');
        $pedido   = $this->pedidos->porId($pedidoId);

        if (!$pedido) Response::erro('Pedido nao encontrado.', 404);
        if ((int)$pedido['cliente_id'] !== (int)$u['id']) {
            Response::erro('Voce so pode avaliar os seus proprios pedidos.', 403);
        }
        if ($pedido['status'] !== 'retirado') {
            Response::erro('A avaliacao fica liberada depois que o pedido for retirado.', 409);
        }
        if ($this->avaliacoes->porPedido($pedidoId)) {
            Response::erro('Este pedido ja foi avaliado.', 409);
        }

        $nota = (int)$dados['nota'];
        $id = $this->avaliacoes->criar(
            $pedidoId,
            (int)$u['id'],
            (int)$pedido['vendedor_id'],
            $nota,
            isset($dados['comentario']) && trim($dados['comentario']) !== '' ? trim($dados['comentario']) : null
        );

        Response::criado([
            'avaliacao_id' => $id,
            'media'        => $this->avaliacoes->media((int)$pedido['vendedor_id']),
        ], 'Obrigado pela avaliacao.');
    }

    /** GET /api/avaliacoes?vendedor_id=1 */
    public function listar(): void
    {
        $vendedorId = Validator::id(Request::query('vendedor_id'), 'Vendedor');
        Response::ok([
            'avaliacoes' => $this->formatarLista($this->avaliacoes->porVendedor($vendedorId)),
            'resumo'     => $this->avaliacoes->media($vendedorId),
        ]);
    }

    /** GET /api/avaliacoes/minhas  (vendedor ve as que recebeu) */
    public function minhas(): void
    {
        [$u, $vendedorId] = AuthMiddleware::exigirVendedor();
        Response::ok([
            'avaliacoes' => $this->formatarLista($this->avaliacoes->porVendedor($vendedorId)),
            'resumo'     => $this->avaliacoes->media($vendedorId),
        ]);
    }

    /** GET /api/avaliacoes/media/{vendedorId} */
    public function media($vendedorId): void
    {
        $id = Validator::id($vendedorId, 'Vendedor');
        Response::ok($this->avaliacoes->media($id));
    }

    private function formatarLista(array $lista): array
    {
        return array_map(function ($a) {
            $a['id']           = (int)$a['id'];
            $a['nota']         = (int)$a['nota'];
            $a['pedido_id']    = (int)$a['pedido_id'];
            $a['cliente_foto'] = Upload::url($a['cliente_foto'] ?? null);
            return $a;
        }, $lista);
    }
}
