import { Router } from 'express';

import { HASH_SENUELO, cerrarSesionCookie, emitirSesion, exigirSesion, hashPassword, verificarPassword } from '../auth.js';
import { cifrar } from '../crypto.js';
import { limiteAuth } from '../security.js';
import { correo, nombre, password, texto } from '../validate.js';

const publico = (u) => ({ id: u.id, nombre: u.nombre, apellido: u.apellido, correo: u.correo, telefono: u.telefono, rol: u.rol, activo: u.activo, tieneCuestionario: Boolean(u.historialCifrado) });

export function rutasAuth(repo) {
  const r = Router();

  // ALG-01. Mismo mensaje para usuario inexistente / contraseña mala / rol equivocado (no revela qué cuentas existen).
  r.post('/login', limiteAuth, async (req, res) => {
    const c = correo(req.body?.correo);
    const rol = req.body?.rol === 'admin' ? 'admin' : 'cliente';
    const u = await repo.usuarioPorCorreo(c);
    const ok = await verificarPassword(String(req.body?.password ?? ''), u?.passwordHash ?? HASH_SENUELO);
    if (!u || !u.activo || !ok || u.rol !== rol) return res.status(401).json({ error: 'Correo, contraseña o tipo de cuenta incorrectos.' });
    emitirSesion(res, u);
    res.json({ usuario: publico(u) });
  });

  // ALG-03. Cuenta + expediente en una operación. El rol NUNCA viene del cliente.
  r.post('/register', limiteAuth, async (req, res) => {
    const b = req.body ?? {};
    const h = b.historial ?? {};
    const datos = { nombre: nombre(b.nombre), apellido: nombre(b.apellido, 'apellido'), correo: correo(b.correo), telefono: b.telefono ? texto(b.telefono, 'telefono', { max: 15, regex: /^\d+$/ }) : undefined };
    const clave = password(b.password);
    const historial = { alergias: texto(h.alergias, 'alergias', { max: 500 }), lesionesODolores: texto(h.lesionesODolores, 'lesionesODolores', { max: 500 }), padecimientosCronicos: texto(h.padecimientosCronicos, 'padecimientosCronicos', { max: 500 }), observacionesAdicionales: h.observacionesAdicionales ? texto(h.observacionesAdicionales, 'observaciones', { max: 500 }) : undefined, fechaLlenado: new Date().toISOString() };
    if (await repo.usuarioPorCorreo(datos.correo)) return res.status(409).json({ error: 'Este correo ya tiene una cuenta.', campo: 'correo' });
    const u = await repo.crearUsuario({ ...datos, rol: 'cliente', passwordHash: await hashPassword(clave), historialCifrado: cifrar(JSON.stringify(historial)) });
    emitirSesion(res, u);
    res.status(201).json({ usuario: publico(u) });
  });

  r.post('/logout', (_req, res) => { cerrarSesionCookie(res); res.status(204).end(); });
  r.get('/me', exigirSesion, async (req, res) => {
    const u = await repo.usuarioPorId(req.auth.sub);
    if (!u || !u.activo) return res.status(401).json({ error: 'Sesión no válida.' });
    res.json({ usuario: publico(u) });
  });
  return r;
}
