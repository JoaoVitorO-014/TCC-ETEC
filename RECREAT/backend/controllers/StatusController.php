<?php
class StatusController
{
    /** GET /api - usado para conferir se a API e o banco estao no ar. */
    public function ping(): void
    {
        $bancoOk = false;
        $tabelas = 0;
        try {
            $st = Database::conn()->query('SELECT COUNT(*) AS t FROM information_schema.tables WHERE table_schema = ' . Database::conn()->quote(DB_NAME));
            $tabelas = (int)$st->fetch()['t'];
            $bancoOk = $tabelas > 0;
        } catch (Throwable $e) {
            $bancoOk = false;
        }

        Response::ok([
            'api'      => 'RECREAT',
            'versao'   => '1.0.0',
            'php'      => PHP_VERSION,
            'banco'    => $bancoOk ? 'conectado' : 'sem conexao',
            'tabelas'  => $tabelas,
            'horario'  => date('Y-m-d H:i:s'),
        ], $bancoOk ? 'API no ar e banco conectado.' : 'API no ar, mas o banco nao respondeu.');
    }
}
