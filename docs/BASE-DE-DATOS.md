# Base de datos: esquema híbrido y correcciones al documento

`server/src/db/schema.sql` implementa la **sección 10 del Documento de Diseño** (MySQL/MariaDB híbrido: tablas + JSON
embebido validado con `JSON_SCHEMA_VALID`). Lo que el documento no resuelve está marcado `CORRECCIÓN` en el SQL.
**Pendiente: acordarlas y actualizar el documento.**

| # | Corrección | Por qué |
|---|---|---|
| 1 | `"type":"integer"` → `"type":"number","multipleOf":1` en los JSON Schema | MariaDB rechaza `integer`; MySQL 8 acepta ambos |
| 2 | `Venta.idUsuario/idCita`: `ON UPDATE RESTRICT` (el documento dice `CASCADE`) | MySQL y MariaDB prohíben un `CHECK` sobre columnas con esa acción; los ids no cambian |
| 3 | `Venta.servicios` (JSON, nuevo) | el POS vende servicios sin cita; el documento solo cobra servicios vía `idCita` |
| 4 | `MovimientoInventario.tipo` + `'Salida'` | ALG-11 permite salidas manuales (merma/uso interno); el documento solo tiene Entrada/Venta/Ajuste |
| 5 | `Cita.canceladaEn`, `Cita.creadaEn` | evidencia de RNB-08 y auditoría |
| 6 | `Servicio.imagenes` (JSON, máx. 6) y `Producto.imagen` (una foto, MEDIUMTEXT) | el catálogo muestra fotos; la administradora las agrega y edita cuando quiera (data URI jpeg/png/webp o clave de imagen del sitio) |
| 7 | Tabla `Configuracion` | el documento (10.6) dice que no hay, pero el ERS pide que la administradora fije el margen de cancelación y el horario |
| 8 | Tabla `Contacto` | formulario de la página pública |
| 9 | Historial médico: cada texto cifrado por separado, `fechaLlenado` en claro | así `JSON_SCHEMA_VALID` puede validar la estructura (antes se cifraba el bloque entero) |
| 10 | Venta de mostrador sin datos → `nombreCliente = 'Cliente de mostrador'` | el `CHECK` del documento exige cliente identificable |
| 11 | `Cita.idUsuario` admite NULL + `nombreCliente`/`telefonoCliente` (`CHECK chk_cita_cliente`) | la administradora agenda para clientas sin cuenta; el documento exige siempre un usuario |
| 12 | `Cita.idUsuario`: `ON UPDATE RESTRICT` | mismo motivo que la #2: hay `CHECK` sobre esa columna |
| 13 | Tabla `Promocion` (título, precio, precio anterior, servicio relacionado, vigencia, activa) | la app de la administradora gestiona promociones; el documento no las modela |
| 14 | `Producto.operativo` | insumos de uso interno (guantes, papel, jabón): se inventarían pero no se venden; precio 0 y mínimo 1 |
| 15 | `Promocion.imagenes` (JSON, máx. 4) | las promociones llevan imágenes del sitio o fotos subidas desde la app |
| 15b | `Promocion.idProductos` (JSON, máx. 6 ids) | una promoción puede ligar productos además del servicio |
| 16 | `Configuracion.stockMinimoVenta` | mínimo general de los productos de venta, editable desde Ajustes |
| 17 | Tabla `Bitacora` + triggers, vistas `v_*`, `UNIQUE` en `Servicio.nombre`/`Producto.nombre` y los `CHECK` nuevos (ver abajo) | endurecimiento de la base: que se defienda aunque alguien escriba sin pasar por la API |
| 18 | `MovimientoInventario.idVenta`: `ON UPDATE RESTRICT` | hay `CHECK` (`chk_mov_coherente`) sobre esa columna |
| 19 | `ENUM` → `VARCHAR` + `CHECK … IN (…)` en `Usuario.rol`, `Cita.estado`, `Venta.metodoPago`, `MovimientoInventario.tipo` | `ENUM` es exclusivo de MySQL/MariaDB; `CHECK` es SQL estándar y facilita cambiar de gestor (requiere MySQL ≥ 8.0.16 o MariaDB ≥ 10.2.1) |
| 20 | `Usuario.fotoPerfil` (MEDIUMTEXT, data URI jpeg/png/webp ≤ 200 000 caracteres, `chk_usuario_foto`) | foto de perfil; la app la reduce antes de subirla. Se guarda en la propia fila, igual que los documentos embebidos |
| 21 | Tabla `Resena` (idCita UNIQUE, calificacion 1–5, comentario, destacada, **mostrarFoto**) + 4 triggers + vistas `v_resenas_destacadas` y `v_resenas_resumen` | la clienta reseña una cita finalizada; la administradora elige cuáles se muestran en "Opiniones de clientes". Va en tabla (no embebida): se consulta sola y la base debe garantizar la cita. **Sin `idUsuario`**: la clienta sale de `Cita.idUsuario` (3NF; copiarlo permitiría contradicciones). `mostrarFoto` es el consentimiento de la clienta para que su foto salga junto a su reseña (por defecto 0; ella puede retirarlo). La vista pública solo entrega la foto si vale 1; la app avisa antes de enviar que la reseña puede aparecer en la página principal |

