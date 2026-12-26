<?php
/**
 * Autenticacao por token opaco guardado na tabela `sessao`.
 */
class Auth
{
    private static ?array $usuario = null;

    public static function criarToken(int $usuarioId): array
    {
        $pdo   = Database::conn();
        $token = bin2hex(random_bytes(32));
        $expira = date('Y-m-d H:i:s', strtotime('+' . TOKEN_DIAS_VALIDADE . ' days'));

        $pdo->prepare('DELETE FROM sessao WHERE expira_em < NOW()')->execute();

        $st = $pdo->prepare('INSERT INTO sessao (usuario_id, token, expira_em) VALUES (?, ?, ?)');
        $st->execute([$usuarioId, $token, $expira]);

        return ['token' => $token, 'expira_em' => $expira];
    }

    public static function removerToken(string $token): void
    {
        $st = Database::conn()->prepare('DELETE FROM sessao WHERE token = ?');
        $st->execute([$token]);
    }

    /** Encerra todas as sessoes do usuario, menos a do token informado (usado ao trocar a senha). */
    public static function removerOutrasSessoes(int $usuarioId, ?string $tokenAtual): void
    {
        $st = Database::conn()->prepare('DELETE FROM sessao WHERE usuario_id = ? AND token <> ?');
        $st->execute([$usuarioId, (string)$tokenAtual]);
    }

    /** Devolve o usuario logado ou null. */
    public static function usuario(): ?array
    {
        if (self::$usuario !== null) return self::$usuario;

        $token = Request::token();
        if (!$token) return null;

        $st = Database::conn()->prepare(
            'SELECT u.id, u.nome, u.email, u.telefone, u.tipo_conta, u.foto, u.ativo, u.criado_em
             FROM sessao s
             JOIN usuario u ON u.id = s.usuario_id
             WHERE s.token = ? AND s.expira_em > NOW() AND u.ativo = 1
             LIMIT 1'
        );
        $st->execute([$token]);
        $u = $st->fetch();

        self::$usuario = $u ?: null;
        return self::$usuario;
    }

    /** Id do vendedor ligado ao usuario logado (ou null). */
    public static function vendedorId(): ?int
    {
        $u = self::usuario();
        if (!$u) return null;
        $st = Database::conn()->prepare('SELECT id FROM vendedor WHERE usuario_id = ? LIMIT 1');
        $st->execute([$u['id']]);
        $v = $st->fetch();
        return $v ? (int)$v['id'] : null;
    }
}
