<?php
class ProdutoController
{
    private Produto $produtos;

    public function __construct()
    {
        $this->produtos = new Produto();
    }

    /** GET /api/produtos?vendedor_id=1  ou  ?busca=coxinha */
    public function listar(): void
    {
        $vendedorId = Request::query('vendedor_id');
        $busca      = (string)Request::query('busca', '');

        if ($vendedorId !== null && $vendedorId !== '') {
            $lista = $this->produtos->porVendedor(Validator::id($vendedorId, 'Vendedor'), true);
        } elseif ($busca !== '') {
            $lista = $this->produtos->buscar($busca);
        } else {
            Response::erro('Informe vendedor_id ou busca.', 400);
            return;
        }

        Response::ok(['produtos' => array_map([self::class, 'formatar'], $lista)]);
    }

    /** GET /api/produtos/meus  (cardapio completo do vendedor logado) */
    public function meus(): void
    {
        [$u, $vendedorId] = AuthMiddleware::exigirVendedor();
        $lista = $this->produtos->porVendedor($vendedorId, false);
        Response::ok(['produtos' => array_map([self::class, 'formatar'], $lista)]);
    }

    /** GET /api/produtos/{id} */
    public function detalhe($id): void
    {
        $id = Validator::id($id, 'Produto');
        $p  = $this->produtos->porId($id);
        if (!$p) Response::erro('Produto nao encontrado.', 404);
        Response::ok(['produto' => self::formatar($p)]);
    }

    /** POST /api/produtos */
    public function criar(): void
    {
        [$u, $vendedorId] = AuthMiddleware::exigirVendedor();
        $dados = Request::corpo();

        (new Validator($dados))
            ->obrigatorio('nome', 'Nome')->minimo('nome', 2, 'Nome')->maximo('nome', 120, 'Nome')
            ->maximo('descricao', 400, 'Descricao')
            ->obrigatorio('preco', 'Preco')->numero('preco', 'Preco', 0.01, 9999)
            ->validar();

        $categoriaId = $this->categoriaValida($dados['categoria_id'] ?? null);
        $imagem      = Upload::exigirCaminho($dados['imagem'] ?? null, 'produtos', null, 'A foto do produto');

        $id = $this->produtos->criar($vendedorId, [
            'categoria_id' => $categoriaId,
            'nome'         => trim($dados['nome']),
            'descricao'    => isset($dados['descricao']) ? trim($dados['descricao']) : null,
            'preco'        => round((float)$dados['preco'], 2),
            'imagem'       => $imagem,
            'disponivel'   => isset($dados['disponivel']) ? (int)(bool)$dados['disponivel'] : 1,
        ]);

        Response::criado(['produto' => self::formatar($this->produtos->porId($id))], 'Produto cadastrado.');
    }

    /** PUT /api/produtos/{id} */
    public function atualizar($id): void
    {
        [$u, $vendedorId] = AuthMiddleware::exigirVendedor();
        $id = Validator::id($id, 'Produto');

        if (!$this->produtos->pertenceAo($id, $vendedorId)) {
            Response::erro('Este produto nao pertence ao seu cardapio.', 403);
        }

        $atual = $this->produtos->porId($id);
        $dados = Request::corpo();

        (new Validator($dados))
            ->obrigatorio('nome', 'Nome')->minimo('nome', 2, 'Nome')->maximo('nome', 120, 'Nome')
            ->maximo('descricao', 400, 'Descricao')
            ->obrigatorio('preco', 'Preco')->numero('preco', 'Preco', 0.01, 9999)
            ->validar();

        // so aceita um caminho gerado pelo servidor (ou o mesmo que ja estava salvo)
        $imagemNova = array_key_exists('imagem', $dados)
            ? Upload::exigirCaminho($dados['imagem'], 'produtos', $atual['imagem'], 'A foto do produto')
            : $atual['imagem'];

        $this->produtos->atualizar($id, [
            'categoria_id' => $this->categoriaValida($dados['categoria_id'] ?? $atual['categoria_id']),
            'nome'         => trim($dados['nome']),
            'descricao'    => isset($dados['descricao']) ? trim($dados['descricao']) : null,
            'preco'        => round((float)$dados['preco'], 2),
            'imagem'       => $imagemNova,
            'disponivel'   => isset($dados['disponivel']) ? (int)(bool)$dados['disponivel'] : (int)$atual['disponivel'],
        ]);

        // a foto antiga so e apagada depois de salvar, e se mais ninguem a usa
        if ($imagemNova !== $atual['imagem']) {
            Upload::remover($atual['imagem']);
        }

        Response::ok(['produto' => self::formatar($this->produtos->porId($id))], 'Produto atualizado.');
    }

    /** PUT /api/produtos/{id}/disponibilidade */
    public function disponibilidade($id): void
    {
        [$u, $vendedorId] = AuthMiddleware::exigirVendedor();
        $id = Validator::id($id, 'Produto');

        if (!$this->produtos->pertenceAo($id, $vendedorId)) {
            Response::erro('Este produto nao pertence ao seu cardapio.', 403);
        }

        $disponivel = (int)(bool)Request::campo('disponivel', 1);
        $this->produtos->alternarDisponibilidade($id, $disponivel);

        Response::ok(
            ['produto' => self::formatar($this->produtos->porId($id))],
            $disponivel ? 'Produto disponivel.' : 'Produto pausado.'
        );
    }

    /** DELETE /api/produtos/{id} */
    public function excluir($id): void
    {
        [$u, $vendedorId] = AuthMiddleware::exigirVendedor();
        $id = Validator::id($id, 'Produto');

        if (!$this->produtos->pertenceAo($id, $vendedorId)) {
            Response::erro('Este produto nao pertence ao seu cardapio.', 403);
        }

        $atual = $this->produtos->porId($id);
        $this->produtos->excluir($id);
        Upload::remover($atual['imagem'] ?? null); // depois do DELETE: so apaga se ninguem mais usa

        Response::ok(null, 'Produto removido.');
    }

    private function categoriaValida($valor): ?int
    {
        if ($valor === null || $valor === '') return null;
        $id = (int)$valor;
        return (new Categoria())->existe($id) ? $id : null;
    }

    public static function formatar(array $p): array
    {
        $p['id']           = (int)$p['id'];
        $p['vendedor_id']  = (int)$p['vendedor_id'];
        $p['categoria_id'] = $p['categoria_id'] !== null ? (int)$p['categoria_id'] : null;
        $p['preco']        = (float)$p['preco'];
        $p['disponivel']   = (bool)$p['disponivel'];
        $p['imagem_url']   = Upload::url($p['imagem'] ?? null);
        return $p;
    }
}
