# RECREAT

Aplicativo para **localizar, divulgar e agendar a compra de salgados** dentro da escola.
Projeto de TCC — Etec Prof. Pedro Leme Brisolla Sobrinho (Ipaussu/SP).

O sistema tem três partes:

| Parte | Tecnologia | Pasta |
|---|---|---|
| Aplicativo mobile | React Native + Expo | `mobile/` |
| API (servidor) | PHP puro (REST, PDO) | `backend/` |
| Banco de dados | MySQL / MariaDB | `database/recreat.sql` |

**Custo: R$ 0,00.** Nada aqui usa serviço pago. O mapa é OpenStreetMap + Leaflet (sem chave de API),
o servidor roda no XAMPP da própria máquina e as imagens ficam salvas na pasta `backend/uploads`.

---

## 1. O que você precisa instalar

1. **XAMPP** (Apache + MySQL + PHP 7.4 ou superior) — <https://www.apachefriends.org>
2. **Node.js LTS** (versão 18 ou superior) — <https://nodejs.org>
3. **Expo Go** no celular (Play Store / App Store) — é o app que abre o RECREAT sem precisar gerar APK.

> O celular e o computador precisam estar **na mesma rede Wi‑Fi**.

---

## 2. Banco de dados

1. Abra o **XAMPP Control Panel** e clique em **Start** no *Apache* e no *MySQL*.
2. Acesse <http://localhost/phpmyadmin>.
3. Clique na aba **Importar** → **Escolher arquivo** → selecione `database/recreat.sql` → **Executar**.

O arquivo já faz tudo sozinho: apaga um banco `recreat` antigo (se existir), cria o banco novo,
cria todas as tabelas e ainda insere **dados de teste** (3 vendedores com produtos, clientes,
pedidos em vários status e avaliações).

> **Já tinha o banco criado antes e não quer perder os dados?**
> Em vez do arquivo acima, importe `database/atualizacao_v2.sql`. Ele só *adiciona* o que faltava
> (pagamento por Pix, chat e conta única) sem apagar nada.

Se quiser conferir, depois de importar deve aparecer o banco **recreat** com as tabelas:
`usuario`, `sessao`, `vendedor`, `categoria`, `produto`, `pedido`, `item_pedido`, `avaliacao`
e a visão `vw_vendedor`.

---

## 3. Servidor (API em PHP)

1. Copie a pasta **`backend`** inteira para dentro de `C:\xampp\htdocs`.
2. **Renomeie** a cópia para `recreat-backend`.
   O caminho final deve ficar assim: `C:\xampp\htdocs\recreat-backend\index.php`
3. Abra `C:\xampp\htdocs\recreat-backend\config\config.php` e confira os dados do banco.
   No XAMPP padrão já vem certo:

```php
define('DB_HOST', '127.0.0.1');
define('DB_NAME', 'recreat');
define('DB_USER', 'root');
define('DB_PASSWORD', '');  // no XAMPP a senha do root é vazia
```

> No mesmo arquivo existe `DEBUG`. Ele vem **desligado** (`false`): a API não mostra detalhes internos
> de erro. Se precisar depurar, mude para `true` — ou leia o log em `C:\xampp\apache\logs\error.log`,
> onde os erros do RECREAT aparecem com o prefixo `[RECREAT]`.

### Testando se o servidor está no ar

Abra no navegador do computador:

```
http://localhost/recreat-backend/api
```

Deve aparecer algo assim:

```json
{"sucesso":true,"mensagem":"API do RECREAT no ar.","dados":{"banco":"conectado","versao":"1.0"}}
```

- Se aparecer `"banco":"conectado"` → **está tudo certo**, pode ir para o passo 4.
- Se aparecer erro de banco → o MySQL não está ligado ou o SQL não foi importado.
- Se aparecer **404 do Apache** → confira o nome da pasta (`recreat-backend`) e veja a seção
  *mod_rewrite* lá embaixo.

---

## 4. Descobrir o IP do seu computador

