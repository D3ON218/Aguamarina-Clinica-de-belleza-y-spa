-- Esquema MySQL 8 de Agua Marina Spa (documento de diseño, sección 10: Diseño de Datos).
-- Ejecutar:  mysql -u root -p < src/db/schema.sql
-- Reglas de integridad: claves foráneas RESTRICT (no se borra lo que tiene historial),
-- baja lógica con `activo`, importes DECIMAL (nunca FLOAT), UTF-8 completo (utf8mb4).

CREATE DATABASE IF NOT EXISTS aguamarina CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE aguamarina;

CREATE TABLE usuario (
  id               VARCHAR(40)  PRIMARY KEY,
  nombre           VARCHAR(60)  NOT NULL,
  apellido         VARCHAR(60)  NOT NULL,
  correo           VARCHAR(120) NOT NULL UNIQUE,
  telefono         VARCHAR(15)  NULL,
  password_hash    VARCHAR(100) NOT NULL,              -- bcrypt, coste 12
  rol              ENUM('cliente','admin') NOT NULL DEFAULT 'cliente',
  activo           BOOLEAN      NOT NULL DEFAULT TRUE,
  historial_medico TEXT         NULL,                  -- JSON cifrado AES-256-GCM (RNF-03)
  creado_en        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE servicio (
  id           VARCHAR(40)   PRIMARY KEY,
  nombre       VARCHAR(100)  NOT NULL,
  descripcion  TEXT          NOT NULL,
  categoria    VARCHAR(60)   NOT NULL,
  precio       DECIMAL(10,2) NOT NULL CHECK (precio >= 0),
  duracion_min INT           NOT NULL CHECK (duracion_min > 0),
  activo       BOOLEAN       NOT NULL DEFAULT TRUE,
  imagen       VARCHAR(40)   NULL
) ENGINE=InnoDB;

CREATE TABLE producto (
  id            VARCHAR(40)   PRIMARY KEY,
  nombre        VARCHAR(100)  NOT NULL,
  descripcion   TEXT          NOT NULL,
  categoria     VARCHAR(60)   NOT NULL,
  precio        DECIMAL(10,2) NOT NULL CHECK (precio >= 0),
  stock         INT           NOT NULL DEFAULT 0 CHECK (stock >= 0),     -- RNB-07: nunca negativo
  stock_minimo  INT           NOT NULL DEFAULT 0 CHECK (stock_minimo >= 0),
  codigo_barras VARCHAR(50)   NULL UNIQUE,
  activo        BOOLEAN       NOT NULL DEFAULT TRUE,
  imagen        VARCHAR(40)   NULL
) ENGINE=InnoDB;

CREATE TABLE cita (
  id                  VARCHAR(40) PRIMARY KEY,
  id_usuario          VARCHAR(40) NOT NULL,
  inicio              DATETIME    NOT NULL,
  fin                 DATETIME    NOT NULL,
  estado              ENUM('Confirmada','Finalizada','NoShow','Cancelada') NOT NULL DEFAULT 'Confirmada',
  motivo_cancelacion  VARCHAR(255) NULL,
  cancelada_en        DATETIME    NULL,
  creada_en           TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cita_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id) ON DELETE RESTRICT,
  INDEX idx_cita_rango (inicio, fin, estado)           -- consulta de traslapes (RNB-02)
) ENGINE=InnoDB;

-- Se guardan nombre/duración/costo "del momento" (el catálogo puede cambiar después).
CREATE TABLE cita_servicio (
  id_cita     VARCHAR(40)   NOT NULL,
  id_servicio VARCHAR(40)   NOT NULL,
  nombre      VARCHAR(100)  NOT NULL,
  duracion_min INT          NOT NULL,
  costo       DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (id_cita, id_servicio),
  CONSTRAINT fk_cs_cita FOREIGN KEY (id_cita) REFERENCES cita(id) ON DELETE CASCADE,
  CONSTRAINT fk_cs_srv  FOREIGN KEY (id_servicio) REFERENCES servicio(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE venta (
  id             VARCHAR(40)   PRIMARY KEY,
  fecha          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id_usuario     VARCHAR(40)   NULL,
  nombre_cliente VARCHAR(80)   NULL,
  metodo_pago    ENUM('Efectivo','Terminal bancaria','Transferencia') NOT NULL,
  total          DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_venta_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id) ON DELETE SET NULL,
  INDEX idx_venta_fecha (fecha)
) ENGINE=InnoDB;

CREATE TABLE venta_linea (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_venta        VARCHAR(40)   NOT NULL,
  tipo            ENUM('producto','servicio') NOT NULL,
  id_item         VARCHAR(40)   NOT NULL,
  nombre          VARCHAR(100)  NOT NULL,
  cantidad        INT           NOT NULL CHECK (cantidad > 0),
  precio_unitario DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_vl_venta FOREIGN KEY (id_venta) REFERENCES venta(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE movimiento_inventario (
  id          VARCHAR(40) PRIMARY KEY,
  id_producto VARCHAR(40) NOT NULL,
  tipo        ENUM('entrada','salida','ajuste') NOT NULL,
  cantidad    INT         NOT NULL,
  motivo      VARCHAR(120) NOT NULL,
  fecha       TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_mov_prod FOREIGN KEY (id_producto) REFERENCES producto(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE contacto (
  id      VARCHAR(40)  PRIMARY KEY,
  nombre  VARCHAR(80)  NOT NULL,
  correo  VARCHAR(120) NOT NULL,
  mensaje VARCHAR(1000) NOT NULL,
  fecha   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ip_hash CHAR(64)     NULL                          -- hash de la IP, no la IP (privacidad)
) ENGINE=InnoDB;

CREATE TABLE configuracion (
  clave VARCHAR(40) PRIMARY KEY,
  valor VARCHAR(100) NOT NULL
) ENGINE=InnoDB;
INSERT IGNORE INTO configuracion VALUES ('horaApertura','10'),('horaCierre','19'),('pasoMin','30'),('margenCancelacionHoras','24'),('diasVentana','60');

-- Usuario de la aplicación con privilegios MÍNIMOS (no uses root en producción):
--   CREATE USER 'aguamarina_app'@'%' IDENTIFIED BY '<contraseña-larga>';
--   GRANT SELECT, INSERT, UPDATE, DELETE ON aguamarina.* TO 'aguamarina_app'@'%';
