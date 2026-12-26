<?php
/**
 * Bloqueia o acesso quando o usuario nao esta logado ou nao pode fazer a acao.
 *
 * CONTA UNICA: qualquer pessoa logada pode COMPRAR. O que libera as acoes de
 * VENDER e ter um ponto de venda cadastrado na tabela vendedor - e nao mais o
 * campo tipo_conta. Assim quem vende tambem compra e quem compra tambem vende.
 */
class AuthMiddleware
{
    /** Exige login e devolve o usuario. */
    public static function exigirLogin(): array
    {
        $u = Auth::usuario();
        if (!$u) {
            Response::erro('Sessao expirada ou token invalido. Faca login novamente.', 401);
        }
        return $u;
    }

    /** Exige que o usuario tenha um ponto de venda. Devolve [usuario, vendedor_id]. */
    public static function exigirVendedor(): array
    {
        $u = self::exigirLogin();
        $vendedorId = Auth::vendedorId();
        if (!$vendedorId) {
            Response::erro('Voce ainda nao abriu o seu ponto de venda.', 409, ['precisa_abrir_ponto' => true]);
        }
        return [$u, $vendedorId];
    }

    /**
     * Acoes de compra: basta estar logado.
     * Continua existindo com este nome para nao quebrar o resto do codigo.
     */
    public static function exigirCliente(): array
    {
        return self::exigirLogin();
    }
}