Isso é necessário porque o celular não enxerga o `localhost` do computador.

No Windows, abra o **Prompt de Comando** (tecla Windows → digite `cmd`) e rode:

```
ipconfig
```

Procure o bloco do seu Wi‑Fi e anote o **Endereço IPv4**. Vai ser algo como `192.168.0.15`
ou `192.168.1.7` ou `10.0.0.5`.

---

## 5. Aplicativo (React Native + Expo)

1. Abra o Prompt de Comando **dentro da pasta `mobile`** do projeto e rode:

```
npm install
npx expo install --fix
```

Se você estiver atualizando um projeto que já rodava antes, instale também as bibliotecas novas
(QR Code do Pix e copiar para a área de transferência):

```
npx expo install react-native-svg react-native-qrcode-svg expo-clipboard
```

> `npx expo install --fix` ajusta automaticamente as versões das bibliotecas para a versão do
> Expo Go que estiver no seu celular. Rode sempre que aparecer aviso de incompatibilidade.

2. Abra o arquivo **`mobile/src/config/api.js`** e coloque o IP que você anotou:

```js
export const API_BASE_URL = 'http://192.168.0.15/recreat-backend';
//                                  ^^^^^^^^^^^^ troque pelo SEU IP
```

3. Inicie o projeto:

```
npx expo start
```

4. Vai aparecer um **QR Code** no terminal. Abra o **Expo Go** no celular e escaneie.

### Qual endereço usar em cada situação

| Onde você vai testar | Valor de `API_BASE_URL` |
|---|---|
| **Celular físico com Expo Go** (o mais comum) | `http://SEU_IP/recreat-backend` — ex.: `http://192.168.0.15/recreat-backend` |
| **Emulador Android (Android Studio)** | `http://10.0.2.2/recreat-backend` |
| **Navegador do computador** (`npx expo start --web`) | `http://localhost/recreat-backend` |
| **Simulador iOS (Mac)** | `http://localhost/recreat-backend` |

Não coloque barra no final e não coloque `/api` — o app já acrescenta isso sozinho.

---

## 6. Contas de teste

A senha de **todos** os usuários abaixo é **`123456`**.

| Tipo | E‑mail | Quem é |
|---|---|---|
| Cliente | `ana@recreat.com` | Ana Souza |
| Cliente | `bruno@recreat.com` | Bruno Lima |
| Vendedor | `carla@recreat.com` | Ponto da Carla |
| Vendedor | `diego@recreat.com` | Salgados do Diego |
| Vendedor | `eduarda@recreat.com` | Cantinho da Duda |

Na tela de login existem botões de atalho que já preenchem essas contas — bom para a apresentação.

Você também pode criar contas novas pelo próprio app (escolhendo **Cliente** ou **Vendedor**).

---

## 7. Roteiro sugerido para a apresentação

1. Entre como **cliente** (`ana@recreat.com`).
2. Vá na aba **Mapa** → toque em um marcador → **Ver perfil**.
3. Escolha alguns salgados, ajuste a quantidade e vá para o **Carrinho**.
4. Toque em **Agendar retirada**, escolha o dia e o horário e confirme.
   → Aparece o aviso de que o **pagamento é presencial na retirada**.
5. Saia e entre como **vendedor** (`carla@recreat.com`).
6. No **Painel** o pedido aparece como pendente. Abra e toque em **Aceitar pedido**.
7. Avance o status: *Iniciar preparo* → *Marcar como pronto* → *Cliente retirou*.
8. Volte para a conta da cliente, abra o pedido e toque em **Avaliar** (1 a 5 estrelas).
9. Volte no vendedor e mostre a nota atualizada em **Avaliações**.

### Mostrando o pagamento por Pix

1. Como cliente, monte um pedido no **Ponto da Carla** (ela aceita Pix; a Duda só aceita na retirada,
   o que serve para mostrar que o app respeita a escolha de cada vendedor).
