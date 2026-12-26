<?php
/**
 * Limite de tentativas (protecao simples contra forca bruta no login e spam no cadastro).
 *
 * Nao precisa de tabela nova: guarda os horarios das tentativas em arquivos
 * pequenos na pasta temporaria do sistema. Funciona no XAMPP sem configurar nada.
 */
class RateLimit
{
    private static function arquivo(string $chave): string
    {
        return sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'recreat_rl_' . sha1($chave) . '.json';
    }

    /** Horarios das tentativas que ainda estao dentro da janela. */
    private static function recentes(string $chave, int $janelaSeg): array
    {
        $f = self::arquivo($chave);
        if (!is_file($f)) return [];
        $lista = json_decode((string)@file_get_contents($f), true);
        if (!is_array($lista)) return [];
        $corte = time() - $janelaSeg;
        return array_values(array_filter($lista, fn($t) => is_int($t) && $t > $corte));
    }

    /** IP de quem esta chamando (nao confia em cabecalhos que o cliente pode forjar). */
    public static function ip(): string
    {
        return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    }

    /** Para a requisicao com erro 429 se a chave ja passou do limite. */
    public static function exigir(string $chave, int $max, int $janelaSeg, string $mensagem): void
    {
        $lista = self::recentes($chave, $janelaSeg);
        if (count($lista) >= $max) {
            $espera = max(1, (min($lista) + $janelaSeg) - time());
            header('Retry-After: ' . $espera);
            Response::erro($mensagem, 429, ['tentar_em_segundos' => $espera]);
        }
    }

    /** Anota mais uma tentativa para a chave. */
    public static function registrar(string $chave, int $janelaSeg): void
    {
        $lista   = self::recentes($chave, $janelaSeg);
        $lista[] = time();
        @file_put_contents(self::arquivo($chave), json_encode($lista), LOCK_EX);
    }

    /** Zera a chave (ex.: depois de um login correto). */
    public static function limpar(string $chave): void
    {
        $f = self::arquivo($chave);
        if (is_file($f)) @unlink($f);
    }
}
