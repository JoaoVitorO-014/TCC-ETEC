<?php
/**
 * Todas as rotas da API do RECREAT.
 * Prefixo: /api
 */

$router = new Router();

// ---------------- Autenticacao ----------------
$router->post('api/auth/cadastro', 'AuthController@cadastro');
$router->post('api/auth/login',    'AuthController@login');
$router->post('api/auth/logout',   'AuthController@logout');
$router->get ('api/auth/eu',       'AuthController@eu');

// ---------------- Usuarios ----------------
$router->get ('api/usuarios/perfil', 'UsuarioController@perfil');
$router->put ('api/usuarios/perfil', 'UsuarioController@atualizar');
$router->put ('api/usuarios/senha',  'UsuarioController@alterarSenha');

// ---------------- Vendedores ----------------
// as rotas fixas vem antes de {id} para nao serem "engolidas" pelo parametro
$router->get ('api/vendedores/mapa',            'VendedorController@mapa');
$router->get ('api/vendedores/meu',             'VendedorController@meu');
$router->put ('api/vendedores/meu',             'VendedorController@atualizar');
$router->put ('api/vendedores/meu/localizacao', 'VendedorController@localizacao');
$router->get ('api/vendedores/meus-clientes',    'VendedorController@clientes');
$router->post('api/vendedores',                 'VendedorController@criar');
$router->get ('api/vendedores',                 'VendedorController@listar');
$router->get ('api/vendedores/{id}',            'VendedorController@detalhe');

// ---------------- Categorias ----------------
$router->get('api/categorias', 'CategoriaController@listar');

// ---------------- Produtos ----------------
$router->get   ('api/produtos/meus',                 'ProdutoController@meus');
$router->get   ('api/produtos',                      'ProdutoController@listar');
$router->post  ('api/produtos',                      'ProdutoController@criar');
$router->get   ('api/produtos/{id}',                 'ProdutoController@detalhe');
$router->put   ('api/produtos/{id}',                 'ProdutoController@atualizar');
$router->put   ('api/produtos/{id}/disponibilidade', 'ProdutoController@disponibilidade');
$router->delete('api/produtos/{id}',                 'ProdutoController@excluir');

// ---------------- Pedidos / agendamentos ----------------
$router->get ('api/pedidos/agenda',            'PedidoController@agenda');
$router->get ('api/pedidos',                   'PedidoController@listar');
$router->post('api/pedidos',                   'PedidoController@criar');
$router->get ('api/pedidos/{id}',              'PedidoController@detalhe');
$router->put ('api/pedidos/{id}/status',       'PedidoController@alterarStatus');
$router->put ('api/pedidos/{id}/cancelar',     'PedidoController@cancelar');
$router->put ('api/pedidos/{id}/agendamento',  'PedidoController@reagendar');
$router->put ('api/pedidos/{id}/pagamento',   'PedidoController@alterarPagamento');

// ---------------- Chat do pedido (e por onde vai o comprovante do Pix) ----------------
$router->get ('api/pedidos/{id}/mensagens',   'ChatController@listar');
$router->post('api/pedidos/{id}/mensagens',   'ChatController@enviar');

// ---------------- Avaliacoes ----------------
$router->get ('api/avaliacoes/minhas',        'AvaliacaoController@minhas');
$router->get ('api/avaliacoes/media/{id}',    'AvaliacaoController@media');
$router->get ('api/avaliacoes',               'AvaliacaoController@listar');
$router->post('api/avaliacoes',               'AvaliacaoController@criar');

// ---------------- Uploads ----------------
$router->post('api/uploads/produto', 'UploadController@produto');
$router->post('api/uploads/perfil',  'UploadController@perfil');
$router->post('api/uploads/comprovante', 'UploadController@comprovante');

// ---------------- Teste rapido ----------------
$router->get('api', 'StatusController@ping');
$router->get('', 'StatusController@ping');

return $router;