2. Na tela de agendamento, escolha **Pagar agora com Pix**.
3. Aparece o QR Code e, na outra aba, a chave copia e cola — o cliente usa a que preferir.
4. Toque em **Enviar comprovante**, escolha uma imagem qualquer da galeria e envie.
   O pedido fica **amarelo** na hora.
5. Entre como a Carla → aba **Clientes**. O pedido aparece com a faixa amarela.
6. Abra o pedido → **Confirmar que o Pix caiu**. Ele vira **verde** nos dois lados.

### Mostrando a conta única

1. Logado como cliente, vá em **Perfil → Abrir meu ponto de venda**.
2. Preencha o nome, marque o local no mapa e (se quiser) ligue o Pix com a sua chave.
3. Ao salvar, o app já entra no modo vendedor. Use **Perfil → Ir para o modo comprador**
   para mostrar que dá para ir e voltar sem trocar de login.

---

## 8. Estrutura das pastas

```
RECREAT/
├── database/
│   └── recreat.sql            # cria o banco inteiro + dados de teste
│
├── backend/                   # vira C:\xampp\htdocs\recreat-backend
│   ├── index.php              # ponto de entrada único da API
│   ├── .htaccess              # redireciona as rotas para o index.php
│   ├── config/                # config.php (dados do banco) e Database.php (PDO)
│   ├── core/                  # Router, Request, Response, Validator, Auth, Upload
│   ├── middleware/            # verificação de login e de tipo de conta
│   ├── models/                # acesso ao banco (Usuario, Vendedor, Produto, Pedido...)
│   ├── controllers/           # regras de cada rota
│   ├── routes/api.php         # lista de todos os endpoints
│   └── uploads/               # imagens enviadas pelo app (produtos/ e perfis/)
│
└── mobile/                    # aplicativo Expo
    ├── App.js
    └── src/
        ├── config/api.js      # <<< ENDEREÇO DO SERVIDOR FICA AQUI
        ├── services/api.js    # comunicação com a API
        ├── context/           # login (AuthContext) e carrinho (CartContext)
        ├── navigation/        # rotas de tela para cliente e vendedor
        ├── components/        # botões, campos, cartões, mapa (Leaflet)
        ├── theme/             # cores, espaçamentos e tipografia
        ├── utils/formato.js   # formatação de moeda, data e telefone
        └── screens/
            ├── auth/          # login e cadastro
            ├── comum/         # chat do pedido (usado pelos dois lados)
            ├── cliente/       # home, mapa, carrinho, agendamento, pagamento Pix, pedidos
            └── vendedor/      # painel, cardápio, pedidos, clientes, agenda, ponto
```

---

## 9. Endpoints da API

Todos começam com `SEU_ENDERECO/api`. As rotas marcadas com 🔒 exigem o token
(o app envia sozinho no cabeçalho `Authorization: Bearer ...`).

**Autenticação**

| Método | Rota | O que faz |
|---|---|---|
| POST | `/auth/cadastro` | cria conta de cliente ou vendedor |
| POST | `/auth/login` | entra e devolve o token |
| POST | `/auth/logout` 🔒 | encerra a sessão |
| GET | `/auth/eu` 🔒 | dados do usuário logado |

**Usuário**

| Método | Rota | O que faz |
|---|---|---|
| GET | `/usuarios/perfil` 🔒 | perfil + estatísticas |
| PUT | `/usuarios/perfil` 🔒 | edita nome, telefone e foto |
| PUT | `/usuarios/senha` 🔒 | troca a senha |

**Vendedores**

| Método | Rota | O que faz |
|---|---|---|
| GET | `/vendedores?busca=` | lista os pontos de venda |
| GET | `/vendedores/mapa` | só o necessário para os marcadores do mapa |
| GET | `/vendedores/{id}` | perfil + cardápio + avaliações |
| GET | `/vendedores/meu` 🔒 | ponto do vendedor logado + resumo do painel |
| POST | `/vendedores` 🔒 | cria o ponto de venda |
| PUT | `/vendedores/meu` 🔒 | edita o ponto |
| PUT | `/vendedores/meu/localizacao` 🔒 | salva latitude/longitude |

