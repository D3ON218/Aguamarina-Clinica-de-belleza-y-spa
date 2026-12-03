# Guía final: qué hacer, dónde y cómo

Cuatro bloques: **A)** subir a GitHub, **B)** datos de producción (de dónde sale cada valor), **C)** migrar funciones a la app móvil, **D)** probar que web y móvil comparten datos.
Rutas relativas a `~/Documents/Projects/AguaMarinaSoftware/`. Ningún valor secreto va a git.

---

## 0. Respuesta corta: ¿lo de la web se ve en la móvil y al revés?

**Sí, en ambos sentidos, siempre que las dos apps apunten a la MISMA API (y por tanto a la misma base).** No hay copia de datos: web y móvil son dos pantallas del mismo servidor.

| Acción | Dónde se ve |
|---|---|
| Clienta agenda en la web | Aparece en **Agenda** de la app móvil de la administradora (refrescando; no hay push) |
| Administradora agenda/cierra/cancela en la móvil | La clienta lo ve en **Mis citas** de la web; la agenda web de la administradora también |
| Venta, inventario, catálogo, promociones desde la móvil | Se reflejan en la web (el catálogo público muestra el servicio/promoción nuevo) |
| Reseña de una clienta (solo en la web) | La administradora la ve y destaca en **Reseñas** de la app móvil; avisa en la campanita |
| Clienta **aparta** un producto en la web (click & collect) | Aparece en la pestaña **Apartados** de la app móvil y en la campanita; al recoger y pagar, la administradora toca **Recogió y pagó** → se registra la venta y se descuenta el inventario |

Condiciones: la móvil debe ser administradora (la app móvil es solo de administradora), y `AguaMarinaSpaMovil/config.json` → `apiUrl` debe ser la misma API que usa la web (en desarrollo, la IP de tu computadora, p. ej. `http://192.168.x.x:4000`, no `localhost`; en producción `https://tu-dominio/api`).

---

## A) Subir a GitHub (nada está commiteado todavía)

Repos: `AguaMarinaSpaWeb` (remoto ya configurado: `D3ON218/Aguamarina-Clinica-de-belleza-y-spa`), `AguaMarinaSpaMovil` (git local, sin remoto), `AguaMarinaDB` (**no es repo git**).

### A.1 Revisar que no se suban secretos
```bash
cd AguaMarinaSpaWeb
git status --short                      # debe NO mostrar: server/config.local.json, .env.local, server.zip
git check-ignore -v server/config.local.json .env.local server.zip
git diff --cached --name-only | grep -Ei "secret|config.local|\.env" || echo OK
```
`server/config.local.json` (contraseña de MariaDB, JWT_SECRET, DATA_KEY) y `.env.local` están ignorados; `server.zip` se añadió a `.gitignore`. **Si alguna vez subiste esos valores a un commit, cámbialos** (JWT_SECRET, DATA_KEY, contraseña de la base).
Los scripts de `AguaMarinaDB/demo/` traen contraseñas de demostración (`Demo12345`): están bien para demo, **nunca** uses esas en producción.

### A.2 Commit del web
```bash
cd AguaMarinaSpaWeb
npx tsc --noEmit && npx expo lint && (cd server && npm test)   # todo verde antes de commitear
git add -A && git status --short                                  # revisa la lista una vez más
git commit -m "Google, verificación y recuperación por correo, campanita, reseñas, CSP para Google y documentación"
git push origin <tu-rama>                                          # git branch --show-current para saber cuál
```

### A.3 Commit de la móvil
`config.json` solo trae `"apiUrl": "auto"` (en desarrollo usa la IP de la computadora que sirve Expo, puerto 4000): no contiene nada local ni secreto, así que se sube. Para producción cambia `apiUrl` a `https://tu-dominio/api`.
```bash
cd AguaMarinaSpaMovil
npx tsc --noEmit && npx expo lint
git add -A && git status --short
git commit -m "App móvil: campanita, reseñas, ajustes, apartados (click & collect) y sin modo demostración"
git remote add origin <URL del repo de GitHub>   # solo si aún no existe; crea el repo vacío en github.com/new
git push -u origin <rama>
```

### A.4 La base (AguaMarinaDB)
Opción simple: crea un repo `AguaMarinaDB` (`git init`, `git add -A`, commit, remoto, push). **Antes** revisa que `deploy/07_usuarios_bd.sql` conserve los `CAMBIAR_…` (no pongas contraseñas reales) y que `deploy/08_promover_administradora.sql` conserve `PON_AQUI_EL_CORREO_DE_SOFIA` (no subas el correo real).

---

## B) Producción: qué modificar y de dónde sale cada valor
Detalle paso a paso en [DESPLIEGUE.md](DESPLIEGUE.md). Resumen de valores:

