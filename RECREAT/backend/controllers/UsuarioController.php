<?php
class UsuarioController
{
    private Usuario $usuarios;
    private Vendedor $vendedores;

    public function __construct()
    {
        $this->usuarios   = new Usuario();
        $this->vendedores = new Vendedor();
    }

    /** GET /api/usuarios/perfil */
    public function perfil(): void
    {
        $u = AuthMiddleware::exigirLogin();
        $usuario = $this->usuarios->porId((int)$u['id']);
        $usuario['foto_url'] = Upload::url($usuario['foto']);

        // Conta unica: todo mundo tem estatisticas de compra; o ponto de venda
        // so vai junto se a pessoa tiver aberto um.
        $vendedor = $this->vendedores->porUsuario((int)$usuario['id']);

        $usuario['tem_ponto']   = $vendedor !== null;
        $usuario['vendedor_id'] = $vendedor ? (int)$vendedor['id'] : null;

        $extra = ['estatisticas' => $this->usuarios->estatisticasCliente((int)$usuario['id'])];
        if ($vendedor) $extra['vendedor'] = $vendedor;

        Response::ok(array_merge(['usuario' => $usuario], $extra));
    }

    /** PUT /api/usuarios/perfil */
    public function atualizar(): void
    {
        $u = AuthMiddleware::exigirLogin();
        $dados = Request::corpo();

        (new Validator($dados))
            ->obrigatorio('nome', 'Nome')->minimo('nome', 3, 'Nome')->maximo('nome', 120, 'Nome')
            ->maximo('telefone', 20, 'Telefone')
            ->validar();

        // so aceita um caminho gerado pelo servidor (ou o mesmo que ja estava salvo)
        $foto = array_key_exists('foto', $dados)
            ? Upload::exigirCaminho($dados['foto'], 'perfis', $u['foto'], 'A foto de perfil')
            : $u['foto'];

        $this->usuarios->atualizar((int)$u['id'], [
            'nome'     => trim($dados['nome']),
            'telefone' => isset($dados['telefone']) ? trim($dados['telefone']) : null,
            'foto'     => $foto,
        ]);

        if ($foto !== $u['foto']) {
            Upload::remover($u['foto']); // foto antiga: so apaga se ninguem mais usa
        }

        $usuario = $this->usuarios->porId((int)$u['id']);
        $usuario['foto_url'] = Upload::url($usuario['foto']);

        Response::ok(['usuario' => $usuario], 'Perfil atualizado.');
    }

    /** PUT /api/usuarios/senha */
    public function alterarSenha(): void
    {
        $u = AuthMiddleware::exigirLogin();
        $dados = Request::corpo();

        (new Validator($dados))
            ->obrigatorio('senha_atual', 'Senha atual')
            ->obrigatorio('senha_nova', 'Nova senha')->minimo('senha_nova', 6, 'Nova senha')
            ->obrigatorio('confirmar_senha', 'Confirmacao de senha')
            ->iguais('senha_nova', 'confirmar_senha', 'As senhas nao sao iguais.')
            ->validar();

        $hashAtual = $this->usuarios->senhaAtual((int)$u['id']);
        if (!$hashAtual || !password_verify($dados['senha_atual'], $hashAtual)) {
            Response::erro('A senha atual esta incorreta.', 401);
        }

        $this->usuarios->atualizarSenha((int)$u['id'], password_hash($dados['senha_nova'], PASSWORD_BCRYPT));

        // quem trocou a senha continua logado aqui; os outros aparelhos precisam entrar de novo
        Auth::removerOutrasSessoes((int)$u['id'], Request::token());

        Response::ok(null, 'Senha alterada. Os outros aparelhos foram desconectados.');
    }
}
