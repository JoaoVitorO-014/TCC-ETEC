<div align="center">

# 🥟 RECREAT

**Encontre, agende e retire salgados sem fila, dentro da sua escola.**

Aplicativo mobile que conecta quem vende e quem compra salgados em um ambiente escolar, com mapa dos pontos de venda, agendamento de retirada, pagamento por Pix e chat por pedido.

![React Native](https://img.shields.io/badge/React_Native-0.81-61DAFB?logo=react&logoColor=white)
![Expo](https://img.shields.io/badge/Expo_SDK-54-000020?logo=expo&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-7.4%2B-777BB4?logo=php&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-MariaDB-4479A1?logo=mysql&logoColor=white)
![Custo](https://img.shields.io/badge/custo-R%24%200%2C00-1E8E5A)
![Status](https://img.shields.io/badge/status-TCC%20conclu%C3%ADdo-F2701E)

</div>

---

## 📖 Sobre o projeto

O **RECREAT** nasceu como Trabalho de Conclusão de Curso (TCC) na **Etec Prof. Pedro Leme Brisolla Sobrinho**, em Ipaussu/SP. A ideia é resolver um problema comum do intervalo: filas longas, salgado que acaba antes de chegar a sua vez e vendedores sem previsão de demanda.

Com o app, o cliente **encontra os pontos de venda no mapa**, monta o pedido, **agenda dia e horário de retirada** e acompanha cada etapa. O vendedor recebe os pedidos já agendados, organiza a produção e controla quem pagou.

### Restrição principal: custo zero

Todo o projeto foi pensado para **não gastar nada**. Não há API paga, chave de mapa, serviço de nuvem, gateway de pagamento nem conta que exija cartão de crédito.

| Necessidade | Como foi resolvida sem custo |
|---|---|
| Mapa | Leaflet + OpenStreetMap dentro de um `WebView` (sem chave de API) |
| Servidor e banco | XAMPP rodando na própria máquina |
| Pagamento Pix | O próprio backend monta o código BR Code, offline |
| Chat | Consulta ao próprio servidor a cada 4 segundos, sem serviço de mensagens |
| Imagens | Salvas na pasta `backend/uploads` |

---

## ✨ Funcionalidades

### 🛍️ Para quem compra
- Cadastro, login e perfil com foto
- **Mapa real** com os pontos de venda; toque no marcador para abrir o perfil
- Cardápio por vendedor, com categorias, fotos e disponibilidade
- Carrinho com quantidades e total (um vendedor por pedido)
- **Agendamento** de data e horário de retirada
- Escolha entre **pagar na retirada** ou **pagar com Pix** (QR Code ou chave copia e cola)
- Acompanhamento do pedido etapa por etapa e histórico
- Chat com o vendedor e envio do comprovante
- Avaliação de 1 a 5 estrelas com comentário

### 🏪 Para quem vende
- Painel com pedidos do dia, valores previstos e nota média
- Cadastro de ponto de venda com **localização marcada no mapa**
- Cardápio completo: criar, editar, pausar e excluir produtos
- Receber, aceitar, recusar e avançar pedidos (aceito → em preparo → pronto → retirado)
- Agenda de retiradas organizada por dia
- Aba **Clientes** com o pagamento de cada pedido destacado por cor
- Configuração da chave Pix e das formas de pagamento aceitas
- Avaliações recebidas com distribuição das notas

### 🔁 Conta única
Quem compra também pode vender, e quem vende continua podendo comprar. É **o mesmo login**, alternando entre *modo comprador* e *modo vendedor* no perfil. A única regra é que ninguém compra do próprio ponto.

---

## 💳 Como funciona o pagamento

O RECREAT **não processa pagamento, não recebe dinheiro e não cobra taxa**. O app apenas registra a forma escolhida e ajuda a conferir.

| Cor | Situação | Quando aparece |
|---|---|---|
| 🔵 Azul | Pagar na retirada | O cliente vai pagar em mãos |
| 🟡 Amarelo | Pix pendente | Escolheu Pix e o vendedor ainda não confirmou |
| 🟢 Verde | Pago | O vendedor conferiu na conta e confirmou |

**Fluxo do Pix:**

1. O cliente escolhe *Pagar agora com Pix* no agendamento
2. O app exibe o **QR Code** e a **chave copia e cola**, gerados no padrão BR Code do Banco Central
3. O cliente paga pelo app do banco dele e envia o comprovante no chat
4. O vendedor confere na própria conta e toca em *Confirmar que o Pix caiu*
5. O pedido fica verde para os dois lados

> O app **nunca marca um pedido como pago sozinho**. Não existe como ele verificar o recebimento, então a confirmação é sempre do vendedor. O dinheiro vai direto da conta do cliente para a conta do vendedor.

---

## 🏗️ Arquitetura

```mermaid
flowchart LR
    A["📱 App mobile<br/>React Native + Expo"] -- "HTTP + JSON<br/>Bearer token" --> B["🌐 API REST<br/>PHP + PDO"]
    B --> C[("🗄️ MySQL / MariaDB")]
    B --> D["📁 uploads/<br/>imagens"]
    A -. "tiles" .-> E["🗺️ OpenStreetMap"]
```

O backend segue uma organização em camadas, sem framework:

```
Requisição → Router → Middleware (auth) → Controller → Model → Banco
```

### Ciclo de vida do pedido

```mermaid
stateDiagram-v2
    [*] --> pendente
    pendente --> aceito
    pendente --> recusado
    aceito --> em_preparo
    em_preparo --> pronto
    pronto --> retirado
    pendente --> cancelado
    aceito --> cancelado
    retirado --> [*]
    recusado --> [*]
    cancelado --> [*]
```

O cliente só consegue cancelar enquanto o pedido está **pendente** ou **aceito**. A avaliação só é liberada depois de **retirado**, e cada pedido pode ser avaliado uma única vez.

---

## 🧰 Tecnologias

| Camada | Tecnologia |
|---|---|
| **Mobile** | React Native 0.81, Expo SDK 54, React Navigation 7 |
| **Mapa** | Leaflet 1.9 + OpenStreetMap via `react-native-webview` |
| **QR Code** | `react-native-qrcode-svg` |
| **Backend** | PHP 7.4+ (API REST), PDO com *prepared statements* |
| **Banco** | MySQL / MariaDB (utf8mb4) |
| **Autenticação** | Token opaco de 64 caracteres, senha com `password_hash` (bcrypt) |
| **Ambiente** | XAMPP (Apache + MySQL) |

---

## 📂 Estrutura do repositório

```
RECREAT/
├── database/
│   ├── recreat.sql              # cria o banco do zero + dados de teste
│   └── atualizacao_v2.sql       # migração para quem já tinha o banco da v1
│
├── backend/                     # vira C:\xampp\htdocs\recreat-backend
│   ├── index.php                # ponto de entrada único
│   ├── config/                  # dados do banco e conexão PDO
│   ├── core/                    # Router, Request, Response, Validator, Auth, Upload, Pix
│   ├── middleware/              # verificação de login
│   ├── models/                  # acesso ao banco
│   ├── controllers/             # regras de cada rota
│   ├── routes/api.php           # todos os endpoints
│   └── uploads/                 # imagens enviadas pelo app
│
└── mobile/
    ├── App.js
    └── src/
        ├── config/api.js        # ← endereço do servidor fica aqui
        ├── services/            # comunicação com a API
        ├── context/             # login e carrinho
        ├── navigation/          # rotas do comprador e do vendedor
        ├── components/          # botões, cartões, mapa, QR Pix
        ├── theme/               # cores, espaçamentos, tipografia
        └── screens/
            ├── auth/            # login e cadastro
            ├── cliente/         # home, mapa, carrinho, agendamento, pedidos
            ├── vendedor/        # painel, cardápio, clientes, agenda
            └── comum/           # chat do pedido
```

---

## 🗄️ Banco de dados

**9 tabelas** e **1 view**, todas com chaves estrangeiras, índices e `criado_em` / `atualizado_em`.

| Tabela | Função |
|---|---|
| `usuario` | Contas de todas as pessoas (compram e vendem) |
| `sessao` | Tokens de login |
| `vendedor` | Ponto de venda: localização, horário e dados do Pix |
| `categoria` | Organização do cardápio |
| `produto` | Itens à venda de cada vendedor |
| `pedido` | Agendamento, status do pedido e situação do pagamento |
| `item_pedido` | Produtos de cada pedido, com nome e preço da época da compra |
| `avaliacao` | Nota e comentário, uma por pedido |
| `mensagem` | Chat de cada pedido e comprovantes do Pix |
| `vw_vendedor` *(view)* | Vendedor com nota média e total de avaliações já calculados |

Decisões que valem destacar:

- Valores em dinheiro usam `DECIMAL(10,2)`, nunca `FLOAT`
- `item_pedido` guarda `nome_produto` e `preco_unitario` **no momento da compra**, então mudar o preço depois não altera o histórico
- `vendedor.usuario_id` e `avaliacao.pedido_id` são `UNIQUE`, o que garante um ponto por pessoa e uma avaliação por pedido

---

## 🚀 Como executar

### Pré-requisitos

- [XAMPP](https://www.apachefriends.org) (Apache + MySQL + PHP 7.4 ou superior)
- [Node.js](https://nodejs.org) 18 ou superior (LTS)
- App **Expo Go** no celular (Play Store / App Store)
- Computador e celular na **mesma rede Wi‑Fi**

### 1. Banco de dados

1. Abra o XAMPP e inicie o **Apache** e o **MySQL**
2. Acesse `http://localhost/phpmyadmin`
3. Aba **Importar** → escolha `database/recreat.sql` → **Executar**

> Já tinha o banco da versão 1? Importe `database/atualizacao_v2.sql`. Ele só adiciona o que falta e não apaga nada.

### 2. Backend

1. Copie a pasta `backend` para `C:\xampp\htdocs` e renomeie para **`recreat-backend`**
2. Confira os dados do banco em `config/config.php` (o padrão do XAMPP já funciona)
3. Para aceitar fotos, edite o `php.ini` do XAMPP e reinicie o Apache:

```ini
upload_max_filesize = 20M
post_max_size = 20M
max_execution_time = 120
```

4. Teste no navegador: `http://localhost/recreat-backend/api`. Deve aparecer `"banco":"conectado"`

### 3. Aplicativo

Descubra o IP do computador com `ipconfig` (campo *Endereço IPv4*) e coloque em `mobile/src/config/api.js`:

```js
export const API_BASE_URL = 'http://SEU_IP/recreat-backend';
```

| Onde você vai testar | Valor de `API_BASE_URL` |
|---|---|
| Celular físico com Expo Go | `http://SEU_IP/recreat-backend` |
| Emulador Android | `http://10.0.2.2/recreat-backend` |
| Navegador / simulador iOS | `http://localhost/recreat-backend` |

Depois, dentro da pasta `mobile`:

```bash
npm install
npx expo install --fix
npx expo start -c
```

Escaneie o QR Code com o Expo Go.

---

## 🔑 Contas de teste

A senha de todas é **`123456`**.

| Perfil | E-mail | Observação |
|---|---|---|
| Cliente | `ana@recreat.com` | Já tem histórico de pedidos |
| Cliente | `bruno@recreat.com` | |
| Vendedor | `carla@recreat.com` | Aceita **Pix** e retirada |
| Vendedor | `diego@recreat.com` | Aceita **Pix** e retirada |
| Vendedor | `eduarda@recreat.com` | Aceita **só retirada** |

A tela de login tem atalhos que já preenchem essas contas.

---

## 🔌 API

A API tem **42 rotas** sob `/api`. As protegidas exigem o cabeçalho `Authorization: Bearer <token>`.

| Grupo | Exemplos |
|---|---|
| Autenticação | `POST /auth/cadastro`, `POST /auth/login`, `GET /auth/eu` |
| Usuário | `GET/PUT /usuarios/perfil`, `PUT /usuarios/senha` |
| Vendedores | `GET /vendedores/mapa`, `GET /vendedores/{id}`, `PUT /vendedores/meu/localizacao` |
| Cardápio | `GET /produtos?vendedor_id=`, `POST /produtos`, `PUT /produtos/{id}/disponibilidade` |
| Pedidos | `POST /pedidos`, `GET /pedidos?como=cliente\|vendedor`, `PUT /pedidos/{id}/status` |
| Pagamento | `PUT /pedidos/{id}/pagamento` |
| Chat | `GET/POST /pedidos/{id}/mensagens` |
| Avaliações | `POST /avaliacoes`, `GET /avaliacoes/minhas` |
| Imagens | `POST /uploads/produto`, `/uploads/perfil`, `/uploads/comprovante` |

Todas as respostas seguem o mesmo formato:

```json
{ "sucesso": true, "mensagem": "...", "dados": { } }
```

---

## 🛠️ Problemas comuns

<details>
<summary><b>"Network request failed" / "Não foi possível falar com o servidor"</b></summary>

- O Apache está ligado no XAMPP?
- O IP em `mobile/src/config/api.js` é o do computador **na rede atual**? Trocou de Wi‑Fi? Rode `ipconfig` de novo
- Abra `http://SEU_IP/recreat-backend/api` no navegador **do celular**. Se não abrir, é rede ou firewall
- Libere o **Apache HTTP Server** no Firewall do Windows (redes particulares)
</details>

<details>
<summary><b>404 em todas as rotas</b></summary>

O `mod_rewrite` está desligado. No `httpd.conf` do Apache, remova o `#` de `LoadModule rewrite_module` e troque `AllowOverride None` por `AllowOverride All` no bloco do `htdocs`. Reinicie o Apache.
</details>

<details>
<summary><b>"Cannot find module 'babel-preset-expo'" ou "Unable to resolve @expo/vector-icons"</b></summary>

```bash
npx expo install babel-preset-expo @expo/vector-icons
npx expo start -c
```
</details>

<details>
<summary><b>O mapa aparece em branco</b></summary>

O Leaflet e as imagens do OpenStreetMap vêm da internet. O celular precisa de acesso à web; só o servidor é local.
</details>

<details>
<summary><b>A foto não sobe</b></summary>

Aumente `upload_max_filesize` e `post_max_size` no `php.ini` (veja o passo 2 do backend) e reinicie o Apache.
</details>

<details>
<summary><b>"Unknown column tipo_pagamento" ou "Table mensagem doesn't exist"</b></summary>

O banco está na versão antiga. Importe `database/atualizacao_v2.sql`.
</details>

---

## 🔒 Segurança

- Senhas guardadas com `password_hash` (bcrypt), nunca em texto puro
- Todas as consultas usam *prepared statements* (PDO), contra SQL Injection
- Uploads validam o tipo real do arquivo e o tamanho
- Cada rota confere se o usuário tem permissão sobre aquele pedido, produto ou ponto

> ⚠️ **Este projeto foi feito para rodar localmente, em ambiente de demonstração.** Antes de publicar em um servidor de verdade, defina uma senha para o usuário `root` do MySQL, troque `DEBUG` para `false` em `config/config.php` e restrinja o CORS em `index.php`.

---

## 🖼️ Telas

<!--
  Quando tiver as capturas de tela, salve em docs/screenshots/ e apague as
  marcas de comentário deste bloco para exibir a galeria.

<p align="center">
  <img src="docs/screenshots/login.png" width="200" alt="Login">
  <img src="docs/screenshots/mapa.png" width="200" alt="Mapa dos pontos de venda">
  <img src="docs/screenshots/cardapio.png" width="200" alt="Cardápio do vendedor">
  <img src="docs/screenshots/pix.png" width="200" alt="Pagamento por Pix">
</p>
<p align="center">
  <img src="docs/screenshots/chat.png" width="200" alt="Chat com comprovante">
  <img src="docs/screenshots/painel.png" width="200" alt="Painel do vendedor">
  <img src="docs/screenshots/clientes.png" width="200" alt="Aba Clientes com cores de pagamento">
  <img src="docs/screenshots/pedido.png" width="200" alt="Detalhe do pedido">
</p>
-->

*Capturas de tela em breve.*

---

## 👥 Autores

Projeto desenvolvido por alunos do curso de **Desenvolvimento de Sistemas** da Etec Prof. Pedro Leme Brisolla Sobrinho, Ipaussu/SP, 2026:

- João Vitor Oliveira dos Santos
- Leonardo Bernardes Mori
- Leonardo Maciel Zanata
- Matheus Henrique Borges

---

<div align="center">

Feito com 🧡 e muito salgado.

</div>