## Endurecimiento: checks, uniques, triggers y vistas
La API valida primero; la base es la **red de seguridad** (Workbench, un script, otra aplicación).

**CHECK nuevos:** nombres/títulos no vacíos; correo con forma `x@y.z` (Usuario y Contacto); teléfono solo dígitos (7–15);
banderas `activo/operativo/activa` ∈ {0,1}; código de barras alfanumérico; `Cita.canceladaEn` solo si está cancelada;
`MovimientoInventario` coherente por tipo (Venta ⇒ cantidad < 0 y con `idVenta`; Entrada ≥ 0; Salida ≤ 0; solo la Venta enlaza venta);
`Promocion.imagenes` máx. 4 textos; `Configuracion.valor` entero no negativo.
**UNIQUE nuevos:** `Servicio.nombre`, `Producto.nombre` (más los que ya había: correo, código de barras, `Venta.idCita`).
La API traduce un duplicado a **409** (antes habría sido 500). **Índices nuevos:** rol/activo, alerta de stock, vigencia de promociones, movimientos por venta, contactos por fecha.

| Trigger | Qué impide / hace |
|---|---|
| `trg_cita_traslape_ins`, `trg_cita_validar_upd` | dos citas **Confirmadas** traslapadas (RNB-02, red de seguridad del candado de la API); modificar o reprogramar una cita ya cerrada; pone `canceladaEn` si falta (RNB-08) |
| `trg_cita_no_borrar` | borrar citas (RNB-06: se cancelan) |
| `trg_venta_no_editar/_no_borrar`, `trg_mov_no_editar/_no_borrar` | editar o borrar ventas y movimientos de inventario (libro contable: solo se agrega; un error se corrige con otro movimiento) |
| `trg_mov_venta_no_operativo` | vender un insumo de uso interno; `stockResultante` distinto del stock real del producto |
| `trg_usuario_ultima_admin_upd`, `trg_usuario_no_borrar` | quedarse sin administradora activa; borrar usuarios (se dan de baja) |
| `trg_resena_validar` | reseñar una cita que no esté Finalizada o que no tenga clienta con cuenta |
| `trg_resena_no_editar/_no_borrar` | editar el texto o la calificación de una reseña, o borrarla (solo cambian `destacada`, que queda en la bitácora, y `mostrarFoto`) |
| `trg_*_bitacora` | escriben en `Bitacora`: cambios de estado de cita, de cuenta (activo/rol/correo/contraseña **sin guardar el valor**), de precio/alta/baja/mínimo en catálogo y de parámetros |
| `trg_bitacora_no_editar/_no_borrar` | la bitácora es solo de lectura |

