<?php
class Avaliacao extends Model
{
    public function porVendedor(int $vendedorId, int $limite = 50): array
    {
        $limite = max(1, min($limite, 100));
        return $this->todos(
            "SELECT a.id, a.nota, a.comentario, a.criado_em, a.pedido_id,
                    u.nome AS cliente_nome, u.foto AS cliente_foto
             FROM avaliacao a
             JOIN usuario u ON u.id = a.cliente_id
             WHERE a.vendedor_id = ?
             ORDER BY a.criado_em DESC
             LIMIT $limite",
            [$vendedorId]
        );
    }

    public function media(int $vendedorId): array
    {
        $r = $this->um(
            'SELECT ROUND(COALESCE(AVG(nota),0),2) AS media, COUNT(*) AS total,
                    SUM(nota = 5) AS n5, SUM(nota = 4) AS n4, SUM(nota = 3) AS n3,
                    SUM(nota = 2) AS n2, SUM(nota = 1) AS n1
             FROM avaliacao WHERE vendedor_id = ?',
            [$vendedorId]
        );
        return [
            'media'       => (float)$r['media'],
            'total'       => (int)$r['total'],
            'distribuicao' => [
                '5' => (int)$r['n5'], '4' => (int)$r['n4'], '3' => (int)$r['n3'],
                '2' => (int)$r['n2'], '1' => (int)$r['n1'],
            ],
        ];
    }

    public function porPedido(int $pedidoId): ?array
    {
        return $this->um('SELECT * FROM avaliacao WHERE pedido_id = ?', [$pedidoId]);
    }

    public function criar(int $pedidoId, int $clienteId, int $vendedorId, int $nota, ?string $comentario): int
    {
        $this->executar(
            'INSERT INTO avaliacao (pedido_id, cliente_id, vendedor_id, nota, comentario) VALUES (?,?,?,?,?)',
            [$pedidoId, $clienteId, $vendedorId, $nota, $comentario]
        );
        return (int)$this->db->lastInsertId();
    }

    public function doCliente(int $clienteId): array
    {
        return $this->todos(
            'SELECT a.id, a.nota, a.comentario, a.criado_em, v.nome_ponto
             FROM avaliacao a
             JOIN vendedor v ON v.id = a.vendedor_id
             WHERE a.cliente_id = ?
             ORDER BY a.criado_em DESC',
            [$clienteId]
        );
    }
}
