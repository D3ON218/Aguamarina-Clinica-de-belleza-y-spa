# Guía de despliegue (VPS Linux)

> **Estado:** guía y archivos de configuración listos (`deploy/`, `../AguaMarinaDB/deploy/`). **Aún no se ha desplegado** en un servidor: los pasos están por ejecutarse y validarse. Probado hasta ahora: API + MariaDB en local (`npm test`, `npm run test:mysql`, colección Postman). **No** probado: MySQL 8, envío real de correo, inicio de sesión real con Google en un dominio público.

Arquitectura: Nginx (HTTPS) → front estático `dist/` + `/api/` hacia la API Node (PM2, puerto 4000) → MySQL/MariaDB.
**Web y API deben compartir dominio** (`https://tu-dominio/` y `https://tu-dominio/api`): la cookie de sesión es `HttpOnly; Secure; SameSite=Strict`.

## 1. Servidor
Ubuntu/Debian con Node 20, Nginx, MariaDB ≥ 10.2 o MySQL 8, PM2 (`npm i -g pm2`) y certbot.

## 2. Base de datos
Usa los scripts de `AguaMarinaDB/deploy/` (en orden, con root): `01_tablas` … `07_usuarios_bd`, y al final `08_promover_administradora` (ver «Primer arranque»). Antes, en `07_usuarios_bd.sql` cambia las contraseñas `CAMBIAR_…`.
Crean la base `aguamarina`, restricciones, triggers, vistas, parámetros iniciales y los roles `app` / `lectura` / `mantenimiento`. La API usa la cuenta `app` (sin permisos de estructura).
Si ya tenías una base creada con una versión anterior, aplica a mano los archivos de `AguaMarinaDB/migraciones/` en orden (ver su README).

## 3. API
```bash
cd server && npm ci --omit=dev
cp .env.example .env    # llenar según la tabla
pm2 start ../deploy/ecosystem.config.cjs && pm2 save && pm2 startup
```

| Variable | De dónde sale |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | `4000` (Nginx apunta ahí) |
| `CORS_ORIGINS` | tu dominio con https, sin barra final |
| `JWT_SECRET`, `DATA_KEY` | los comandos `node -e …` del `.env.example`. **Respalda `DATA_KEY`**: sin ella el historial médico cifrado no se lee |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | **déjalos vacíos**: la cuenta de Sofía no se crea con contraseñas en archivos (ver «Primer arranque») |
| `DB_HOST/PORT/USER/PASSWORD/NAME` | `127.0.0.1`, `3306`, el usuario `app` del script 07, su contraseña, `aguamarina` |
| `GOOGLE_CLIENT_ID` | Google Cloud (ver §5) |
| `PUBLIC_URL` | `https://tu-dominio` (va en los enlaces de los correos) |
| `SMTP_HOST/PORT/USER/PASS`, `MAIL_FROM` | Brevo (ver §6). Sin `SMTP_HOST` en producción **no se envía ningún correo** (verificación ni recuperación) |
| `TRUST_PROXY` | `1` (detrás de Nginx) |

En producción la API exige `DB_HOST`, `JWT_SECRET` y `DATA_KEY`; no arranca sin ellos.

### Primer arranque
La base queda sin catálogo, sin clientas y **sin ninguna cuenta**. Para crear a la titular:
1. Sofía se registra en la web (correo y contraseña propios, o con Google).
2. En `AguaMarinaDB/deploy/08_promover_administradora.sql` cambia `PON_AQUI_EL_CORREO_DE_SOFIA` por ese correo y ejecútalo (`mariadb -u root -p < 08_promover_administradora.sql`); debe decir `administradoras_creadas = 1`.
3. Sofía cierra sesión y vuelve a entrar: ya ve el panel de administradora. Los servicios y productos los da de alta ella.

## 4. Front web
```bash
EXPO_PUBLIC_API_URL=https://tu-dominio/api EXPO_PUBLIC_GOOGLE_CLIENT_ID=<id de cliente web> npm run build
sudo cp -r dist /var/www/aguamarina/
```
`npm run build` genera el HTML con CSP (`scripts/gen-html.ts --prod`), que ya permite el script y el iframe de Google Identity Services. Si usas Netlify/Cloudflare, `public/_headers` trae lo mismo (cambia `api.TU-DOMINIO.com`) y `Cross-Origin-Opener-Policy: same-origin-allow-popups` (con `same-origin` el botón de Google no puede abrir su ventana).

## 5. Google (Continuar con Google)
En Google Cloud → Google Auth Platform → Clientes → cliente web:
- **Orígenes autorizados de JavaScript**: `https://tu-dominio` (y `http://localhost:8081` para desarrollo).
- **Pantalla de consentimiento**: pasa de *Pruebas* a *En producción* (en pruebas solo entran los correos dados de alta como usuarios de prueba). Alcances básicos (correo, perfil): no requiere verificación larga.
- El mismo ID va en `GOOGLE_CLIENT_ID` (API) y `EXPO_PUBLIC_GOOGLE_CLIENT_ID` (build web).

## 6. Correo (Brevo)
Cuenta en brevo.com → SMTP y API → *Claves SMTP*: `SMTP_USER` = el login SMTP que muestra, `SMTP_PASS` = la clave SMTP, `SMTP_HOST=smtp-relay.brevo.com`, `SMTP_PORT=587`. En *Remitentes y dominios* verifica el correo/dominio de `MAIL_FROM` (agrega los registros SPF/DKIM en tu DNS para no caer en spam).

## 7. Nginx y HTTPS
Copiar `deploy/nginx.conf` a `/etc/nginx/sites-available/`, ajustar dominio, `sudo certbot --nginx`, `sudo nginx -t && sudo systemctl reload nginx`.

## 8. App móvil
En `AguaMarinaSpaMovil/config.json` pon `"apiUrl": "https://tu-dominio/api"` (en desarrollo, la IP de tu computadora en la red, p. ej. `http://192.168.x.x:4000`) y genera el APK con EAS (pendiente).

## 9. Verificación posterior
- `curl https://tu-dominio/api/health` responde `{"ok":true}`.
- Importar `docs/postman/AguaMarina-API.postman_collection.json` con `baseUrl` del dominio y correrla completa.
- Registrar una cuenta de prueba: debe llegar el correo de verificación; probar «¿Olvidaste tu contraseña?» y «Continuar con Google».

## 10. Respaldos
`mysqldump aguamarina | gzip > respaldo-$(date +%F).sql.gz` diario (cron) y copia fuera del servidor, junto con `DATA_KEY`.
