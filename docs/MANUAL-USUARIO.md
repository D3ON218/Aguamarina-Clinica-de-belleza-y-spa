# Manual de usuario · Agua Marina Spa (administradora)

**Agua Marina · Clínica de Belleza & Spa** · BridgeCode Solutions · Versión 1.0 · 27 de noviembre de 2026

> Estado del manual: redactado a partir de las pantallas de la app. Las capturas de pantalla se agregarán cuando termine la prueba en dispositivo. El **escaneo del código de barras** ya está programado en la app pero **falta probarlo en un teléfono**; las **alertas push** de stock mínimo todavía no están disponibles (la alerta se ve dentro de la app).

## 1. Para qué sirve

La app es de uso exclusivo de la administradora. Desde un solo lugar puedes:

- Ver y cerrar las citas del día, y consultar el expediente médico de cada clienta.
- Agendar citas para tus clientas.
- Cobrar ventas de productos y servicios.
- Controlar el inventario y ver las alertas de stock mínimo.
- Mantener al día el catálogo de servicios y productos, y tus promociones.
- Consultar reportes de ingresos, citas, cancelaciones y lo más vendido.

## 2. Antes de empezar

- Necesitas un teléfono Android con internet (Wi-Fi o datos).
- Tu correo y tu contraseña de administradora. **No los compartas**: con ellos se accede a los expedientes médicos de tus clientas.
- La app tiene seis secciones en la barra inferior: **Agenda**, **Venta**, **Inventario**, **Catálogo**, **Promos** y **Reportes**.

## 3. Iniciar y cerrar sesión

1. Abre la app. Verás la pantalla **Inicia sesión**.
2. Escribe tu **Correo electrónico** y tu **Contraseña**. Con **Ver** puedes mostrar la contraseña y con **Ocultar** volver a esconderla.
3. Toca **Ingresar →**.
4. Marca **Mantener sesión iniciada** si no quieres escribir tus datos cada vez (hasta 30 días). Déjala sin marcar si compartes el teléfono.
5. Para salir, toca el engrane de arriba a la derecha y luego **Cerrar sesión**.

Si el correo o la contraseña no coinciden, la app muestra un aviso sin decir cuál de los dos falló; es una medida de seguridad.

## 4. Agenda del día

Sección **Agenda**, pantalla **Agenda del día**.

- Cambia de día con **← Anterior**, **Hoy** y **Siguiente →**. Si no hay citas, verás **Sin citas**.
- Cada cita muestra la hora, la clienta y los servicios.
- Cuando atiendes la cita, ciérrala con uno de estos botones:
  - **Finalizar**: la clienta fue atendida.
  - **No se presentó**: solo disponible cuando ya pasó la hora de inicio.
  - **Cancelar cita**: la app te pide confirmar con **Sí, confirmar**.
- **Ver expediente médico** abre las alergias, lesiones o dolores, padecimientos crónicos y observaciones de la clienta. **Ocultar expediente** lo cierra. Solo tú puedes verlo. Si aparece *"Este cliente aún no llena su cuestionario"*, esa clienta debe llenarlo antes de agendar.
- **+ Agendar cita** abre el agendado (sección 5).

### Parámetros de agenda
Toca el engrane de la esquina superior derecha → **Parámetros de agenda**. Ahí puedes cambiar:

- **Anticipación mínima para cancelar (horas)**: una clienta no puede cancelar con menos de ese tiempo (hoy 24 horas).
- **Hora de apertura (0–23)** y **Hora de cierre (1–24)**: definen los horarios que se ofrecen.

Toca **Guardar parámetros**. La apertura debe ser menor que el cierre.

El mismo menú tiene **Stock mínimo** (cuándo avisar que se acaba un producto de venta), **Mi cuenta** y, hasta abajo, **Cerrar sesión**.

## 5. Agendar una cita

Con **+ Agendar cita** sigues cinco pasos:

1. **Clienta**: escribe el **Correo de su cuenta (opcional)** y la app la busca, o escribe **solo el nombre** y, si quieres, su **Teléfono (opcional)** cuando no tiene cuenta.
2. **Servicio(s)**: elige uno o varios; la duración total se suma.
3. **Fecha**.
4. **Hora**: solo aparecen horarios libres. Si no hay, verás *"No hay horarios libres para esa fecha"*; prueba otro día.
5. **Confirmar**: revisa el resumen y toca **Confirmar cita**. *El pago se realiza en el establecimiento.*

