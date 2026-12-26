<?php
/**
 * Le e normaliza os dados que chegam na requisicao.
 */
class Request
{
    private static ?array $corpo = null;

    /** Corpo da requisicao (JSON ou form-data), sempre como array. */
    public static function corpo(): array
    {
        if (self::$corpo === null) {
            $bruto = file_get_contents('php://input');
            $json  = json_decode($bruto, true);
            if (is_array($json)) {
                self::$corpo = $json;
            } elseif (!empty($_POST)) {
                self::$corpo = $_POST;
            } else {
                self::$corpo = [];
            }
        }
        return self::$corpo;
    }

    /** Campo do corpo com valor padrao. */
    public static function campo(string $nome, $padrao = null)
    {
        $c = self::corpo();
        if (!array_key_exists($nome, $c)) return $padrao;
        return is_string($c[$nome]) ? trim($c[$nome]) : $c[$nome];
    }

    /** Parametro da query string (?nome=valor). */
    public static function query(string $nome, $padrao = null)
    {
        return isset($_GET[$nome]) ? trim((string)$_GET[$nome]) : $padrao;
    }

    /** Token enviado no cabecalho Authorization: Bearer xxx */
    public static function token(): ?string
    {
        $cabecalho = null;

        if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
            $cabecalho = $_SERVER['HTTP_AUTHORIZATION'];
        } elseif (isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
            $cabecalho = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
        } elseif (function_exists('apache_request_headers')) {
            $todos = array_change_key_case(apache_request_headers(), CASE_LOWER);
            $cabecalho = $todos['authorization'] ?? null;
        }

        if (!$cabecalho) return null;
        if (preg_match('/Bearer\s+(.+)$/i', $cabecalho, $m)) {
            return trim($m[1]);
        }
        return trim($cabecalho);
    }
}
