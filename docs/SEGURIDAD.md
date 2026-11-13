# Seguridad: qué se hizo, por qué y qué falta

Este documento es la **auditoría** del proyecto: cada medida con su justificación, dónde vive en el código y cómo
comprobarla. Al final, lo que **no** puede resolver un sitio web por sí solo.

## 1. Resumen

| Tema | Medida | Dónde |
|---|---|---|
| Contraseñas | PBKDF2-SHA256 (120 000 iteraciones, sal por usuario, comparación en tiempo constante) en el mock; **bcrypt coste 12** en el servidor | `lib/hash.ts`, `server/src/auth.js` |
| Autenticación | Servidor: JWT HS256 de 24 h en **cookie HttpOnly + Secure + SameSite=Strict** (el JavaScript no puede leer el token → un XSS no lo roba) | `server/src/auth.js` |
| Autorización (RBAC) | El rol sale del **token firmado**, nunca del cuerpo. Rutas de admin protegidas en el servidor (`exigirRol('admin')`), en la API mock (`exigirSesion`) y en pantalla (`RutaProtegida`). El rol enviado al registrarse se ignora | `server/src/auth.js`, `lib/api.ts`, `components/RutaProtegida.tsx` |
| Propiedad de datos | Un cliente solo ve/cancela **sus** citas (404 en vez de 403 para no revelar existencia) | `server/src/routes/citas.js` |
| Enumeración de cuentas | Mismo mensaje y **mismo tiempo de respuesta** (hash señuelo) para usuario inexistente o contraseña mala | `login` en ambos |
| Fuerza bruta | Mock: bloqueo tras 5 fallos/15 min por correo. Servidor: 10 intentos/15 min por IP en login y registro | `lib/api.ts`, `server/src/security.js` |
| Rate limit | Global 300/15 min; contacto 5/hora; cuerpos ≤ 20 kB | `server/src/security.js` |
| XSS | React escapa todo texto; no se usa `dangerouslySetInnerHTML` con datos de usuario; entradas con lista blanca y sin caracteres de control; **CSP** `script-src 'self'` (sin scripts en línea); cookies HttpOnly | `lib/validation.ts`, `scripts/gen-html.ts`, `public/_headers` |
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
npm run test:api            # reglas de negocio, RBAC, bloqueo por intentos (mock)
cd server && npm test       # 14 pruebas contra la API real: cabeceras, CORS, CSRF, cookie, RBAC, 409, 413, 429, ventas atómicas, inventario, dashboard, configuración
```

## 5. Lo que falta / límites honestos

1. **El modo demostración NO es seguro**: guarda todo en `localStorage` (cualquier persona con acceso al navegador puede leerlo o editarlo). Es solo para ver el diseño. La seguridad real exige correr `server/`.
2. **El repositorio MySQL no se ha probado contra una base real** (las pruebas usan el repositorio en memoria; el SQL está escrito con consultas parametrizadas y transacciones, pero conviene probarlo con `schema.sql` cargado antes de producción).
3. **HTTPS** lo da el hosting (Cloudflare, Netlify, Nginx + Let's Encrypt); sin HTTPS las cookies `Secure` no funcionan.
4. **Cabeceras del sitio estático**: `public/_headers` funciona en Netlify/Cloudflare Pages; en otro hosting hay que replicarlas.
5. **CSP con `'unsafe-inline'` en estilos**: react-native-web inyecta estilos en línea. Los **scripts** sí quedan estrictos.
6. **Cumplimiento LFPDPPP**: falta redactar el aviso de privacidad definitivo y el procedimiento de derechos ARCO.
7. **Pendientes recomendados**: recuperación de contraseña por correo, verificación de correo, 2FA para la administradora, copias de seguridad cifradas de MySQL, monitoreo de errores (Sentry), pruebas de penetración antes de producción.