La clínica tiene **una sola cabina**: no se pueden encimar dos citas. Si el horario se ocupó mientras elegías, la app te muestra los siguientes horarios libres.

Si escribes el correo de una clienta con cuenta, ella debe haber llenado su cuestionario de salud.

## 6. Venta (punto de venta)

Sección **Venta**, pantalla **Nueva venta**.

1. En **Buscar producto o servicio (nombre o código de barras)** escribe, por ejemplo, *Crema*; toca **Agregar**. Con **+** y **−** cambias la cantidad. Lo que agregues aparece en **Venta actual**.
2. Opcional: en **Cliente (opcional)** escribe el correo de su cuenta, **o solo el nombre**.
3. Elige el **Método de pago**: Efectivo, Terminal bancaria o Transferencia. La app solo **registra** la venta; el cobro lo haces tú fuera de la app y no se generan tickets.
4. Toca **Registrar venta**. Se genera el **ticket**: elige **Enviar por WhatsApp**, **Enviar por correo** o **No enviar ticket**. Con **Escanear código de barras** agregas productos con la cámara.
5. Si un cliente no quiso ticket, abre **Tickets de los últimos 30 días**, busca la venta y toca **Ticket** para enviarlo después.

Reglas que la app aplica por ti:

- El total lo calcula el servidor con los precios del catálogo.
- La venta **descuenta automáticamente** las existencias.
- **No se puede vender un producto sin existencias** (o más piezas de las que hay). Si falla un solo artículo, **no se registra nada** de la venta.
- Si un producto llega a su stock mínimo, la app te lo marca.

## 7. Inventario

Sección **Inventario**.

- La lista muestra cada producto con su existencia y su stock mínimo. Los productos en alerta se ven marcados.
- Para registrar un movimiento, elige el **Producto** (o toca **Escanear código de barras** y apunta al código: se selecciona el producto que lo tenga registrado), el **Tipo** y la cantidad con el contador (**−** / **+**, o escribe el número):
  - **entrada**: llegó mercancía.
  - **salida**: merma o uso interno.
  - **ajuste (conteo)**: escribes la **Existencia real contada** y el sistema deja ese número.
- Escribe el **Motivo** (por ejemplo, *Compra a proveedor, merma…*) y toca **Guardar movimiento**.
- **Últimos movimientos** guarda el historial. Ningún movimiento puede dejar la existencia en negativo.

## 8. Catálogo

Sección **Catálogo**, pantalla **Gestión de catálogo**.

- Los productos **operativos** (guantes, papel de baño, jabón…) se inventarían pero no se venden: al crearlos toca **Marcar como no se vende (operativo)**; no llevan precio y avisan cuando queda 1. El stock mínimo del resto se cambia en el menú de ajustes.
- Para dar de alta un servicio o un producto llena **Nombre**, **Descripción**, **Categoría** (texto libre; si es nueva se crea al guardar) y **Precio (MXN)**.
  - Servicio: **Duración (minutos)**.
  - Producto: **Código de barras (opcional)** (escríbelo o toca **Escanear código de barras**; la primera vez la app pide permiso para usar la cámara), **Existencia inicial** y **Stock mínimo** (contadores con **−** / **+**).
- Toca **Guardar**. Para cambiar uno existente, usa **Editar** y luego **Guardar** (o **Cancelar** para salir sin cambios).
- Nada se borra: un servicio o producto se **deshabilita** y deja de ofrecerse, pero se conserva su historial de citas y ventas.
- Al editar un producto no cambia su existencia; para eso usa un movimiento de inventario.

## 9. Promociones

Sección **Promos**.

- **+ Nueva promoción**: elige hasta 4 imágenes (las de la página web o fotos de tu galería, con ✕ para quitarlas) y escribe el **Título**, la **Descripción**, el **Precio de la promoción (MXN)** y, opcionalmente, el **Precio anterior (opcional)**, el **Servicio relacionado (opcional)** y **Vigente hasta (opcional, AAAA-MM-DD)**.
- El precio anterior debe ser mayor o igual al de la promoción.
- Con **Editar** cambias una promoción; también puedes activarla o desactivarla, o **Borrarla** (pide confirmar). Las promociones vencidas se marcan como tales.