**Cardápio**

| Método | Rota | O que faz |
|---|---|---|
| GET | `/categorias` | lista de categorias |
| GET | `/produtos?vendedor_id=` | produtos de um vendedor |
| GET | `/produtos/meus` 🔒 | cardápio do vendedor logado |
| GET | `/produtos/{id}` | detalhe do produto |
| POST | `/produtos` 🔒 | cadastra produto |
| PUT | `/produtos/{id}` 🔒 | edita produto |
| PUT | `/produtos/{id}/disponibilidade` 🔒 | liga/desliga o produto |
| DELETE | `/produtos/{id}` 🔒 | remove produto |

**Pedidos / agendamentos**

| Método | Rota | O que faz |
|---|---|---|
| POST | `/pedidos` 🔒 | cliente confirma o agendamento |
| GET | `/pedidos?filtro=ativos\|historico\|pendente` 🔒 | lista os pedidos |
| GET | `/pedidos/{id}` 🔒 | detalhe com os itens |
| PUT | `/pedidos/{id}/status` 🔒 | vendedor muda o status |
| PUT | `/pedidos/{id}/cancelar` 🔒 | cancela |
| PUT | `/pedidos/{id}/agendamento` 🔒 | remarca data/hora |
| GET | `/pedidos/agenda` 🔒 | agenda do vendedor por dia |
| PUT | `/pedidos/{id}/pagamento` 🔒 | vendedor confirma (ou desfaz) o recebimento |

Na listagem, o app envia `?como=cliente` ou `?como=vendedor` para dizer de que lado está olhando —
é o que faz a conta única funcionar.

**Chat do pedido**

| Método | Rota | O que faz |
|---|---|---|
| GET | `/pedidos/{id}/mensagens?depois=` 🔒 | busca as mensagens (só as novas, se informar `depois`) |
| POST | `/pedidos/{id}/mensagens` 🔒 | envia texto ou comprovante |

**Avaliações e imagens**

| Método | Rota | O que faz |
|---|---|---|
| POST | `/avaliacoes` 🔒 | cliente avalia um pedido retirado |
| GET | `/avaliacoes?vendedor_id=` | avaliações de um vendedor |
| GET | `/avaliacoes/minhas` 🔒 | avaliações recebidas pelo vendedor |
| POST | `/uploads/produto` 🔒 | envia a foto do produto |
| POST | `/uploads/perfil` 🔒 | envia a foto de perfil |
| POST | `/uploads/comprovante` 🔒 | envia o comprovante do Pix |
| GET | `/vendedores/meus-clientes` 🔒 | resumo de quem já comprou do vendedor |

### Estados do pedido

```
pendente ──► aceito ──► em_preparo ──► pronto ──► retirado
    │           │            │            │
    │           └────────────┴────────────┴──► cancelado
    └──► recusado
```

### Situação do pagamento (as cores)

Além do status acima, todo pedido tem uma situação de pagamento própria, que é o que gera as cores
na aba **Clientes** do vendedor:

| Cor | Quando aparece |
|---|---|
| 🔵 Azul | o cliente escolheu pagar **na retirada** e ainda não pagou |
| 🟡 Amarelo | o cliente escolheu **Pix** e o vendedor ainda não confirmou |
| 🟢 Verde | o vendedor confirmou que recebeu |

Quem muda de amarelo para verde é sempre o **vendedor**, depois de conferir na conta dele.
Quando o cliente envia o comprovante no chat, o pedido continua amarelo, mas passa a mostrar
*"comprovante enviado"* — o app nunca marca como pago sozinho.

O cliente só consegue cancelar enquanto o pedido está **pendente** ou **aceito**.
A avaliação só libera depois que o pedido vira **retirado**, e cada pedido só pode ser avaliado uma vez.

---

## 10. Erros comuns e como resolver

