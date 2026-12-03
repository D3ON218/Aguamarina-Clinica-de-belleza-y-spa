# Seguridad: qué se hizo, por qué y qué falta

Este documento es la **auditoría** del proyecto: cada medida con su justificación, dónde vive en el código y cómo
comprobarla. Al final, lo que **no** puede resolver un sitio web por sí solo.

## 1. Resumen

| Tema | Medida | Dónde |
|---|---|---|
| Contraseñas | **bcrypt coste 12** en el servidor; nunca se guardan ni viajan en claro fuera del TLS | `server/src/auth.js` |
| Autenticación | Servidor: JWT HS256 de 24 h en **cookie HttpOnly + Secure + SameSite=Strict** (el JavaScript no puede leer el token → un XSS no lo roba) | `server/src/auth.js` |
| Autorización (RBAC) | El rol sale del **token firmado**, nunca del cuerpo. Rutas de admin protegidas en el servidor (`exigirRol('admin')`) y en pantalla (`RutaProtegida`). El rol enviado al registrarse se ignora | `server/src/auth.js`, `components/RutaProtegida.tsx` |
| Propiedad de datos | Un cliente solo ve/cancela **sus** citas (404 en vez de 403 para no revelar existencia) | `server/src/routes/citas.js` |
| Enumeración de cuentas | Mismo mensaje y **mismo tiempo de respuesta** (hash señuelo) para usuario inexistente o contraseña mala | `login` en ambos |
| Fuerza bruta | Mock: bloqueo tras 5 fallos/15 min por correo. Servidor: 10 intentos/15 min por IP en login y registro; 30 en verificación de correo; 20 en recuperación de contraseña | `lib/api.ts`, `server/src/security.js` |
| Google | Inicio de sesión con token de Google (Identity Services) validado en el servidor con `google-auth-library` contra `GOOGLE_CLIENT_ID`; la cuenta se liga por `googleSub`. Quien entra solo con Google recibe una contraseña aleatoria con hash. Para borrar la cuenta se reconfirma con Google | `server/src/google.js`, `routes/auth.js` |
| Verificación y recuperación | Enlaces de un solo uso por correo; el servidor guarda solo el hash sha256 del token (verificación 24 h, recuperación 1 h); la recuperación responde igual exista o no la cuenta y espera 60 s entre solicitudes | `routes/auth.js`, `server/src/correo.js` |
| Avisos | La campanita se filtra por el rol de la sesión: cada clienta ve solo los suyos; la administradora, los generales | `routes/notificaciones.js`, `server/src/avisos.js` |
| Rate limit | Global 2000/15 min; contacto 5/hora; cuerpos ≤ 20 kB | `server/src/security.js` |
| XSS | React escapa todo texto; no se usa `dangerouslySetInnerHTML` con datos de usuario; entradas con lista blanca y sin caracteres de control; **CSP** `script-src 'self'` más solo el script oficial de Google (`accounts.google.com/gsi/client`); sin scripts en línea; cookies HttpOnly | `lib/validation.ts`, `scripts/gen-html.ts`, `public/_headers` |
| CSRF | SameSite=Strict + cabecera obligatoria `X-Requested-With` en mutaciones | `server/src/security.js` |
| Inyección SQL | Consultas **parametrizadas** (`?`); tablas dinámicas solo de lista blanca | `server/src/db/mysql.js` |
| CORS | Lista blanca exacta de orígenes (`CORS_ORIGINS`), con credenciales; nunca `*` | `server/src/security.js` |
| Cabeceras | `helmet` (CSP `default-src 'none'` en la API, HSTS, nosniff, no-referrer, COOP/CORP, sin `X-Powered-By`). Para el sitio estático: `public/_headers` (HSTS, X-Frame-Options DENY, Permissions-Policy, CSP…) | `server/src/security.js`, `public/_headers` |
| Datos médicos | Cifrado **AES-256-GCM** en reposo (autenticado); descifrado solo para la admin y con `Cache-Control: no-store` | `server/src/crypto.js` |
| Secretos | Solo en `server/.env` (ignorado por git). El front solo conoce `EXPO_PUBLIC_API_URL`. El servidor **no arranca** en producción sin `JWT_SECRET`/`DATA_KEY` | `server/src/config.js`, `.env.example` |
| Errores | Respuestas genéricas; no se filtran trazas ni datos personales a logs | `server/src/index.js` |
| Spam | Honeypot + límite en el contacto | `components/FormularioContacto.tsx`, `server/src/routes/contacto.js` |
| Enlaces externos | `Linking.openURL` abre con `noopener` (anti tabnabbing) | `components/Redes.tsx` |
| Privacidad | Mensaje de contacto sin guardar IP en claro (columna `ip_hash`) | `server/src/db/schema.sql` |

## 2. Archivos expuestos (revisión)

* `dist/` **no contiene** mapas de código (`*.map`) ni `.env`; solo bundle, imágenes y `metadata.json`.
* `.gitignore` excluye `.env*`, `node_modules`, `dist`, `.expo`.
* `public/robots.txt` pide no indexar rutas de administración (**no es seguridad**; la seguridad es la autenticación).
* Los **endpoints y la URL de la API son visibles en el navegador** (cualquier sitio web los expone); no se pueden "ocultar".
  Lo que los protege es autenticación, CORS, rate limit y validación en el servidor.

