import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';

import { config } from './config.js';

/**
 * Seguridad transversal. Cada pieza y su porqué:
 *  - helmet: cabeceras (CSP estricta para una API que solo devuelve JSON, HSTS,
 *    nosniff, no-referrer, COOP/CORP, sin X-Powered-By).
 *  - CORS por LISTA BLANCA exacta (nunca `*` con credenciales) + cookies → solo el
 *    sitio oficial puede llamar a la API desde un navegador.
 *  - Rate limit: global moderado, estricto en login/registro (fuerza bruta) y en contacto (spam).
 */
export const cabeceras = helmet({
  contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
  crossOriginResourcePolicy: { policy: 'same-site' },
  referrerPolicy: { policy: 'no-referrer' },
  hsts: config.prod ? { maxAge: 63072000, includeSubDomains: true, preload: true } : false,
});

export const corsConfig = cors({
  origin(origin, cb) {
    // Sin Origin = herramientas del servidor (curl, health checks): se permiten; los navegadores siempre envían Origin.
    if (!origin || config.corsOrigins.includes(origin)) return cb(null, true);
    cb(new Error('Origen no permitido por CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'X-Requested-With'],
  maxAge: 600,
});

const limitador = (max, ventanaMin, mensaje) => rateLimit({
  windowMs: ventanaMin * 60_000, limit: max, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: mensaje },
});
export const limiteGlobal = limitador(300, 15, 'Demasiadas solicitudes. Intenta más tarde.');
export const limiteAuth = limitador(10, 15, 'Demasiados intentos de acceso. Espera 15 minutos.');
export const limiteContacto = limitador(5, 60, 'Has enviado varios mensajes. Intenta más tarde.');

/** Protección CSRF para cookies: las mutaciones exigen un encabezado personalizado que un <form> externo no puede enviar. */
export function exigirCabeceraAjax(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('X-Requested-With') !== 'fetch') return res.status(403).json({ error: 'Solicitud no permitida.' });
  next();
}
