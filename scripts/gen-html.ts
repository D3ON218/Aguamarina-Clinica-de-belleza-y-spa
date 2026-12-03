/**
 * Genera public/index.html (plantilla HTML de la SPA). En salida web "single", Expo
 * NO usa app/+html.tsx; usa public/index.html si existe. Se genera desde código para
 * que el CSS de tema/animaciones (constants/) siga siendo la ÚNICA fuente de verdad.
 *
 *   npm run gen:html           → desarrollo (sin CSP: Metro necesita eval y websocket)
 *   npm run gen:html -- --prod → producción (con Content-Security-Policy)
 *
 * Contiene: metadatos SEO/OG, favicon propio, fuentes, CSP, /theme-init.js (tema sin
 * destello) y la pantalla de carga #am-splash (la quita app/_layout.tsx al montar).
 */
import { writeFileSync } from 'node:fs';

import { globalCss } from '../constants/globalCss';

const prod = process.argv.includes('--prod');
const api = process.env.EXPO_PUBLIC_API_URL ?? '';

const csp = [
  "default-src 'self'",
  "script-src 'self' https://accounts.google.com/gsi/client", // el script oficial de "Continuar con Google"
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style", // react-native-web inyecta estilos en línea
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  `connect-src 'self' ${api} https://accounts.google.com/gsi/`.trim(),
  "frame-src https://accounts.google.com/gsi/", // el botón de Google se dibuja en un iframe de Google
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const html = `<!doctype html>
<html lang="es-MX">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
    ${prod ? `<meta http-equiv="Content-Security-Policy" content="${csp}" />` : ''}
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <meta name="theme-color" content="#faf7f5" />
    <title>Agua Marina · Clínica de belleza y spa</title>
    <meta name="description" content="Agua Marina · Clínica de belleza y spa en Zamora, Michoacán. Conoce nuestros tratamientos y agenda tu cita en línea." />
    <meta property="og:title" content="Agua Marina · Clínica de belleza y spa" />
    <meta property="og:description" content="Tratamientos faciales, corporales y estéticos en Zamora, Michoacán. Agenda en línea." />
    <meta property="og:type" content="website" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Jost:wght@200;300;400;500;600&display=swap" />
    <script src="/theme-init.js"></script>
    <style id="expo-reset">html,body{height:100%}body{overflow:hidden}#root{display:flex;height:100%;flex:1}</style>
    <style>${globalCss}</style>
  </head>
  <body>
    <noscript>Necesitas activar JavaScript para usar este sitio.</noscript>
    <div id="am-splash" aria-hidden="true">
      <svg viewBox="0 0 96 96" fill="none" stroke="#7cc5d4" stroke-width="2" stroke-linecap="round">
        <path d="M6 58c10-14 22-14 32-4s22 10 36-6" /><path d="M6 70c10-14 22-14 32-4s22 10 36-6" opacity=".55" />
        <circle cx="72" cy="30" r="9" stroke="#d9638f" /><path d="M72 21c-4 4-4 14 0 18 4-4 4-14 0-18Z" stroke="#d9638f" />
      </svg>
      <span>AGUA MARINA</span>
    </div>
    <div id="root"></div>
  </body>
</html>
`;

writeFileSync(new URL('../public/index.html', import.meta.url), html);
console.log(`public/index.html generado (${prod ? 'producción, con CSP' : 'desarrollo'})`);