**"Network request failed" / "Não conseguimos falar com o servidor"**
- O Apache está ligado no XAMPP?
- O `API_BASE_URL` está com o IP certo (passo 4)? Não pode ser `localhost` no celular físico.
- Celular e computador estão no **mesmo Wi‑Fi**?
- Teste no navegador do **celular**: `http://SEU_IP/recreat-backend/api`. Se não abrir no navegador,
  o problema é de rede, não do app.
- **Firewall do Windows**: quando o Apache subiu pela primeira vez, o Windows perguntou se
  permitia o acesso. Se você clicou em "Cancelar", vá em *Painel de Controle → Sistema e Segurança →
  Firewall do Windows Defender → Permitir um aplicativo* e libere o **Apache HTTP Server** em
  *Redes particulares*.

**404 em todas as rotas, mas `index.php` abre**
O `mod_rewrite` está desligado. Abra `C:\xampp\apache\conf\httpd.conf`, procure a linha
`#LoadModule rewrite_module modules/mod_rewrite.so` e **tire o `#`**. Depois, procure o bloco
`<Directory "C:/xampp/htdocs">` e troque `AllowOverride None` por `AllowOverride All`.
Reinicie o Apache.

**Erro de conexão com o banco**
- MySQL ligado no XAMPP?
- O arquivo `database/recreat.sql` foi importado?
- Se você definiu senha para o root, coloque a mesma em `config/config.php`.

**A porta 80 já está em uso (o Apache não sobe)**
Normalmente é o Skype ou o IIS. Feche o programa ou mude a porta do Apache para 8080
(*Config → httpd.conf → `Listen 8080`*). Se mudar a porta, o endereço no app passa a ser
`http://192.168.0.15:8080/recreat-backend`.

**O mapa aparece em branco**
O mapa carrega o Leaflet e as imagens do OpenStreetMap pela internet.
O celular precisa estar com internet (Wi‑Fi com acesso à web). Só o servidor é local.

**"Não foi possível salvar a imagem no servidor"**
A pasta `backend/uploads` precisa existir e ter permissão de escrita.
No Windows isso costuma funcionar direto; se der erro, clique com o botão direito na pasta →
*Propriedades → Segurança* e libere a escrita.

**"Cannot find module 'babel-preset-expo'" (tela vermelha, erro 500)**
Falta a biblioteca que compila o código. Dentro da pasta `mobile`:

```
npx expo install babel-preset-expo
npx expo start -c
```

O `-c` limpa o cache do Metro. Sem ele o erro continua aparecendo mesmo depois de instalar.

**"Unable to resolve react-native-qrcode-svg" ou o QR Code não aparece**
Faltam as bibliotecas do QR. Dentro de `mobile`:

```
npx expo install react-native-svg react-native-qrcode-svg expo-clipboard
npx expo start -c
```

**O botão "Confirmar que o Pix caiu" não aparece**
Você entrou como cliente. Essa ação é só do vendedor: troque para o **modo vendedor** no perfil
(ou entre com uma conta que tenha ponto de venda) e abra o pedido pela aba **Pedidos** ou **Clientes**.

**Erro "Unknown column tipo_pagamento" ou "Table recreat.mensagem doesn't exist"**
O banco está na versão antiga. Importe `database/atualizacao_v2.sql` no phpMyAdmin.

**Aviso de versão do Expo Go**
Rode `npx expo install --fix` dentro da pasta `mobile` e depois `npx expo start -c`
(o `-c` limpa o cache).

**Mudou o IP da rede (trocou de Wi‑Fi)**
É só rodar `ipconfig` de novo e atualizar `mobile/src/config/api.js`.

---

## 11. Alterações feitas no banco de dados original

O banco antigo tinha só 4 tabelas (`usuario`, `produto`, `pedido`, `item_pedido`) e não dava
suporte ao que o app precisa. Resumo do que mudou:

**Tabelas novas**
- `vendedor` — separa a *pessoa* (usuário) do *ponto de venda*, com nome do ponto, descrição,
  horário, referência, foto de capa e **latitude/longitude** (é o que faz o mapa funcionar).