| Valor | Archivo donde va | De dónde lo sacas |
|---|---|---|
| `JWT_SECRET`, `DATA_KEY` | `server/.env` (servidor) | Genéralos tú: `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"` (JWT) y `…randomBytes(32)…` (DATA_KEY). Guarda `DATA_KEY` en un gestor de contraseñas: sin ella no se descifra el historial médico |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | `server/.env` | **Vacíos.** Sofía se registra en la web y se ejecuta `AguaMarinaDB/deploy/08_promover_administradora.sql` con su correo |
| `DB_*` | `server/.env` | Usuario `app` que creas con `AguaMarinaDB/deploy/07_usuarios_bd.sql` (tú eliges la contraseña) |
| `GOOGLE_CLIENT_ID` y `EXPO_PUBLIC_GOOGLE_CLIENT_ID` | `server/.env` y variable al compilar la web | console.cloud.google.com → Google Auth Platform → Clientes → cliente "Aplicación web". Ahí mismo: agrega `https://tu-dominio` en *Orígenes autorizados* y pasa la pantalla de consentimiento a **En producción** |
| `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | `server/.env` | brevo.com → SMTP y API → Claves SMTP; verifica el remitente/dominio en *Remitentes y dominios* (SPF/DKIM en tu DNS) |
| `PUBLIC_URL`, `CORS_ORIGINS` | `server/.env` | Tu dominio con `https://` |
| `EXPO_PUBLIC_API_URL` | al correr `npm run build` | `https://tu-dominio/api` |
| `apiUrl` | `AguaMarinaSpaMovil/config.json` | La misma URL (`https://tu-dominio/api`) |
| Dominio y certificado | `deploy/nginx.conf`, `certbot` | Tu registrador de dominio (DNS A hacia la IP del VPS) |

Para tu base de **desarrollo** (`aguamarina_demo`), si no la recreas desde `AguaMarinaDB/demo/`, aplica en orden en tu MariaDB (cambiando el `USE`) las migraciones que falten: `2026-12_notificaciones.sql`, `2026-12_notificaciones_clientes.sql`, `2026-12_recuperar_password.sql`, `2026-12_notificaciones_borrar.sql`, `2026-12_apartados.sql`, `2026-12_promociones_productos.sql`, `2026-12_promociones_servicios.sql`; luego reinicia la API.

---

## C) Estado de la app móvil
La móvil (`AguaMarinaSpaMovil`, Expo/React Native nativa) ya cubre todo lo de la administradora: agenda, venta, **apartados (click & collect)**, inventario (con escáner), catálogo (con eliminar y categorías), promociones, reportes, ajustes, **reseñas** y **campanita** (con borrar y limpiar). Las clientas **no** usan la móvil (Google, registro, perfil, reseñas, apartar son solo de la web).

**Si se agrega otra función:** no se pueden copiar los archivos de la web tal cual. La web usa react-native-web con elementos DOM (`svg`, `div`, `createPortal`, `window`) que no existen en nativo. Copia **la lógica** (llamadas a la API, tipos, validaciones) y reescribe la interfaz con `View`/`Text`/`Pressable` y `components/ui` de la móvil; los endpoints, cuerpos y errores son idénticos porque es la misma API.

---

## D) Probar la unicidad/consistencia de datos

### D.1 Pruebas automáticas (seguras, no tocan tu base real)
```bash
cd AguaMarinaSpaWeb/server && npm test            # 46 pruebas API en memoria
# MariaDB temporal para el repositorio SQL (la base debe terminar en _test; se BORRA al correr):
DB_HOST=127.0.0.1 DB_PORT=3399 DB_USER=root DB_PASSWORD= DB_NAME=aguamarina_test npm run test:mysql
```
(Necesita una MariaDB temporal en el puerto 3399; nunca apuntes `DB_NAME` a `aguamarina_demo` ni `aguamarina`.)

### D.2 Prueba manual con el servidor corriendo (web + móvil a la vez)
1. Arranca la API (`cd AguaMarinaSpaWeb/server && npm start`, puerto 4000) y la web (`npm run web`, 8081).
2. En `AguaMarinaSpaMovil/config.json` pon `"apiUrl": "http://<IP de tu PC>:4000"` (`ip -4 addr` para verla); teléfono y PC en la misma Wi-Fi; `npx expo start` y abre la app.
3. Entra en la móvil con una administradora (demo: `sofia@demo.test` / `Demo12345` si usas `aguamarina_demo`).
4. **Web → móvil:** en la web, como clienta (`clienta@demo.test`), agenda una cita. En la móvil abre **Agenda** del día y refresca: debe aparecer con el mismo servicio, hora y nombre.
5. **Móvil → web:** en la móvil agenda otra cita para otra hora (o cancela la anterior). En la web, como clienta, abre **Mis citas** (o como administradora, **Agenda**): debe reflejarse.
6. **Choques:** desde la web intenta agendar la misma hora que la móvil acaba de ocupar → debe responder 409 "horario ocupado" (la base lo impide aunque las dos apps lo intenten al mismo tiempo).
7. **Catálogo:** crea una promoción en la móvil → debe verse en la home pública de la web.
8. **Click & collect:** en la web, como clienta, abre **Catálogo → Productos → Apartar**. En la móvil, pestaña **Apartados** (refresca): debe aparecer con la clienta, el total y la fecha límite. Toca **Recogió y pagó**, elige el método y confirma: en **Venta/Inventario** se ve la venta y el stock baja; en la web, **Mis apartados** pasa a *Entregado*.
9. **Unicidad:** registra dos veces el mismo correo → error (correo único); intenta dos reseñas de la misma cita → rechaza (una por cita); dos productos con el mismo código de barras → rechaza.

### D.3 Lo que NO está verificado todavía
Ninguna de estas pruebas manuales (D.2) se ha ejecutado en teléfono real ni contra producción; tampoco el envío real de correos, Google en dominio público, MySQL 8 ni la compilación del APK. Hazlas antes de entregar.
