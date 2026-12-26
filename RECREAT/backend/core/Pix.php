<?php
/**
 * Gera o "Pix Copia e Cola" (BR Code) seguindo o padrao EMV do Banco Central.
 *
 * Importante: isso e apenas a MONTAGEM do texto do Pix. O RECREAT nao processa
 * pagamento nenhum, nao movimenta dinheiro e nao cobra taxa. O texto gerado
 * aqui e o mesmo que o vendedor geraria no app do banco dele: quem paga e o
 * cliente, direto de banco para banco, usando a chave do proprio vendedor.
 *
 * Por isso nao existe custo nem cadastro em servico externo.
 */
class Pix
{
    /**
     * Monta o payload completo do Pix.
     *
     * @param string $chave  chave Pix do vendedor (cpf, email, telefone, aleatoria...)
     * @param string $nome   nome do recebedor (ate 25 caracteres)
     * @param string $cidade cidade do recebedor (ate 15 caracteres)
     * @param float  $valor  valor do pedido
     * @param string $txid   identificador curto (usamos o codigo do pedido)
     */
    public static function payload(string $chave, string $nome, string $cidade, float $valor, string $txid = '***'): string
    {
        $chave  = trim($chave);
        $nome   = self::limpar($nome, 25) ?: 'RECEBEDOR';
        $cidade = self::limpar($cidade, 15) ?: 'BRASIL';
        $txid   = preg_replace('/[^A-Za-z0-9]/', '', $txid);
        $txid   = $txid !== '' ? substr($txid, 0, 25) : '***';

        // 26 - conta do recebedor (dominio fixo do Pix + a chave)
        $conta = self::campo('00', 'BR.GOV.BCB.PIX') . self::campo('01', $chave);

        $payload =
            self::campo('00', '01') .                       // versao do formato
            self::campo('26', $conta) .                     // dados do Pix
            self::campo('52', '0000') .                     // categoria do comerciante
            self::campo('53', '986') .                      // moeda: 986 = real
            ($valor > 0 ? self::campo('54', number_format($valor, 2, '.', '')) : '') .
            self::campo('58', 'BR') .                       // pais
            self::campo('59', $nome) .
            self::campo('60', $cidade) .
            self::campo('62', self::campo('05', $txid));    // identificador da transacao

        $payload .= '6304';                                 // id + tamanho do CRC
        return $payload . self::crc16($payload);
    }

    /** Monta um campo no formato ID + tamanho (2 digitos) + valor. */
    private static function campo(string $id, string $valor): string
    {
        return $id . str_pad((string)strlen($valor), 2, '0', STR_PAD_LEFT) . $valor;
    }

    /** Tira acentos e caracteres que o padrao nao aceita, e corta no tamanho maximo. */
    private static function limpar(string $texto, int $limite): string
    {
        $texto = strtoupper(trim($texto));
        $de    = ['Á','À','Â','Ã','Ä','É','È','Ê','Ë','Í','Ì','Î','Ï','Ó','Ò','Ô','Õ','Ö','Ú','Ù','Û','Ü','Ç','Ñ'];
        $para  = ['A','A','A','A','A','E','E','E','E','I','I','I','I','O','O','O','O','O','U','U','U','U','C','N'];
        $texto = str_replace($de, $para, $texto);
        $texto = preg_replace('/[^A-Z0-9 ]/', '', $texto);
        $texto = preg_replace('/\s+/', ' ', trim($texto));
        return substr($texto, 0, $limite);
    }

    /** CRC16-CCITT (polinomio 0x1021, valor inicial 0xFFFF) exigido pelo padrao. */
    private static function crc16(string $dados): string
    {
        $crc = 0xFFFF;
        $tamanho = strlen($dados);

        for ($i = 0; $i < $tamanho; $i++) {
            $crc ^= (ord($dados[$i]) << 8) & 0xFF00;
            for ($bit = 0; $bit < 8; $bit++) {
                $crc = ($crc & 0x8000) ? (($crc << 1) ^ 0x1021) : ($crc << 1);
                $crc &= 0xFFFF;
            }
        }

        return strtoupper(str_pad(dechex($crc), 4, '0', STR_PAD_LEFT));
    }

    /** Valida o formato da chave conforme o tipo escolhido pelo vendedor. */
    public static function chaveValida(string $chave, ?string $tipo): bool
    {
        $chave = trim($chave);
        if ($chave === '') return false;
        $numeros = preg_replace('/\D/', '', $chave);

        switch ($tipo) {
            case 'cpf':       return strlen($numeros) === 11;
            case 'cnpj':      return strlen($numeros) === 14;
            case 'telefone':  return strlen($numeros) >= 10 && strlen($numeros) <= 13;
            case 'email':     return (bool)filter_var($chave, FILTER_VALIDATE_EMAIL);
            case 'aleatoria': return strlen($chave) >= 32;
            default:          return strlen($chave) >= 5;
        }
    }

    /** Deixa a chave no formato que os bancos esperam. */
    public static function normalizar(string $chave, ?string $tipo): string
    {
        $chave = trim($chave);
        if ($tipo === 'cpf' || $tipo === 'cnpj') {
            return preg_replace('/\D/', '', $chave);
        }
        if ($tipo === 'telefone') {
            $numeros = preg_replace('/\D/', '', $chave);
            if (strlen($numeros) <= 11) $numeros = '55' . $numeros;   // DDI do Brasil
            return '+' . $numeros;
        }
        if ($tipo === 'email') return strtolower($chave);
        return $chave;
    }
}
