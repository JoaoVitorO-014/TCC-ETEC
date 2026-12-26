  `referencia`    VARCHAR(180)  DEFAULT NULL,      -- "Ao lado da quadra", "Bloco B" ...
  `horario`       VARCHAR(120)  DEFAULT NULL,      -- "Seg a Sex, 09h30 as 16h"
  `foto_capa`     VARCHAR(255)  DEFAULT NULL,
  `aceita_pedidos` TINYINT(1)   NOT NULL DEFAULT 1,
  -- Pagamento por Pix (a chave e do proprio vendedor, o app nao processa nada)
  `chave_pix`        VARCHAR(140) DEFAULT NULL,
  `tipo_chave_pix`   ENUM('cpf','cnpj','email','telefone','aleatoria') DEFAULT NULL,
  `nome_recebedor`   VARCHAR(60)  DEFAULT NULL,   -- nome que aparece no app do banco
  `cidade_recebedor` VARCHAR(60)  NOT NULL DEFAULT 'IPAUSSU',
  `aceita_pix`       TINYINT(1)   NOT NULL DEFAULT 0,
  `aceita_retirada`  TINYINT(1)   NOT NULL DEFAULT 1,
  `criado_em`     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_vendedor_usuario` (`usuario_id`),
  KEY `idx_vendedor_coord` (`latitude`,`longitude`),
  CONSTRAINT `fk_vendedor_usuario` FOREIGN KEY (`usuario_id`)
    REFERENCES `usuario` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- CATEGORIA  (fritos, assados, doces, bebidas...)
-- ---------------------------------------------------------------------
CREATE TABLE `categoria` (
  `id`    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome`  VARCHAR(60) NOT NULL,
  `icone` VARCHAR(40) DEFAULT NULL,                -- nome do icone Ionicons
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_categoria_nome` (`nome`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- PRODUTO  (cardapio de cada vendedor)
-- ---------------------------------------------------------------------
CREATE TABLE `produto` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `vendedor_id`   INT UNSIGNED NOT NULL,
  `categoria_id`  INT UNSIGNED DEFAULT NULL,
  `nome`          VARCHAR(120)   NOT NULL,
  `descricao`     VARCHAR(400)   DEFAULT NULL,
  `preco`         DECIMAL(10,2)  NOT NULL DEFAULT 0.00,
  `imagem`        VARCHAR(255)   DEFAULT NULL,
  `disponivel`    TINYINT(1)     NOT NULL DEFAULT 1,
  `criado_em`     DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_produto_vendedor` (`vendedor_id`),
  KEY `idx_produto_categoria` (`categoria_id`),
  KEY `idx_produto_disponivel` (`disponivel`),
  CONSTRAINT `fk_produto_vendedor` FOREIGN KEY (`vendedor_id`)
    REFERENCES `vendedor` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_produto_categoria` FOREIGN KEY (`categoria_id`)
    REFERENCES `categoria` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- PEDIDO  (o agendamento: data + horario de retirada)
-- ---------------------------------------------------------------------
CREATE TABLE `pedido` (
  `id`               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo`           VARCHAR(12)  NOT NULL,        -- codigo curto mostrado ao cliente
  `cliente_id`       INT UNSIGNED NOT NULL,
  `vendedor_id`      INT UNSIGNED NOT NULL,
  `data_retirada`    DATE         NOT NULL,
  `horario_retirada` TIME         NOT NULL,
  `total`            DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `status`           ENUM('pendente','aceito','em_preparo','pronto','retirado','cancelado','recusado')
                     NOT NULL DEFAULT 'pendente',
  `forma_pagamento`  VARCHAR(60)  NOT NULL DEFAULT 'Presencial na retirada',
  -- Como vai ser pago e se ja foi pago (define a cor na lista do vendedor)
  `tipo_pagamento`   ENUM('retirada','pix') NOT NULL DEFAULT 'retirada',
  `pagamento_status` ENUM('pendente','comprovante_enviado','pago') NOT NULL DEFAULT 'pendente',
  `pago_em`          DATETIME     DEFAULT NULL,
  `observacao`       VARCHAR(300) DEFAULT NULL,
  `criado_em`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_pedido_codigo` (`codigo`),
  KEY `idx_pedido_cliente` (`cliente_id`),
  KEY `idx_pedido_vendedor` (`vendedor_id`),
  KEY `idx_pedido_status` (`status`),
  KEY `idx_pedido_agenda` (`data_retirada`,`horario_retirada`),
  KEY `idx_pedido_pagamento` (`tipo_pagamento`,`pagamento_status`),
  CONSTRAINT `fk_pedido_cliente` FOREIGN KEY (`cliente_id`)
    REFERENCES `usuario` (`id`),
  CONSTRAINT `fk_pedido_vendedor` FOREIGN KEY (`vendedor_id`)
    REFERENCES `vendedor` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- ITEM_PEDIDO  (guarda nome e preco no momento da compra - historico)
-- ---------------------------------------------------------------------
CREATE TABLE `item_pedido` (
  `id`             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `pedido_id`      INT UNSIGNED NOT NULL,
  `produto_id`     INT UNSIGNED DEFAULT NULL,
  `nome_produto`   VARCHAR(120)  NOT NULL,
  `preco_unitario` DECIMAL(10,2) NOT NULL,
  `quantidade`     INT UNSIGNED  NOT NULL DEFAULT 1,
  `subtotal`       DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_item_pedido` (`pedido_id`),
  KEY `idx_item_produto` (`produto_id`),
  CONSTRAINT `fk_item_pedido` FOREIGN KEY (`pedido_id`)
    REFERENCES `pedido` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_item_produto` FOREIGN KEY (`produto_id`)
    REFERENCES `produto` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- AVALIACAO  (1 avaliacao por pedido concluido)
-- ---------------------------------------------------------------------
CREATE TABLE `avaliacao` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `pedido_id`   INT UNSIGNED NOT NULL,
  `cliente_id`  INT UNSIGNED NOT NULL,
  `vendedor_id` INT UNSIGNED NOT NULL,
  `nota`        TINYINT UNSIGNED NOT NULL,
  `comentario`  VARCHAR(400) DEFAULT NULL,
  `criado_em`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_avaliacao_pedido` (`pedido_id`),
  KEY `idx_avaliacao_vendedor` (`vendedor_id`),
  KEY `idx_avaliacao_cliente` (`cliente_id`),
  CONSTRAINT `fk_avaliacao_pedido` FOREIGN KEY (`pedido_id`)
    REFERENCES `pedido` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_avaliacao_cliente` FOREIGN KEY (`cliente_id`)
    REFERENCES `usuario` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_avaliacao_vendedor` FOREIGN KEY (`vendedor_id`)
    REFERENCES `vendedor` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ck_avaliacao_nota` CHECK (`nota` BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- VIEW: vendedor com media de avaliacoes (facilita as consultas da API)
-- ---------------------------------------------------------------------
-- ---------------------------------------------------------------------
-- MENSAGEM  (chat de cada pedido - e por aqui que vai o comprovante do Pix)
-- ---------------------------------------------------------------------
CREATE TABLE `mensagem` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `pedido_id`    INT UNSIGNED NOT NULL,
  `remetente_id` INT UNSIGNED NOT NULL,
  `texto`        VARCHAR(600) DEFAULT NULL,
  `imagem`       VARCHAR(255) DEFAULT NULL,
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

CREATE OR REPLACE VIEW `vw_vendedor` AS
SELECT
  v.id, v.usuario_id, v.nome_ponto, v.descricao, v.latitude, v.longitude,