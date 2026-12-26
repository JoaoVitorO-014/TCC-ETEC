<?php
class CategoriaController
{
    /** GET /api/categorias */
    public function listar(): void
    {
        $categorias = (new Categoria())->listar();
        foreach ($categorias as &$c) { $c['id'] = (int)$c['id']; }
        Response::ok(['categorias' => $categorias]);
    }
}
