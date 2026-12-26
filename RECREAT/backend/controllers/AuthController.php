<?php
class AuthController
{
    private Usuario $usuarios;
    private Vendedor $vendedores;

    public function __construct()
    {
        $this->usuarios   = new Usuario();
        $this->vendedores = new Vendedor();
    }

    /** POST /api/auth/cadastro */
    public function cadastro(): void
    {
        // no maximo 10 cadastros por hora vindos do mesmo IP
        $chaveCadastro = 'cadastro|' . RateLimit::ip();
        RateLimit::exigir($chaveCadastro, 10, 3600, 'Muitos cadastros em pouco tempo. Tente de novo mais tarde.');
        RateLimit::registrar($chaveCadastro, 3600);

        $dados = Request::corpo();

        (new Validator($dados))
            ->obrigatorio('nome', 'Nome')->minimo('nome', 3, 'Nome')->maximo('nome', 120, 'Nome')
            ->obrigatorio('email', 'E-mail')->email()->maximo('email', 150, 'E-mail')
            ->obrigatorio('senha', 'Senha')->minimo('senha', 6, 'Senha')
            ->obrigatorio('confirmar_senha', 'Confirmacao de senha')
            ->iguais('senha', 'confirmar_senha', 'As senhas nao sao iguais.')
            ->maximo('telefone', 20, 'Telefone')
            ->obrigatorio('tipo_conta', 'Tipo de conta')
            ->em('tipo_conta', ['cliente', 'vendedor'], 'Tipo de conta')
            ->validar();

        $email = strtolower(trim($dados['email']));
        if ($this->usuarios->emailExiste($email)) {
            Response::erro('Este e-mail ja esta cadastrado.', 409);
        }

        $tipo = $dados['tipo_conta'];

        // Vendedor precisa informar o nome do ponto de venda
        if ($tipo === 'vendedor') {
            (new Validator($dados))
                ->obrigatorio('nome_ponto', 'Nome do ponto de venda')
                ->minimo('nome_ponto', 3, 'Nome do ponto de venda')
                ->maximo('nome_ponto', 120, 'Nome do ponto de venda')
                ->maximo('descricao', 400, 'Descricao')
                ->maximo('referencia', 180, 'Referencia')
                ->maximo('horario', 120, 'Horario')
                ->numero('latitude', 'Latitude', -90, 90)
                ->numero('longitude', 'Longitude', -180, 180)
                ->validar();
        }

        $usuarioId = $this->usuarios->criar([
            'nome'       => trim($dados['nome']),
            'email'      => $email,
            'senha'      => password_hash($dados['senha'], PASSWORD_BCRYPT),
            'telefone'   => isset($dados['telefone']) ? trim($dados['telefone']) : null,
            'tipo_conta' => $tipo,
        ]);

        if ($tipo === 'vendedor') {
            $this->vendedores->criar($usuarioId, [
                'nome_ponto' => trim($dados['nome_ponto']),
                'descricao'  => $dados['descricao'] ?? null,
                'latitude'   => isset($dados['latitude']) && $dados['latitude'] !== '' ? (float)$dados['latitude'] : null,
                'longitude'  => isset($dados['longitude']) && $dados['longitude'] !== '' ? (float)$dados['longitude'] : null,
                'referencia' => $dados['referencia'] ?? null,
                'horario'    => $dados['horario'] ?? null,
            ]);
        }

        $sessao  = Auth::criarToken($usuarioId);
        $usuario = $this->usuarios->porId($usuarioId);

        Response::criado([
            'token'   => $sessao['token'],
            'usuario' => $this->montarUsuario($usuario),
        ], 'Conta criada com sucesso.');
    }

    /** POST /api/auth/login */
    public function login(): void
    {
        $dados = Request::corpo();

        (new Validator($dados))
            ->obrigatorio('email', 'E-mail')->email()
            ->obrigatorio('senha', 'Senha')
            ->validar();

        $email = strtolower(trim($dados['email']));

        // Limite de tentativas erradas: 5 por e-mail e 30 por IP a cada 10 minutos
        $chaveEmail = 'login-email|' . RateLimit::ip() . '|' . $email;
        $chaveIp    = 'login-ip|' . RateLimit::ip();
        $msgLimite  = 'Muitas tentativas de login. Aguarde alguns minutos e tente de novo.';
        RateLimit::exigir($chaveEmail, 5, 600, $msgLimite);
        RateLimit::exigir($chaveIp, 30, 600, $msgLimite);

        $usuario = $this->usuarios->porEmailComSenha($email);

        if (!$usuario || !password_verify((string)$dados['senha'], $usuario['senha'])) {
            RateLimit::registrar($chaveEmail, 600);
            RateLimit::registrar($chaveIp, 600);
            Response::erro('E-mail ou senha incorretos.', 401);
        }
        if ((int)$usuario['ativo'] !== 1) {
            Response::erro('Esta conta esta desativada.', 403);
        }
        RateLimit::limpar($chaveEmail);

        $sessao = Auth::criarToken((int)$usuario['id']);
        unset($usuario['senha']);

        Response::ok([
            'token'   => $sessao['token'],
            'usuario' => $this->montarUsuario($usuario),
        ], 'Login realizado.');
    }

    /** POST /api/auth/logout */
    public function logout(): void
    {
        AuthMiddleware::exigirLogin();
        $token = Request::token();
        if ($token) Auth::removerToken($token);
        Response::ok(null, 'Sessao encerrada.');
    }

    /** GET /api/auth/eu */
    public function eu(): void
    {
        $u = AuthMiddleware::exigirLogin();
        Response::ok(['usuario' => $this->montarUsuario($u)]);
    }

    /**
     * Monta o usuario para o app.
     * Como a conta agora e unica, o que importa e "tem_ponto": se a pessoa ja
     * abriu um ponto de venda, o app libera o modo vendedor para ela.
     */
    private function montarUsuario(array $usuario): array
    {
        $usuario['foto_url'] = Upload::url($usuario['foto'] ?? null);

        $vendedor = $this->vendedores->porUsuario((int)$usuario['id']);
        $usuario['tem_ponto']   = $vendedor !== null;
        $usuario['vendedor_id'] = $vendedor ? (int)$vendedor['id'] : null;
        $usuario['vendedor']    = $vendedor;

        return $usuario;
    }
}
