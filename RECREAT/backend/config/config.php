<?php
/**
 * Configuracao geral do RECREAT.
 * Altere aqui os dados de acesso ao MySQL do seu XAMPP.
 */

// ---- Banco de dados (padrao do XAMPP) ----
define('DB_HOST', '127.0.0.1');
define('DB_PORT', '3306');
define('DB_NAME', 'recreat');
define('DB_USER', 'root');
define('DB_PASSWORD', '');       // no XAMPP o root normalmente nao tem senha

// ---- Sessao / token ----
define('TOKEN_DIAS_VALIDADE', 30);

// ---- Upload de imagens ----
define('UPLOAD_DIR', __DIR__ . '/../uploads');
define('UPLOAD_MAX_BYTES', 3 * 1024 * 1024); // 3 MB
define('UPLOAD_TIPOS_PERMITIDOS', 'image/jpeg,image/png,image/webp');

// ---- Ambiente ----
// false = a API nao mostra detalhes internos (mensagem de excecao, arquivo, linha).
// Os detalhes continuam sendo gravados no log de erros do Apache
// (C:\xampp\apache\logs\error.log). Ligue (true) so enquanto estiver depurando.
define('DEBUG', false);

date_default_timezone_set('America/Sao_Paulo');
