<?php
class Produto extends Model
{
    private const SELECT =
        'SELECT p.id, p.vendedor_id, p.categoria_id, p.nome, p.descricao, p.preco,
                p.imagem, p.disponivel, p.criado_em, c.nome AS categoria_nome
         FROM produto p
         LEFT JOIN categoria c ON c.id = p.categoria_id';

    /** Cardapio publico (apenas disponiveis) ou completo (visao do vendedor). */
    public function porVendedor(int $vendedorId, bool $somenteDisponiveis = true): array
    {
        $sql = self::SELECT . ' WHERE p.vendedor_id = ?';
        if ($somenteDisponiveis) $sql .= ' AND p.disponivel = 1';
        $sql .= ' ORDER BY p.disponivel DESC, c.id IS NULL, c.id, p.nome';
        return $this->todos($sql, [$vendedorId]);
    }

    public function porId(int $id): ?array
    {
        return $this->um(self::SELECT . ' WHERE p.id = ?', [$id]);
    }

    public function buscar(string $termo): array
    {
        return $this->todos(
            self::SELECT . ' WHERE p.disponivel = 1 AND (p.nome LIKE ? OR p.descricao LIKE ?) ORDER BY p.nome LIMIT 40',
            ["%$termo%", "%$termo%"]
        );
    }

    public function criar(int $vendedorId, array $d): int
    {
        $this->executar(
            'INSERT INTO produto (vendedor_id, categoria_id, nome, descricao, preco, imagem, disponivel)
             VALUES (?,?,?,?,?,?,?)',
            [
                $vendedorId, $d['categoria_id'], $d['nome'], $d['descricao'],
                $d['preco'], $d['imagem'], $d['disponivel'],
            ]
        );
        return (int)$this->db->lastInsertId();
    }

    public function atualizar(int $id, array $d): void
    {
        $this->executar(
            'UPDATE produto SET categoria_id = ?, nome = ?, descricao = ?, preco = ?, imagem = ?, disponivel = ?
             WHERE id = ?',
            [$d['categoria_id'], $d['nome'], $d['descricao'], $d['preco'], $d['imagem'], $d['disponivel'], $id]
        );
    }

    public function alternarDisponibilidade(int $id, int $disponivel): void
    {
        $this->executar('UPDATE produto SET disponivel = ? WHERE id = ?', [$disponivel, $id]);
    }

    public function excluir(int $id): void
    {
        $this->executar('DELETE FROM produto WHERE id = ?', [$id]);
    }

    /** Confere se o produto pertence mesmo ao vendedor logado. */
    public function pertenceAo(int $produtoId, int $vendedorId): bool
    {
        return $this->um('SELECT id FROM produto WHERE id = ? AND vendedor_id = ?', [$produtoId, $vendedorId]) !== null;
    }
}
