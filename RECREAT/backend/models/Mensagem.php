<?php
/**
 * Mensagens trocadas dentro de um pedido.
 * E por aqui que o cliente envia o comprovante do Pix.
 */
class Mensagem extends Model
{
    public function doPedido(int $pedidoId, int $depoisDoId = 0): array
    {
        return $this->todos(
            'SELECT m.id, m.pedido_id, m.remetente_id, m.texto, m.imagem, m.comprovante, m.lida, m.criado_em,
                    u.nome AS remetente_nome, u.foto AS remetente_foto
             FROM mensagem m
             JOIN usuario u ON u.id = m.remetente_id
             WHERE m.pedido_id = ? AND m.id > ?
             ORDER BY m.id',
            [$pedidoId, $depoisDoId]
        );
    }

    public function criar(int $pedidoId, int $remetenteId, ?string $texto, ?string $imagem, bool $comprovante): int
    {
        $this->executar(
            'INSERT INTO mensagem (pedido_id, remetente_id, texto, imagem, comprovante) VALUES (?,?,?,?,?)',
            [$pedidoId, $remetenteId, $texto, $imagem, $comprovante ? 1 : 0]
        );
        return (int)$this->db->lastInsertId();
    }

    public function porId(int $id): ?array
    {
        return $this->um(
            'SELECT m.*, u.nome AS remetente_nome, u.foto AS remetente_foto
             FROM mensagem m JOIN usuario u ON u.id = m.remetente_id
             WHERE m.id = ?',
            [$id]
        );
    }

    /** Marca como lidas as mensagens que a outra pessoa enviou. */
    public function marcarLidas(int $pedidoId, int $leitorId): void
    {
        $this->executar(
            'UPDATE mensagem SET lida = 1 WHERE pedido_id = ? AND remetente_id <> ? AND lida = 0',
            [$pedidoId, $leitorId]
        );
    }

    public function naoLidas(int $pedidoId, int $leitorId): int
    {
        $r = $this->um(
            'SELECT COUNT(*) AS qtd FROM mensagem WHERE pedido_id = ? AND remetente_id <> ? AND lida = 0',
            [$pedidoId, $leitorId]
        );
        return (int)($r['qtd'] ?? 0);
    }

    /** Ultimo comprovante enviado no pedido (usado para o vendedor conferir). */
    public function ultimoComprovante(int $pedidoId): ?array
    {
        return $this->um(
            'SELECT * FROM mensagem WHERE pedido_id = ? AND comprovante = 1 ORDER BY id DESC LIMIT 1',
            [$pedidoId]
        );
    }
}
