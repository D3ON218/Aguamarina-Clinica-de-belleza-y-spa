import cookieParser from 'cookie-parser';
import express from 'express';

process.env.TZ ||= 'America/Mexico_City'; // las horas de agenda son locales de la clínica

import { config } from './config.js';
import { exigirCabeceraAjax, cabeceras, corsConfig, limiteGlobal } from './security.js';
import { crearRepo } from './db/index.js';
import { leerSesion } from './auth.js';
import { rutasAuth } from './routes/auth.js';
import { rutasCatalogo } from './routes/catalogo.js';
import { rutasCitas } from './routes/citas.js';
import { rutasContacto } from './routes/contacto.js';
import { rutasNegocio } from './routes/negocio.js';

/**
 * API REST de Agua Marina. Orden de middlewares (importa):
 *   proxy → cabeceras de seguridad → CORS → rate limit global → body limitado →
 *   cookies → CSRF (cabecera) → sesión → rutas → 404 → manejador de errores.
 */
export async function crearApp(repo) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use(cabeceras, corsConfig, limiteGlobal);
  // Solo desarrollo: simula una red lenta (API_LATENCIA_MS=4000) para probar esqueletos y estados de carga del front.
  if (!config.prod && Number(process.env.API_LATENCIA_MS)) app.use((_req, _res, next) => setTimeout(next, Number(process.env.API_LATENCIA_MS)));
  app.use(express.json({ limit: '20kb' })); // cuerpos pequeños: frena abusos de memoria
  app.use(cookieParser(), exigirCabeceraAjax, leerSesion);

  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.use('/auth', rutasAuth(repo));
  app.use('/catalogo', rutasCatalogo(repo));
  app.use('/citas', rutasCitas(repo));
  app.use('/contacto', rutasContacto(repo));
  const n = rutasNegocio(repo);
  app.use('/ventas', n.ventas); app.use('/inventario', n.inventario); app.use('/reportes', n.reportes); app.use('/configuracion', n.configuracion);

  app.use((_req, res) => res.status(404).json({ error: 'No encontrado.' }));
  // Errores: nunca se filtran trazas ni mensajes internos al cliente.
  app.use((err, _req, res, _next) => {
    if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message, campo: err.campo, ...err.extra });
    if (err.message === 'Origen no permitido por CORS') return res.status(403).json({ error: 'Origen no permitido.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Solicitud demasiado grande.' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido.' });
    console.error('[error]', err.message); // solo el mensaje, sin cuerpo ni datos personales
    res.status(500).json({ error: 'Error interno del servidor.' });
  });
  return app;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const repo = await crearRepo();
  (await crearApp(repo)).listen(config.port, () => console.log(`API lista en :${config.port} (repositorio: ${repo.tipo})`));
}
