<?php
/**
 * Upload de imagens para a propria pasta /uploads do backend.
 * Nao depende de nenhum servico externo.
 *
 * O app envia a foto de duas formas possiveis:
 *   1) JSON com { "imagem_base64": "...", "extensao": "jpg" }  (usado pelo app)
 *   2) multipart/form-data com o arquivo no campo "imagem"
 * Nos dois casos o tipo real e conferido pelo CONTEUDO da imagem, nunca pelo
 * nome ou pela extensao que o cliente diz que o arquivo tem.
 */
class Upload
{
    /** Pastas que existem dentro de /uploads. */
    private const PASTAS = ['produtos', 'perfis', 'comprovantes'];

    /** Formato exato dos caminhos que o proprio servidor gera em salvar(). */
    private const FORMATO_CAMINHO = '#^(produtos|perfis|comprovantes)/[a-f0-9]{16}_\d{9,12}\.(jpg|png|webp)$#';

    /** Monta a URL publica de um caminho salvo no banco (ex.: "produtos/abc.jpg"). */
    public static function url(?string $caminho): ?string
    {
        if (!$caminho) return null;
        if (preg_match('#^https?://#i', $caminho)) return $caminho;

        $protocolo = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
        $host      = $_SERVER['HTTP_HOST'] ?? 'localhost';
        $base      = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');

        return "$protocolo://$host$base/uploads/" . ltrim($caminho, '/');
    }

    /** O texto tem exatamente o formato de um caminho gerado por salvar()? */
    public static function formatoValido($caminho): bool
    {
        return is_string($caminho) && preg_match(self::FORMATO_CAMINHO, $caminho) === 1;
    }

    /**
     * Valida um campo de imagem que veio do app (produto.imagem, usuario.foto, chat...).
     *
     * So aceita caminhos que o servidor mesmo gerou e que existem em /uploads.
     * Texto livre, URL de outro site e caminhos com "../" sao recusados.
     *
     * @param mixed       $valor  o que o app mandou
     * @param string|null $pasta  exige que a imagem esteja nesta pasta (ou null = qualquer uma)
     * @param string|null $atual  valor que ja esta salvo: se o app so reenviou o mesmo, aceita
     * @return string|null        caminho validado, ou null quando nao ha imagem
     */
    public static function exigirCaminho($valor, ?string $pasta = null, ?string $atual = null, string $rotulo = 'A imagem'): ?string
    {
        if ($valor === null || $valor === '') return null;

        if (!is_string($valor)) {
            Response::erro("$rotulo e invalida.", 422);
        }
        $valor = trim($valor);

        // reenvio do valor que ja estava salvo (cadastros antigos continuam funcionando)
        if ($atual !== null && $atual !== '' && $valor === $atual) return $valor;

        if (!self::formatoValido($valor)) {
            Response::erro("$rotulo e invalida. Envie a foto pelo app.", 422);
        }
        if ($pasta !== null && strpos($valor, $pasta . '/') !== 0) {
            Response::erro("$rotulo e invalida para este uso.", 422);
        }
        if (!is_file(rtrim(UPLOAD_DIR, '/') . '/' . $valor)) {
            Response::erro("$rotulo nao foi encontrada no servidor. Envie a foto novamente.", 422);
        }
        return $valor;
    }

