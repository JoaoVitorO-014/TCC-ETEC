<?php
class UploadController
{
    /** POST /api/uploads/produto  (multipart/form-data, campo "imagem") */
    public function produto(): void
    {
        AuthMiddleware::exigirVendedor();
        $caminho = Upload::salvar('imagem', 'produtos');
        Response::criado(['caminho' => $caminho, 'url' => Upload::url($caminho)], 'Imagem enviada.');
    }

    /** POST /api/uploads/comprovante  (comprovante do Pix, enviado no chat) */
    public function comprovante(): void
    {
        AuthMiddleware::exigirLogin();
        $caminho = Upload::salvar('imagem', 'comprovantes');
        Response::criado(['caminho' => $caminho, 'url' => Upload::url($caminho)], 'Comprovante enviado.');
    }

    /** POST /api/uploads/perfil */
    public function perfil(): void
    {
        AuthMiddleware::exigirLogin();
        $caminho = Upload::salvar('imagem', 'perfis');
        Response::criado(['caminho' => $caminho, 'url' => Upload::url($caminho)], 'Imagem enviada.');
    }
}
