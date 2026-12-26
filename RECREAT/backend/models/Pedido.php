<?php
class Pedido extends Model
{
    public const STATUS = ['pendente','aceito','em_preparo','pronto','retirado','cancelado','recusado'];

    /** Transicoes permitidas para o vendedor. */
    public const FLUXO_VENDEDOR = [
        'pendente'   => ['aceito', 'recusado'],
        'aceito'     => ['em_preparo', 'cancelado'],
        'em_preparo' => ['pronto', 'cancelado'],
        'pronto'     => ['retirado', 'cancelado'],
    ];

    private const SELECT =
        'SELECT p.id, p.codigo, p.cliente_id, p.vendedor_id, p.data_retirada, p.horario_retirada,
                p.total, p.status, p.forma_pagamento, p.tipo_pagamento, p.pagamento_status, p.pago_em,
                p.observacao, p.criado_em, p.atualizado_em,
                v.nome_ponto, v.referencia, v.latitude, v.longitude,
                v.chave_pix, v.tipo_chave_pix, v.nome_recebedor, v.cidade_recebedor,
                uc.nome AS cliente_nome, uc.telefone AS cliente_telefone, uc.foto AS cliente_foto,
                (SELECT COUNT(*) FROM avaliacao a WHERE a.pedido_id = p.id) AS avaliado,
                (SELECT COUNT(*) FROM mensagem m WHERE m.pedido_id = p.id) AS mensagens
         FROM pedido p
         JOIN vendedor v ON v.id = p.vendedor_id
         JOIN usuario uc ON uc.id = p.cliente_id';

    public function porId(int $id): ?array
    {
        return $this->um(self::SELECT . ' WHERE p.id = ?', [$id]);
    }

    public function itens(int $pedidoId): array
    {
        return $this->todos(
            'SELECT i.id, i.produto_id, i.nome_produto, i.preco_unitario, i.quantidade, i.subtotal,
                    pr.imagem
             FROM item_pedido i
             LEFT JOIN produto pr ON pr.id = i.produto_id
             WHERE i.pedido_id = ?
             ORDER BY i.id',
            [$pedidoId]
        );
    }

    public function doCliente(int $clienteId, ?string $status = null): array
    {
        $sql = self::SELECT . ' WHERE p.cliente_id = ?';
        $params = [$clienteId];
        if ($status === 'ativos') {
            $sql .= ' AND p.status IN ("pendente","aceito","em_preparo","pronto")';
        } elseif ($status === 'historico') {
            $sql .= ' AND p.status IN ("retirado","cancelado","recusado")';
        } elseif ($status !== null && $status !== '') {
            $sql .= ' AND p.status = ?';
            $params[] = $status;
        }
        $sql .= ' ORDER BY p.data_retirada DESC, p.horario_retirada DESC, p.id DESC';
        return $this->todos($sql, $params);
    }

    public function doVendedor(int $vendedorId, ?string $status = null, ?string $data = null): array
    {
        $sql = self::SELECT . ' WHERE p.vendedor_id = ?';
        $params = [$vendedorId];
        if ($status === 'ativos') {
            $sql .= ' AND p.status IN ("pendente","aceito","em_preparo","pronto")';
        } elseif ($status === 'historico') {
            $sql .= ' AND p.status IN ("retirado","cancelado","recusado")';
        } elseif ($status !== null && $status !== '') {
            $sql .= ' AND p.status = ?';
            $params[] = $status;
        }
        if ($data) {
            $sql .= ' AND p.data_retirada = ?';
            $params[] = $data;
        }
        $sql .= ' ORDER BY p.data_retirada ASC, p.horario_retirada ASC, p.id DESC';
        return $this->todos($sql, $params);
    }

