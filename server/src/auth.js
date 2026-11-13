import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import { config } from './config.js';

/**
 * Autenticación: bcrypt (coste 12) + JWT HS256 de 24 h en cookie HttpOnly.
 * La cookie HttpOnly hace que un XSS NO pueda leer el token (a diferencia de
 * localStorage); SameSite=Strict + cabecera X-Requested-With frenan CSRF; `Secure` en producción.
 */
const COOKIE = 'am_session';
export const hashPassword = (p) => bcrypt.hash(p, 12);
export const verificarPassword = (p, hash) => bcrypt.compare(p, hash);
// Hash válido de una contraseña aleatoria, para igualar tiempos cuando el usuario no existe.
export const HASH_SENUELO = bcrypt.hashSync('senuelo-no-usar', 12);

export function emitirSesion(res, usuario) {
  const token = jwt.sign({ sub: usuario.id, rol: usuario.rol }, config.jwtSecret, { algorithm: 'HS256', expiresIn: `${config.sesionHoras}h`, issuer: 'aguamarina-api', audience: 'aguamarina-web' });
  res.cookie(COOKIE, token, { httpOnly: true, secure: config.prod, sameSite: 'strict', maxAge: config.sesionHoras * 3_600_000, path: '/' });
}
export const cerrarSesionCookie = (res) => res.clearCookie(COOKIE, { httpOnly: true, secure: config.prod, sameSite: 'strict', path: '/' });

/** Adjunta `req.auth` si hay sesión válida (no rechaza). */
export function leerSesion(req, _res, next) {
  const token = req.cookies?.[COOKIE];
  if (token) {
    try { req.auth = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'], issuer: 'aguamarina-api', audience: 'aguamarina-web' }); } catch { /* caducado o alterado */ }
  }
  next();
}
export const exigirSesion = (req, res, next) => (req.auth ? next() : res.status(401).json({ error: 'Tu sesión caducó. Inicia sesión de nuevo.' }));
/** RBAC: el rol sale del TOKEN firmado, nunca del cuerpo de la petición. */
export const exigirRol = (rol) => (req, res, next) => (req.auth?.rol === rol ? next() : res.status(req.auth ? 403 : 401).json({ error: req.auth ? 'No tienes permiso para esta acción.' : 'Inicia sesión.' }));