- `categoria` — organiza o cardápio (Salgados fritos, Assados, Doces, Bebidas, Combos).
- `avaliacao` — nota de 1 a 5 e comentário, ligada ao pedido.
- `sessao` — guarda os tokens de login.

**Mudanças nas tabelas que já existiam**
- `usuario` ganhou `tipo_conta` (cliente/vendedor), `foto` e datas de criação/atualização.
- `produto` deixou de ser "solto": agora pertence a um `vendedor_id` e a uma `categoria_id`,
  e ganhou `disponivel` para pausar sem apagar.
- `pedido` ganhou `codigo` (ex.: RC4F2A), `vendedor_id`, `data_retirada` e `horario_retirada`
  (é o agendamento em si) e `observacao`.
- `item_pedido` passou a guardar `nome_produto` e `preco_unitario` **no momento da compra**.
  Assim, se o vendedor mudar o preço depois, o histórico do pedido não muda.

**Adicionado na versão 2 (pagamento, chat e conta única)**
- `vendedor` ganhou `chave_pix`, `tipo_chave_pix`, `nome_recebedor`, `cidade_recebedor`,
  `aceita_pix` e `aceita_retirada` — é o que permite gerar o QR Code do Pix com a chave do
  próprio vendedor.
- `pedido` ganhou `tipo_pagamento` (retirada ou pix), `pagamento_status`
  (pendente / comprovante_enviado / pago) e `pago_em`. É esse par de campos que define a cor
  azul, amarela ou verde.
- Tabela nova `mensagem` — o chat de cada pedido, onde o comprovante do Pix é enviado.
- `usuario.tipo_conta` continua existindo, mas virou só a preferência escolhida no cadastro.
  Quem manda agora é ter (ou não) uma linha na tabela `vendedor`. Foi assim que a conta ficou
  única: a mesma pessoa compra e vende.

**Correções técnicas**
- Todos os valores em dinheiro trocaram de `FLOAT` para `DECIMAL(10,2)` — `FLOAT` arredonda errado.
- O `status` do pedido virou `ENUM` com os 7 estados válidos, em vez de texto livre.
- Foram removidos os campos de pagamento online (`transacao_id`, `status_pagamento`,
  `data_pagamento`) e o `pontos_fidelidade`, porque o projeto não faz pagamento pelo app.
  Ficou só `forma_pagamento`, que já vem preenchido com *"Presencial na retirada"*.
- Chaves estrangeiras com `ON DELETE` definido, índices nas colunas usadas em busca e
  `criado_em` / `atualizado_em` em todas as tabelas.
- Charset padronizado em `utf8mb4` (acentos e emojis funcionam).
- Criada a visão `vw_vendedor`, que já traz a nota média e o total de avaliações prontos.

---

## 12. Observações do projeto

- **O app não processa pagamento nem cobra taxa.** Existem duas formas, e quem escolhe é o cliente:
  *na retirada* (dinheiro em mãos) ou *Pix antecipado*. No Pix, o app apenas **monta** o código
  (padrão BR Code do Banco Central, gerado offline em `backend/core/Pix.php`) com a chave do próprio
  vendedor. O dinheiro vai direto do banco do cliente para o banco do vendedor — o RECREAT não
  recebe, não guarda e não intermedeia nada. Por isso continua custando R$ 0,00.
- **A conta é única.** Quem compra pode abrir um ponto e vender; quem vende continua comprando de
  outros pontos. É o mesmo login, alternando entre *modo comprador* e *modo vendedor* no perfil.
  A única trava é que ninguém pode comprar do próprio ponto.
- As senhas são guardadas com `password_hash` (bcrypt) — nunca em texto puro.
- Todas as consultas usam *prepared statements* (PDO), o que protege contra SQL Injection.
- O mapa usa **Leaflet + OpenStreetMap** dentro de um WebView. Não precisa de chave, cartão
  de crédito nem conta em nenhum serviço.