    /**
     * Cria o pedido inteiro dentro de uma transacao.
     * O preco usado e sempre o do banco, nunca o enviado pelo app.
     */
    public function criar(int $clienteId, int $vendedorId, array $itens, string $data, string $hora, ?string $obs, string $tipoPagamento = 'retirada'): array
    {
        $this->db->beginTransaction();
        try {
            $codigo = $this->gerarCodigo();

            $formaTexto = $tipoPagamento === 'pix' ? 'Pix' : 'Presencial na retirada';

            $st = $this->db->prepare(
                'INSERT INTO pedido
                    (codigo, cliente_id, vendedor_id, data_retirada, horario_retirada, total, status,
                     tipo_pagamento, pagamento_status, forma_pagamento, observacao)
                 VALUES (?,?,?,?,?,0,"pendente",?, "pendente", ?, ?)'
            );
            $st->execute([$codigo, $clienteId, $vendedorId, $data, $hora, $tipoPagamento, $formaTexto, $obs]);
            $pedidoId = (int)$this->db->lastInsertId();

            $total = 0.0;
            $stProd = $this->db->prepare(
                'SELECT id, nome, preco, disponivel, vendedor_id FROM produto WHERE id = ?'
            );
            $stItem = $this->db->prepare(
                'INSERT INTO item_pedido (pedido_id, produto_id, nome_produto, preco_unitario, quantidade, subtotal)
                 VALUES (?,?,?,?,?,?)'
            );

            foreach ($itens as $item) {
                $produtoId  = (int)($item['produto_id'] ?? 0);
                $quantidade = (int)($item['quantidade'] ?? 0);

                if ($produtoId <= 0 || $quantidade <= 0 || $quantidade > 50) {
                    throw new RuntimeException('Item invalido no carrinho.');
                }

                $stProd->execute([$produtoId]);
                $produto = $stProd->fetch();

                if (!$produto) {
                    throw new RuntimeException('Um dos produtos nao existe mais.');
                }
                if ((int)$produto['vendedor_id'] !== $vendedorId) {
                    throw new RuntimeException('Todos os itens precisam ser do mesmo vendedor.');
                }
                if ((int)$produto['disponivel'] !== 1) {
                    throw new RuntimeException('O produto "' . $produto['nome'] . '" nao esta disponivel.');
                }

                $preco    = (float)$produto['preco'];
                $subtotal = round($preco * $quantidade, 2);
                $total   += $subtotal;

                $stItem->execute([$pedidoId, $produtoId, $produto['nome'], $preco, $quantidade, $subtotal]);
            }

            if ($total <= 0) {
                throw new RuntimeException('O carrinho esta vazio.');
            }

            $this->db->prepare('UPDATE pedido SET total = ? WHERE id = ?')->execute([round($total, 2), $pedidoId]);
            $this->db->commit();

            return ['id' => $pedidoId, 'codigo' => $codigo, 'total' => round($total, 2)];
        } catch (Throwable $e) {
            $this->db->rollBack();
            throw $e;
        }
    }

    public function alterarStatus(int $pedidoId, string $status): void
    {
        $this->executar('UPDATE pedido SET status = ? WHERE id = ?', [$status, $pedidoId]);
    }

    public function reagendar(int $pedidoId, string $data, string $hora): void
    {
        $this->executar('UPDATE pedido SET data_retirada = ?, horario_retirada = ? WHERE id = ?', [$data, $hora, $pedidoId]);
    }

    /** Agenda do vendedor agrupada por data. */
    public function agenda(int $vendedorId): array
    {
        return $this->todos(
            'SELECT p.data_retirada, p.horario_retirada, p.id, p.codigo, p.status, p.total,
                    uc.nome AS cliente_nome,
                    (SELECT COALESCE(SUM(i.quantidade),0) FROM item_pedido i WHERE i.pedido_id = p.id) AS itens
             FROM pedido p
             JOIN usuario uc ON uc.id = p.cliente_id
             WHERE p.vendedor_id = ?
               AND p.status IN ("pendente","aceito","em_preparo","pronto")
               AND p.data_retirada >= CURDATE()
             ORDER BY p.data_retirada, p.horario_retirada',
            [$vendedorId]
        );
    }

    /** Muda a situacao do pagamento (e o que define a cor azul/amarelo/verde). */
    public function definirPagamento(int $pedidoId, string $situacao): void
    {
        if ($situacao === 'pago') {
            $this->executar('UPDATE pedido SET pagamento_status = "pago", pago_em = NOW() WHERE id = ?', [$pedidoId]);
            return;
        }
        $this->executar(
            'UPDATE pedido SET pagamento_status = ?, pago_em = NULL WHERE id = ?',
            [$situacao, $pedidoId]
        );
    }

    /**
     * Lista de clientes que ja compraram do vendedor, com o resumo de cada um.
     * Usada na aba "Clientes".
     */
    public function clientesDoVendedor(int $vendedorId): array
    {
        return $this->todos(
            'SELECT u.id, u.nome, u.telefone, u.foto,
                    COUNT(p.id) AS total_pedidos,
                    COALESCE(SUM(CASE WHEN p.status <> "cancelado" AND p.status <> "recusado"
                                      THEN p.total ELSE 0 END), 0) AS total_gasto,
                    SUM(p.pagamento_status <> "pago"
                        AND p.status NOT IN ("cancelado","recusado")) AS em_aberto,
                    MAX(p.criado_em) AS ultima_compra
             FROM pedido p
             JOIN usuario u ON u.id = p.cliente_id
             WHERE p.vendedor_id = ?
             GROUP BY u.id, u.nome, u.telefone, u.foto
             ORDER BY MAX(p.criado_em) DESC',
            [$vendedorId]
        );
    }

    /** Quantas mensagens ainda nao lidas existem no pedido para quem esta olhando. */
    public function mensagensNaoLidas(int $pedidoId, int $leitorId): int
    {
        $r = $this->um(
            'SELECT COUNT(*) AS qtd FROM mensagem WHERE pedido_id = ? AND remetente_id <> ? AND lida = 0',
            [$pedidoId, $leitorId]
        );
        return (int)($r['qtd'] ?? 0);
    }

    private function gerarCodigo(): string
    {
        do {
            $codigo = 'RC' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 4));
            $existe = $this->um('SELECT id FROM pedido WHERE codigo = ?', [$codigo]);
        } while ($existe);
        return $codigo;
    }
}
