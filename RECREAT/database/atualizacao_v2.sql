-- =====================================================================
--  RECREAT - ATUALIZACAO v2
--  Adiciona: pagamento (na retirada / Pix), chat do pedido e conta unica
--            (a mesma pessoa pode comprar e vender)
--
--  COMO USAR: phpMyAdmin -> banco "recreat" -> aba Importar
--             -> escolher este arquivo -> Executar
--
--  Este script NAO apaga nada. Pode ser rodado no banco que ja existe.
-- =====================================================================

USE `recreat`;

-- ---------------------------------------------------------------------
-- 1) VENDEDOR: dados da chave Pix e formas de pagamento aceitas
-- ---------------------------------------------------------------------
ALTER TABLE `vendedor`
  ADD COLUMN `chave_pix`        VARCHAR(140) DEFAULT NULL AFTER `foto_capa`,
  ADD COLUMN `tipo_chave_pix`   ENUM('cpf','cnpj','email','telefone','aleatoria')
                                DEFAULT NULL AFTER `chave_pix`,
  ADD COLUMN `nome_recebedor`   VARCHAR(60)  DEFAULT NULL AFTER `tipo_chave_pix`,
  ADD COLUMN `cidade_recebedor` VARCHAR(60)  NOT NULL DEFAULT 'IPAUSSU' AFTER `nome_recebedor`,
  ADD COLUMN `aceita_pix`       TINYINT(1)   NOT NULL DEFAULT 0 AFTER `cidade_recebedor`,
  ADD COLUMN `aceita_retirada`  TINYINT(1)   NOT NULL DEFAULT 1 AFTER `aceita_pix`;

-- ---------------------------------------------------------------------
-- 2) PEDIDO: como vai ser pago e se ja foi pago
--    tipo_pagamento    -> escolha do cliente no agendamento
--    pagamento_status  -> e o que define a cor na lista do vendedor
--       pendente             = ainda nao pago
--       comprovante_enviado  = cliente mandou o comprovante no chat
--       pago                 = vendedor conferiu no banco e liberou
-- ---------------------------------------------------------------------
ALTER TABLE `pedido`
  ADD COLUMN `tipo_pagamento`   ENUM('retirada','pix') NOT NULL DEFAULT 'retirada'
                                AFTER `status`,
  ADD COLUMN `pagamento_status` ENUM('pendente','comprovante_enviado','pago')
                                NOT NULL DEFAULT 'pendente' AFTER `tipo_pagamento`,
  ADD COLUMN `pago_em`          DATETIME DEFAULT NULL AFTER `pagamento_status`,
  ADD KEY `idx_pedido_pagamento` (`tipo_pagamento`,`pagamento_status`);

-- Pedidos antigos continuam como "pagar na retirada"
UPDATE `pedido`
   SET `tipo_pagamento` = 'retirada',
       `forma_pagamento` = 'Presencial na retirada'
 WHERE `tipo_pagamento` IS NULL OR `forma_pagamento` = '';

-- Pedidos ja retirados foram pagos na mao, entao ficam verdes
UPDATE `pedido`
   SET `pagamento_status` = 'pago',
       `pago_em` = `atualizado_em`
 WHERE `status` = 'retirado';

-- ---------------------------------------------------------------------
-- 3) MENSAGEM: o chat entre cliente e vendedor dentro de cada pedido
--    E aqui que o comprovante do Pix e enviado (campo imagem).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `mensagem` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `pedido_id`    INT UNSIGNED NOT NULL,
  `remetente_id` INT UNSIGNED NOT NULL,
  `texto`        VARCHAR(600) DEFAULT NULL,
  `imagem`       VARCHAR(255) DEFAULT NULL,   -- comprovante (caminho em /uploads)
  `comprovante`  TINYINT(1)   NOT NULL DEFAULT 0,
  `lida`         TINYINT(1)   NOT NULL DEFAULT 0,
  `criado_em`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mensagem_pedido` (`pedido_id`,`id`),
  KEY `idx_mensagem_lida` (`pedido_id`,`lida`),
  CONSTRAINT `fk_mensagem_pedido` FOREIGN KEY (`pedido_id`)
    REFERENCES `pedido` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mensagem_usuario` FOREIGN KEY (`remetente_id`)
    REFERENCES `usuario` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4) CONTA UNICA: quem vende tambem compra, quem compra tambem vende
--    A coluna tipo_conta continua existindo, mas agora e so a preferencia
--    escolhida no cadastro. Quem manda e ter (ou nao) um ponto de venda
--    na tabela vendedor.
-- ---------------------------------------------------------------------
ALTER TABLE `usuario`
  MODIFY COLUMN `tipo_conta` ENUM('cliente','vendedor') NOT NULL DEFAULT 'cliente'
  COMMENT 'apenas a preferencia do cadastro - a permissao de vender vem da tabela vendedor';

-- ---------------------------------------------------------------------
-- 5) VIEW atualizada com os campos novos do Pix
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW `vw_vendedor` AS
SELECT
  v.id, v.usuario_id, v.nome_ponto, v.descricao, v.latitude, v.longitude,
  v.referencia, v.horario, v.foto_capa, v.aceita_pedidos,
  v.chave_pix, v.tipo_chave_pix, v.nome_recebedor, v.cidade_recebedor,
  v.aceita_pix, v.aceita_retirada,
  u.nome AS nome_usuario, u.email, u.telefone, u.foto,
  ROUND(COALESCE((SELECT AVG(a.nota) FROM avaliacao a WHERE a.vendedor_id = v.id), 0), 2) AS nota_media,
  (SELECT COUNT(*) FROM avaliacao a WHERE a.vendedor_id = v.id) AS total_avaliacoes
FROM vendedor v
JOIN usuario u ON u.id = v.usuario_id
WHERE u.ativo = 1;

-- ---------------------------------------------------------------------
-- 6) Dados de teste: liga o Pix nos vendedores de exemplo
-- ---------------------------------------------------------------------
UPDATE `vendedor` SET
  `chave_pix` = 'carla@recreat.com', `tipo_chave_pix` = 'email',
  `nome_recebedor` = 'CARLA MENDES', `cidade_recebedor` = 'IPAUSSU',
  `aceita_pix` = 1, `aceita_retirada` = 1
WHERE `id` = 1;

UPDATE `vendedor` SET
  `chave_pix` = '14991010003', `tipo_chave_pix` = 'telefone',
  `nome_recebedor` = 'DIEGO ALVES', `cidade_recebedor` = 'IPAUSSU',
  `aceita_pix` = 1, `aceita_retirada` = 1
WHERE `id` = 2;

-- A Duda aceita so na retirada (serve para mostrar os dois casos na apresentacao)
UPDATE `vendedor` SET
  `aceita_pix` = 0, `aceita_retirada` = 1
WHERE `id` = 3;

-- Deixa um pedido de exemplo aguardando confirmacao do Pix (amarelo)
UPDATE `pedido` SET `tipo_pagamento` = 'pix', `pagamento_status` = 'comprovante_enviado'
 WHERE `status` IN ('aceito','em_preparo') LIMIT 1;

SELECT 'Atualizacao v2 aplicada com sucesso.' AS resultado;