**Vistas** (solo lectura, para reportes y para revisar en Workbench): `v_citas_hoy`, `v_ventas_por_dia` (con desglose por método de pago),
`v_productos_en_alerta`, `v_citas_por_estado_mes`, `v_resenas_destacadas` (nombre abreviado, sin correo; foto solo con consentimiento) y `v_resenas_resumen`.
Los triggers usan `DELIMITER $$`: en Workbench ejecuta el archivo completo; desde consola usa `npm run db:crear` (entiende `DELIMITER`).

## Dos bases: demostración y entrega
Mismo `schema.sql` en ambas; solo cambia `DB_NAME` (y, mejor, usuario y contraseña propios de cada una).
```bash
cd server
DB_NAME=aguamarina_demo npm run db:crear && DB_NAME=aguamarina_demo npm run db:demo   # demo: datos ficticios
DB_NAME=aguamarina       npm run db:crear                                              # entrega: vacía; sin cuentas: Sofía se registra en la web y se ejecuta AguaMarinaDB/deploy/08_promover_administradora.sql
```
`db:crear` se niega a tocar una base que ya tiene tablas y `db:demo` se niega si el nombre no contiene `demo`.

## Huecos del documento que siguen abiertos
* Traslapes de citas: no hay restricción de rango; lo serializa la API con un candado (`GET_LOCK`) + `SELECT … FOR UPDATE` y
  `trg_cita_traslape_*` lo vigila como segunda barrera (lectura sin bloqueo: no sustituye al candado). Supone **una sola cabina**.
* Que `Venta.total` coincida con la suma de sus líneas y que `fin − inicio` sea la suma de las duraciones: lo calcula el servidor;
  validarlo en la base exige `JSON_TABLE` (se evaluó y se dejó fuera por ahora).
* No hay dónde registrar que la alerta de stock mínimo ya se envió (RNB-04), ni quién cerró una cita (ALG-09).
* Contraseña de la cuenta creada en mostrador (10.6): sin definir. `tokenDispositivo` existe pero la web no envía push.
* Reportes sobre JSON requieren `JSON_TABLE` (hoy se calcula en Node; vale mientras el volumen sea el de una clínica).

## Pruebas contra la base real
```bash
# DESTRUCTIVA: recrea la base indicada y exige que su nombre termine en _test
cd server && DB_HOST=127.0.0.1 DB_USER=root DB_PASSWORD=… DB_NAME=aguamarina_test npm run test:mysql
```
Cubre registro con historial cifrado, reservas simultáneas, cancelación, ventas, stock, movimientos, reportes, los
`CHECK`/llaves/`UNIQUE` de la propia base, cada trigger, la bitácora y las vistas (17 pruebas, verificadas en MariaDB; MySQL 8 sin probar). `npm test` sigue probando la API en memoria.

## Documentos relacionados
* `docs/postman/` colección de la API (38 peticiones) · `docs/MANUAL-USUARIO.md` manual de la administradora · `docs/DESPLIEGUE.md` guía de despliegue (preparada, sin ejecutar).

### Cambios de diciembre 2026 (migraciones en `AguaMarinaDB/migraciones/`)
| Cambio | Detalle |
|---|---|
| `Usuario.googleSub` (UNIQUE), `correoVerificado`, `verificacionHash/Expira` | inicio con Google y verificación de correo |
| `Usuario.recuperacionHash/Expira` | recuperar contraseña (solo se guarda el hash sha256 del token) |
| `Servicio.eliminado`, `Producto.eliminado` | "eliminar" oculta el registro; citas y ventas conservan su historial |
| Tabla `Notificacion` (`idUsuario` NULL = administradora; tipo contacto/cita/cancelacion/resena) | campanita de avisos; FK `fk_notificacion_usuario`; el rol `app` tiene SELECT, INSERT, UPDATE |
| Tabla `Apartado` (click & collect) | `estado` Pendiente/Entregado/Cancelado/Vencido; CHECK: solo lo *Entregado* tiene `idVenta` (FK única a `Venta`), `venceEn > creadoEn`, `productos` con esquema JSON; triggers: lo resuelto no se edita y nada se borra. Apartar **no** descuenta inventario; al entregar se registra la venta y se descuenta, todo en una transacción. El rol `app` solo tiene SELECT, INSERT, UPDATE |
