<?php
/**
 * Validacoes usadas pelos controllers.
 * Toda entrada do app passa por aqui antes de chegar ao banco.
 */
class Validator
{
    private array $erros = [];
    private array $dados;

    public function __construct(array $dados)
    {
        $this->dados = $dados;
    }

    private function valor(string $campo)
    {
        $v = $this->dados[$campo] ?? null;
        return is_string($v) ? trim($v) : $v;
    }

    public function obrigatorio(string $campo, string $rotulo): self
    {
        $v = $this->valor($campo);
        if ($v === null || $v === '' || (is_array($v) && count($v) === 0)) {
            $this->erros[$campo] = "$rotulo e obrigatorio.";
        }
        return $this;
    }

    public function email(string $campo = 'email'): self
    {
        $v = $this->valor($campo);
        if ($v !== null && $v !== '' && !filter_var($v, FILTER_VALIDATE_EMAIL)) {
            $this->erros[$campo] = 'Informe um e-mail valido.';
        }
        return $this;
    }

    public function minimo(string $campo, int $min, string $rotulo): self
    {
        $v = $this->valor($campo);
        if (is_array($v)) { $this->erros[$campo] = "$rotulo e invalido."; return $this; }
        if ($v !== null && $v !== '' && mb_strlen((string)$v) < $min) {
            $this->erros[$campo] = "$rotulo precisa ter pelo menos $min caracteres.";
        }
        return $this;
    }

    public function maximo(string $campo, int $max, string $rotulo): self
    {
        $v = $this->valor($campo);
        if (is_array($v)) { $this->erros[$campo] = "$rotulo e invalido."; return $this; }
        if ($v !== null && mb_strlen((string)$v) > $max) {
            $this->erros[$campo] = "$rotulo pode ter no maximo $max caracteres.";
        }
        return $this;
    }

    public function numero(string $campo, string $rotulo, float $min = 0, float $max = 999999): self
    {
        $v = $this->valor($campo);
        if ($v === null || $v === '') return $this;
        if (!is_numeric($v)) {
            $this->erros[$campo] = "$rotulo precisa ser um numero.";
        } elseif ((float)$v < $min || (float)$v > $max) {
            $this->erros[$campo] = "$rotulo precisa estar entre $min e $max.";
        }
        return $this;
    }

    public function em(string $campo, array $opcoes, string $rotulo): self
    {
        $v = $this->valor($campo);
        if ($v !== null && $v !== '' && !in_array($v, $opcoes, true)) {
            $this->erros[$campo] = "$rotulo invalido. Use: " . implode(', ', $opcoes) . '.';
        }
        return $this;
    }

    public function data(string $campo, string $rotulo): self
    {
        $v = $this->valor($campo);
        if ($v === null || $v === '') return $this;
        $d = DateTime::createFromFormat('Y-m-d', $v);
        if (!$d || $d->format('Y-m-d') !== $v) {
            $this->erros[$campo] = "$rotulo deve estar no formato AAAA-MM-DD.";
        }
        return $this;
    }

    public function hora(string $campo, string $rotulo): self
    {
        $v = $this->valor($campo);
        if ($v === null || $v === '') return $this;
        if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/', $v)) {
            $this->erros[$campo] = "$rotulo deve estar no formato HH:MM.";
        }
        return $this;
    }

    public function iguais(string $a, string $b, string $mensagem): self
    {
        if ($this->valor($a) !== $this->valor($b)) {
            $this->erros[$b] = $mensagem;
        }
        return $this;
    }

    public function falhou(): bool
    {
        return count($this->erros) > 0;
    }

    /** Interrompe a requisicao com 422 se houver erros. */
    public function validar(): void
    {
        if ($this->falhou()) {
            Response::erro('Verifique os campos informados.', 422, ['erros' => $this->erros]);
        }
    }

    /** Converte um id recebido para inteiro positivo ou devolve erro 400. */
    public static function id($valor, string $rotulo = 'ID'): int
    {
        if (!is_numeric($valor) || (int)$valor <= 0) {
            Response::erro("$rotulo invalido.", 400);
        }
        return (int)$valor;
    }
}