    /**
     * Salva a imagem enviada e devolve o caminho relativo ("produtos/xxxx.jpg").
     * $pasta: "produtos", "perfis" ou "comprovantes".
     */
    public static function salvar(string $campo, string $pasta): string
    {
        $pasta = preg_replace('/[^a-z]/', '', $pasta);
        if (!in_array($pasta, self::PASTAS, true)) {
            Response::erro('Pasta de upload invalida.', 500);
        }

        $temArquivo = isset($_FILES[$campo]) && $_FILES[$campo]['error'] !== UPLOAD_ERR_NO_FILE;
        $base64     = $temArquivo ? null : Request::campo('imagem_base64');

        if ($temArquivo) {
            $arquivo = $_FILES[$campo];
            if ($arquivo['error'] !== UPLOAD_ERR_OK) {
                Response::erro('Falha no upload (codigo ' . $arquivo['error'] . '). O arquivo pode ser grande demais.', 400);
            }
            if ($arquivo['size'] > UPLOAD_MAX_BYTES) {
                Response::erro('A imagem precisa ter menos de ' . round(UPLOAD_MAX_BYTES / 1048576, 1) . ' MB.', 413);
            }
            $conteudo = @file_get_contents($arquivo['tmp_name']);
        } elseif (is_string($base64) && $base64 !== '') {
            $conteudo = self::decodificarBase64($base64);
        } else {
            Response::erro('Nenhuma imagem foi enviada.', 400);
        }

        if ($conteudo === false || $conteudo === '') {
            Response::erro('Nao foi possivel ler a imagem enviada.', 400);
        }
        if (strlen($conteudo) > UPLOAD_MAX_BYTES) {
            Response::erro('A imagem precisa ter menos de ' . round(UPLOAD_MAX_BYTES / 1048576, 1) . ' MB.', 413);
        }

        // O tipo e descoberto pelo conteudo real da imagem
        $info = @getimagesizefromstring($conteudo);
        if ($info === false) {
            Response::erro('O arquivo enviado nao e uma imagem valida.', 415);
        }

        $permitidos = explode(',', UPLOAD_TIPOS_PERMITIDOS);
        if (!in_array($info['mime'], $permitidos, true)) {
            Response::erro('Formato nao permitido. Use JPG, PNG ou WEBP.', 415);
        }

        $extensoes = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
        $extensao  = $extensoes[$info['mime']];

        $destino = rtrim(UPLOAD_DIR, '/') . '/' . $pasta;
        if (!is_dir($destino) && !mkdir($destino, 0777, true)) {
            Response::erro('Nao foi possivel criar a pasta de upload.', 500);
        }

        $nome = bin2hex(random_bytes(8)) . '_' . time() . '.' . $extensao;

        if (file_put_contents("$destino/$nome", $conteudo) === false) {
            Response::erro('Nao foi possivel salvar a imagem no servidor.', 500);
        }

        return "$pasta/$nome";
    }

    /** Decodifica o base64 enviado pelo app (aceita o prefixo "data:image/...;base64,"). */
    private static function decodificarBase64(string $texto): string
    {
        $texto = preg_replace('#^data:[^,]*,#i', '', $texto);
        $texto = preg_replace('/\s+/', '', $texto);

        // evita decodificar textos gigantes: base64 ocupa ~4/3 do tamanho real
        if (strlen($texto) > (int)(UPLOAD_MAX_BYTES * 4 / 3) + 16) {
            Response::erro('A imagem precisa ter menos de ' . round(UPLOAD_MAX_BYTES / 1048576, 1) . ' MB.', 413);
        }

        $bin = base64_decode($texto, true);
        if ($bin === false) {
            Response::erro('A imagem enviada esta corrompida. Tente de novo.', 400);
        }
        return $bin;
    }

    /**
     * Remove uma imagem que nao e mais usada (ignora erros de proposito).
     *
     * Protecoes:
     *  - so mexe em caminhos no formato que o proprio servidor gera;
     *  - confere com realpath() que o arquivo esta mesmo dentro de /uploads;
     *  - nao apaga se alguma linha do banco ainda aponta para a imagem
     *    (chame DEPOIS de atualizar/excluir o registro).
     */
    public static function remover(?string $caminho): void
    {
        if (!self::formatoValido($caminho)) return;

        $pastaBase = realpath(UPLOAD_DIR);
        $arquivo   = realpath(rtrim(UPLOAD_DIR, '/') . '/' . $caminho);
        if ($pastaBase === false || $arquivo === false) return;
        if (strpos($arquivo, $pastaBase . DIRECTORY_SEPARATOR) !== 0 || !is_file($arquivo)) return;

        if (self::emUso($caminho)) return;

        @unlink($arquivo);
    }

    /** Alguma linha do banco ainda usa esta imagem? */
    private static function emUso(string $caminho): bool
    {
        $pdo = Database::conn();
        $consultas = [
            'SELECT 1 FROM produto  WHERE imagem    = ? LIMIT 1',
            'SELECT 1 FROM usuario  WHERE foto      = ? LIMIT 1',
            'SELECT 1 FROM vendedor WHERE foto_capa = ? LIMIT 1',
            'SELECT 1 FROM mensagem WHERE imagem    = ? LIMIT 1',
        ];
        foreach ($consultas as $sql) {
            $st = $pdo->prepare($sql);
            $st->execute([$caminho]);
            if ($st->fetchColumn() !== false) return true;
        }
        return false;
    }
}
