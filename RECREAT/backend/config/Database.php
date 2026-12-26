<?php
/**
 * Conexao PDO unica (singleton) com prepared statements.
 */
class Database
{
    private static ?PDO $pdo = null;

    public static function conn(): PDO
    {
        if (self::$pdo === null) {
            $dsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=utf8mb4';
            try {
                self::$pdo = new PDO($dsn, DB_USER, DB_PASSWORD, [
                    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES   => false,
                ]);
            } catch (PDOException $e) {
                Response::erro(
                    'Nao foi possivel conectar ao banco de dados. Confira config/config.php e se o MySQL do XAMPP esta ligado.',
                    500,
                    DEBUG ? ['detalhe' => $e->getMessage()] : []
                );
            }
        }
        return self::$pdo;
    }
}
