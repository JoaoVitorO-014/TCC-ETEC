<?php
class Usuario extends Model
{
    private const CAMPOS = 'id, nome, email, telefone, tipo_conta, foto, ativo, criado_em';

    public function porId(int $id): ?array
    {
        return $this->um('SELECT ' . self::CAMPOS . ' FROM usuario WHERE id = ? AND ativo = 1', [$id]);
    }

    public function porEmailComSenha(string $email): ?array
    {
        return $this->um('SELECT id, nome, email, senha, telefone, tipo_conta, foto, ativo FROM usuario WHERE email = ?', [$email]);
    }

    public function emailExiste(string $email): bool
    {
        return $this->um('SELECT id FROM usuario WHERE email = ?', [$email]) !== null;
    }

    public function criar(array $d): int
    {
        $this->executar(
            'INSERT INTO usuario (nome, email, senha, telefone, tipo_conta) VALUES (?,?,?,?,?)',
            [$d['nome'], $d['email'], $d['senha'], $d['telefone'] ?? null, $d['tipo_conta']]
        );
        return (int)$this->db->lastInsertId();
    }

    public function atualizar(int $id, array $d): void
    {
        $this->executar(
            'UPDATE usuario SET nome = ?, telefone = ?, foto = ? WHERE id = ?',
            [$d['nome'], $d['telefone'], $d['foto'], $id]
        );
    }

    /** Marca a conta como vendedor. Ela continua podendo comprar normalmente. */
    public function marcarComoVendedor(int $id): void
    {
        $this->executar('UPDATE usuario SET tipo_conta = "vendedor" WHERE id = ?', [$id]);
    }

    public function atualizarSenha(int $id, string $hash): void
    {
        $this->executar('UPDATE usuario SET senha = ? WHERE id = ?', [$hash, $id]);
    }

    public function senhaAtual(int $id): ?string
    {
        $r = $this->um('SELECT senha FROM usuario WHERE id = ?', [$id]);
        return $r['senha'] ?? null;
    }

    /** Resumo usado na tela de perfil do cliente. */
    public function estatisticasCliente(int $id): array
    {
        $r = $this->um(
            'SELECT COUNT(*) AS total_pedidos,
                    COALESCE(SUM(CASE WHEN status = "retirado" THEN 1 ELSE 0 END), 0) AS concluidos
             FROM pedido WHERE cliente_id = ?',
            [$id]
        );
        return [
            'total_pedidos' => (int)($r['total_pedidos'] ?? 0),
            'concluidos'    => (int)($r['concluidos'] ?? 0),
        ];
    }
}
