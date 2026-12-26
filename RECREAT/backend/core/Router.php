<?php
/**
 * Router simples: casa metodo + caminho e chama Controller@metodo.
 * Suporta parametros no formato {id}.
 */
class Router
{
    private array $rotas = [];

    public function get(string $caminho, string $acao): void    { $this->add('GET', $caminho, $acao); }
    public function post(string $caminho, string $acao): void   { $this->add('POST', $caminho, $acao); }
    public function put(string $caminho, string $acao): void    { $this->add('PUT', $caminho, $acao); }
    public function delete(string $caminho, string $acao): void { $this->add('DELETE', $caminho, $acao); }

    private function add(string $metodo, string $caminho, string $acao): void
    {
        $this->rotas[] = ['metodo' => $metodo, 'caminho' => trim($caminho, '/'), 'acao' => $acao];
    }

    /** Descobre o caminho pedido, ignorando a pasta onde o backend foi instalado. */
    public static function caminhoAtual(): string
    {
        $uri  = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?? '/';
        $base = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/'));

        if ($base !== '/' && $base !== '' && strpos($uri, $base) === 0) {
            $uri = substr($uri, strlen($base));
        }
        // remove "index.php" caso a pessoa chame a URL sem mod_rewrite
        $uri = preg_replace('#^/?index\.php#', '', $uri);

        return trim($uri, '/');
    }

    public function despachar(): void
    {
        $metodo  = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        $caminho = self::caminhoAtual();

        if ($metodo === 'OPTIONS') {
            http_response_code(204);
            exit;
        }

        foreach ($this->rotas as $rota) {
            if ($rota['metodo'] !== $metodo) continue;

            $padrao = '#^' . preg_replace('#\{[a-zA-Z_]+\}#', '([^/]+)', $rota['caminho']) . '$#';
            if (preg_match($padrao, $caminho, $m)) {
                array_shift($m);
                [$classe, $funcao] = explode('@', $rota['acao']);
                $controller = new $classe();
                call_user_func_array([$controller, $funcao], $m);
                return;
            }
        }

        Response::erro("Rota nao encontrada: $metodo /$caminho", 404);
    }
}
