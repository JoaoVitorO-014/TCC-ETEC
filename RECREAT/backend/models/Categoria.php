<?php
class Categoria extends Model
{
    public function listar(): array
    {
        return $this->todos('SELECT id, nome, icone FROM categoria ORDER BY id');
    }

    public function existe(int $id): bool
    {
        return $this->um('SELECT id FROM categoria WHERE id = ?', [$id]) !== null;
    }
}