## 3. Dependencias (auditoría)

* `npm audit` servidor: **0** vulnerabilidades.
* `npm audit` front: 3 *moderadas* en `minimatch` dentro de `@expo/fingerprint`, **herramienta de compilación** (no se envía al navegador). La "solución" propuesta degrada Expo a SDK 52 (cambio mayor): **no se aplica**. Vigilar actualizaciones del SDK.
* `expo-doctor`: 20/20. `expo install --check`: versiones alineadas al SDK 58.
* Paquetes sin uso: revisados con `depcheck`; se eliminaron `expo-splash-screen` y `react-native-svg` (las gráficas usan `<svg>` nativo).
* Rutina recomendada: `npm audit`, `npx expo install --check` y `npx --yes depcheck` antes de cada entrega.

## 4. Cómo comprobarlo

```bash
cd server && npm test       # 14 pruebas contra la API real: cabeceras, CORS, CSRF, cookie, RBAC, 409, 413, 429, ventas atómicas, inventario, dashboard, configuración
```

## 5. Lo que falta / límites honestos

1. **La seguridad real vive en `server/`**: el front no guarda datos de negocio en el navegador, solo el token de sesión.
2. **MySQL**: el repositorio SQL se probó contra **MariaDB** (`npm run test:mysql`, 21 pruebas), no contra MySQL 8. Probarlo en MySQL 8 si ese será el gestor de producción (en el script 07, `SET DEFAULT ROLE … TO`).
3. **HTTPS** lo da el hosting (Cloudflare, Netlify, Nginx + Let's Encrypt); sin HTTPS las cookies `Secure` no funcionan.
4. **Cabeceras del sitio estático**: `public/_headers` funciona en Netlify/Cloudflare Pages; en otro hosting hay que replicarlas.
5. **CSP con `'unsafe-inline'` en estilos**: react-native-web inyecta estilos en línea. Los **scripts** sí quedan estrictos.
6. **Cumplimiento LFPDPPP**: falta redactar el aviso de privacidad definitivo y el procedimiento de derechos ARCO.
7. **Sin probar en real**: envío SMTP (Brevo) y Google en un dominio público. Sin `SMTP_HOST` en producción no sale ningún correo.
8. **Pendientes recomendados**: 2FA para la administradora, copias de seguridad cifradas de MySQL, monitoreo de errores (Sentry), pruebas de penetración antes de producción.

## Refuerzo contra abuso y caídas (API en `AguaMarinaServer`)

| Amenaza | Defensa |
|---|---|
| Inundación de peticiones (DoS) | Límite global por IP; tope de **peticiones simultáneas** (`MAX_CONCURRENTES`, 200) con 503 + `Retry-After`; tiempo máximo por petición (30 s); `limit_req` y `limit_conn` en nginx |
| Conexiones lentas (slowloris) | `headersTimeout` 15 s, `requestTimeout` 30 s, `keepAliveTimeout` 5 s; plazos de cliente en nginx |
| Cuerpos enormes | 20 KB por defecto; las fotos (hasta 6 MB) **solo se leen si quien las manda ya es administradora/está en sesión** |
| Base saturada | Pool de 10 conexiones con fila acotada, plazo para conectar y tope de tiempo por consulta (15 s) |
| CPU agotada con logins | bcrypt con semáforo (3 a la vez, fila de 40; el resto 503) |
| Fuerza bruta | 10 intentos por IP **y** 8 fallos por cuenta (pausa de 15 min, sin importar desde cuántas IPs); contraseñas comunes rechazadas |
| Robo o reutilización de sesión | Cookie `HttpOnly` + `SameSite=Strict` + `Secure` y prefijo `__Host-` en producción; el **rol y el estado de la cuenta se leen de la base** (una baja o un cambio de rol aplican de inmediato); al cambiar la contraseña las sesiones anteriores dejan de valer |
| Inyección SQL | Todas las consultas son parametrizadas; ids validados; `LIKE` con comodines escapados; sin `multipleStatements` |
| Contaminación de prototipos / JSON hostil | Se rechazan `__proto__`, `constructor`, `prototype` y anidado excesivo; los valores no textuales (objetos, arreglos) nunca llegan a `String()` |
| Archivos disfrazados | Las imágenes deben ser JPEG/PNG/WebP **reales** (se comprueba la firma); SVG no se acepta |
| Secretos | Nunca en el código ni en git; `config.local.json` debe ser `chmod 600`; en producción el servidor **no arranca** con secretos de ejemplo, `CORS_ORIGINS` con `*` o HTTP, o `ADMIN_PASSWORD` débil |
| Caídas por errores raros | Manejadores de `unhandledRejection`/`uncaughtException`, cierre ordenado con SIGTERM; las respuestas llevan `Cache-Control: no-store` |

**Pendiente / fuera del alcance del código:** los contadores (límite por IP, bloqueo por cuenta, tope de concurrencia) viven en la memoria de **un** proceso: si corres varias instancias hay que moverlos a Redis. Un ataque volumétrico (DDoS) real se frena en el borde (Cloudflare, proveedor del VPS), no en Node. Haz respaldos de la base y guarda `DATA_KEY` aparte.

