<?php
class Vendedor extends Model
{
    public function listar(string $busca = ''): array
    {
        if ($busca !== '') {
            return $this->todos(
                'SELECT * FROM vw_vendedor
                 WHERE nome_ponto LIKE ? OR descricao LIKE ? OR nome_usuario LIKE ?
                 ORDER BY nota_media DESC, nome_ponto ASC',
                ["%$busca%", "%$busca%", "%$busca%"]
            );
        }
        return $this->todos('SELECT * FROM vw_vendedor ORDER BY nota_media DESC, nome_ponto ASC');
    }

    /** Somente os que tem coordenada preenchida (usados no mapa). */
    public function paraMapa(): array
    {
        return $this->todos(
            'SELECT id, nome_ponto, descricao, latitude, longitude, referencia, horario,
                    nota_media, total_avaliacoes, aceita_pedidos
             FROM vw_vendedor
             WHERE latitude IS NOT NULL AND longitude IS NOT NULL'
        );
    }

    public function porId(int $id): ?array
    {
        return $this->um('SELECT * FROM vw_vendedor WHERE id = ?', [$id]);
    }

    public function porUsuario(int $usuarioId): ?array
    {
        return $this->um('SELECT * FROM vw_vendedor WHERE usuario_id = ?', [$usuarioId]);
    }

    public function criar(int $usuarioId, array $d): int
    {
        $this->executar(
            'INSERT INTO vendedor
                (usuario_id, nome_ponto, descricao, latitude, longitude, referencia, horario, foto_capa,
                 chave_pix, tipo_chave_pix, nome_recebedor, cidade_recebedor, aceita_pix, aceita_retirada)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
            [
                $usuarioId, $d['nome_ponto'], $d['descricao'] ?? null,
                $d['latitude'] ?? null, $d['longitude'] ?? null,
                $d['referencia'] ?? null, $d['horario'] ?? null, $d['foto_capa'] ?? null,
                $d['chave_pix'] ?? null, $d['tipo_chave_pix'] ?? null,
                $d['nome_recebedor'] ?? null, $d['cidade_recebedor'] ?? 'IPAUSSU',
                (int)($d['aceita_pix'] ?? 0), (int)($d['aceita_retirada'] ?? 1),
            ]
        );
        return (int)$this->db->lastInsertId();
    }

    public function atualizar(int $id, array $d): void
    {
        $this->executar(
            'UPDATE vendedor
             SET nome_ponto = ?, descricao = ?, latitude = ?, longitude = ?,
                 referencia = ?, horario = ?, foto_capa = ?, aceita_pedidos = ?,
                 chave_pix = ?, tipo_chave_pix = ?, nome_recebedor = ?, cidade_recebedor = ?,
                 aceita_pix = ?, aceita_retirada = ?
             WHERE id = ?',
            [
                $d['nome_ponto'], $d['descricao'], $d['latitude'], $d['longitude'],
                $d['referencia'], $d['horario'], $d['foto_capa'], $d['aceita_pedidos'],
                $d['chave_pix'], $d['tipo_chave_pix'], $d['nome_recebedor'], $d['cidade_recebedor'],
                $d['aceita_pix'], $d['aceita_retirada'], $id,
            ]
        );
    }

    public function atualizarLocalizacao(int $id, float $lat, float $lng, ?string $referencia): void
    {
        $this->executar(
            'UPDATE vendedor SET latitude = ?, longitude = ?, referencia = COALESCE(?, referencia) WHERE id = ?',
            [$lat, $lng, $referencia, $id]
        );
    }

    /** Numeros do painel do vendedor. */
    public function resumo(int $vendedorId): array
    {
        $hoje = $this->um(
            'SELECT COUNT(*) AS qtd, COALESCE(SUM(total),0) AS valor
             FROM pedido WHERE vendedor_id = ? AND data_retirada = CURDATE() AND status <> "cancelado" AND status <> "recusado"',
            [$vendedorId]
        );
        $pendentes = $this->um(
            'SELECT COUNT(*) AS qtd FROM pedido WHERE vendedor_id = ? AND status = "pendente"',
            [$vendedorId]
        );
        $preparo = $this->um(
            'SELECT COUNT(*) AS qtd FROM pedido WHERE vendedor_id = ? AND status IN ("aceito","em_preparo","pronto")',
            [$vendedorId]
        );
        $produtos = $this->um(
            'SELECT COUNT(*) AS qtd, COALESCE(SUM(disponivel),0) AS disponiveis FROM produto WHERE vendedor_id = ?',
            [$vendedorId]
        );
        $avaliacao = $this->um(
            'SELECT ROUND(COALESCE(AVG(nota),0),2) AS media, COUNT(*) AS total FROM avaliacao WHERE vendedor_id = ?',
            [$vendedorId]
        );

        return [
            'pedidos_hoje'      => (int)$hoje['qtd'],
            'faturamento_hoje'  => (float)$hoje['valor'],
            'pedidos_pendentes' => (int)$pendentes['qtd'],
            'pedidos_andamento' => (int)$preparo['qtd'],
            'total_produtos'    => (int)$produtos['qtd'],
            'produtos_ativos'   => (int)$produtos['disponiveis'],
            'nota_media'        => (float)$avaliacao['media'],
            'total_avaliacoes'  => (int)$avaliacao['total'],
        ];
    }
}
