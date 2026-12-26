<?php
/**
 * Padroniza todas as respostas JSON da API.
 */
class Response
{
    public static function json($dados, int $status = 200): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($dados, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function ok($dados = null, string $mensagem = 'OK'): void
    {
        self::json(['sucesso' => true, 'mensagem' => $mensagem, 'dados' => $dados], 200);
    }

    public static function criado($dados = null, string $mensagem = 'Criado com sucesso'): void
    {
        self::json(['sucesso' => true, 'mensagem' => $mensagem, 'dados' => $dados], 201);
    }

    public static function erro(string $mensagem, int $status = 400, array $extra = []): void
    {
        self::json(array_merge(['sucesso' => false, 'mensagem' => $mensagem], $extra), $status);
    }
}
