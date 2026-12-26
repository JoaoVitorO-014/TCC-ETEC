<?php
/**
 * RECREAT - ponto de entrada unico da API.
 * Todas as requisicoes passam por aqui (ver .htaccess).
 */

// ---- CORS: permite que o app (Expo) acesse a API ----
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Content-Type: application/json; charset=utf-8');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/config/config.php';

// Em desenvolvimento os erros voltam como JSON (nunca como HTML quebrado)
ini_set('display_errors', '0');
error_reporting(E_ALL);

// ---- Carregamento das classes ----
spl_autoload_register(function ($classe) {
    foreach (['core', 'config', 'models', 'controllers', 'middleware'] as $pasta) {
        $arquivo = __DIR__ . "/$pasta/$classe.php";
        if (is_file($arquivo)) {
            require_once $arquivo;
            return;
        }
    }
});

// Model precisa existir antes das classes filhas
require_once __DIR__ . '/core/Response.php';
require_once __DIR__ . '/core/Request.php';
require_once __DIR__ . '/core/Router.php';
require_once __DIR__ . '/core/Validator.php';
require_once __DIR__ . '/core/Upload.php';
require_once __DIR__ . '/core/Auth.php';
require_once __DIR__ . '/config/Database.php';
require_once __DIR__ . '/models/Model.php';
require_once __DIR__ . '/middleware/AuthMiddleware.php';

// ---- Erros viram JSON ----
set_exception_handler(function (Throwable $e) {
    // o detalhe sempre vai para o log do servidor, mesmo com DEBUG desligado
    error_log('[RECREAT] ' . get_class($e) . ': ' . $e->getMessage() . ' em ' . basename($e->getFile()) . ':' . $e->getLine());
    Response::erro(
        'Erro interno no servidor.',
        500,
        DEBUG ? ['detalhe' => $e->getMessage(), 'arquivo' => basename($e->getFile()), 'linha' => $e->getLine()] : []
    );
});

set_error_handler(function ($n, $mensagem, $arquivo, $linha) {
    // respeita o operador @ e o error_reporting atual
    if (!(error_reporting() & $n)) return false;
    throw new ErrorException($mensagem, 0, $n, $arquivo, $linha);
});

// ---- Rotas ----
$router = require __DIR__ . '/routes/api.php';
$router->despachar();