## 10. Reportes

Sección **Reportes**.

- Elige el periodo con los atajos (**Este mes**, **Últimos 30 días**, **Año pasado**, entre otros) o escribe **Desde** y **Hasta** (AAAA-MM-DD).
- Elige qué ver con **Todo, Ingresos, Citas, Productos** o **Cancelaciones**. Con el botón de flecha ↑ regresas al inicio.
- Elige la comparación: **vs periodo anterior**, **vs mismo periodo del año pasado** o **Sin comparar**.
- Verás tarjetas de **Ingresos**, **Citas**, **Cancelaciones**, **Clientes atendidos** y **Ticket promedio**, con su variación contra el periodo de comparación, y gráficas como **Tendencia de los últimos 12 meses**, **Servicios vs productos**, **Citas por día de la semana**, **Motivos de cancelación**, **Productos más vendidos** y **Servicios que más ingresan**.

## 11. Reglas importantes

| Regla | Qué significa para ti |
|---|---|
| Una cita a la vez | No se pueden agendar dos citas en el mismo horario. |
| Cuestionario obligatorio | Una clienta con cuenta debe llenar su cuestionario de salud antes de agendar. |
| Expediente privado | Solo la administradora puede ver el expediente médico. |
| Citas canceladas se conservan | Cancelar no borra la cita: queda con estado *Cancelada* y cuenta en los reportes. |
| Margen de cancelación | Una clienta no puede cancelar con menos horas de anticipación que las que definiste. |
| Sin ventas sin existencias | No se vende lo que no hay en inventario. |

## 12. Problemas frecuentes

- **"Conexión lenta" o el aviso de error con Reintentar**: revisa tu internet y toca **Reintentar**. Nada se guarda a medias.
- **No puedo cancelar una cita**: pasó el margen de anticipación; si es necesario, hazlo como administradora desde **Agenda**.
- **Un horario no aparece**: está ocupado o fuera del horario de apertura y cierre configurado.
- **Olvidé mi contraseña**: en la página de inicio de sesión toca **¿Olvidaste tu contraseña?**, escribe tu correo y te llegará un enlace (vale 1 hora y sirve una sola vez). Si no llega, revisa spam y espera 1 minuto antes de pedirlo otra vez.

## 13. Clientas en el sitio web
- **Registro e inicio de sesión**: con correo y contraseña, o con **Continuar con Google**. Con correo recibirás un enlace para **verificar** tu cuenta (24 h); mientras no lo hagas, un aviso te lo recordará.
- **Campanita**: avisa de tus citas (agendada, cancelada, finalizada) y de que puedes dejar una reseña. La administradora recibe avisos de citas nuevas, cancelaciones, reseñas y mensajes de contacto.
- **Reseñas**: tras una cita finalizada puedes calificarla (1 a 5 estrellas); la administradora decide cuáles se muestran en la página principal.
- **Apartar productos (click & collect)**: en el catálogo, toca **Apartar** en un producto y elige la cantidad. No se paga en línea: te lo guardamos 3 días, lo recoges en la clínica y pagas ahí. Lo ves en **Mis apartados**, donde también puedes cancelarlo (máximo 3 apartados pendientes a la vez). La administradora los ve en **Apartados** (web y app móvil) y, cuando recoges y pagas, confirma el pago: ahí se registra la venta y se descuenta el inventario.
- **Perfil**: foto, datos y **Eliminar mi cuenta** (pide tu contraseña, o confirmar con Google si entraste así). Es una baja: tu cuenta deja de poder entrar y el historial de citas se conserva en el sistema.
- **Administradora en la web**: además de lo anterior, gestiona reseñas, elimina servicios/productos del catálogo (se ocultan, el historial se conserva) y los fines de semana quedan fuera de la agenda.

## 14. Próximamente

- Alertas push de stock mínimo.

*Soporte: BridgeCode Solutions · Jesús Oswaldo Becerra Avalos y Jessica Arlet Verduzco Becerra.*
