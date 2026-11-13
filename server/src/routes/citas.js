import { Router } from 'express';

import { exigirRol, exigirSesion } from '../auth.js';
import { descifrar } from '../crypto.js';
import { id, texto, ErrorValidacion } from '../validate.js';

const min = (d, m) => new Date(d.getTime() + m * 60_000);
const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const local = (dia, hora = '00:00') => { const [y, m, d] = dia.split('-').map(Number); const [h, n] = hora.split(':').map(Number); return new Date(y, m - 1, d, h, n); };
const DIA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^\d{2}:\d{2}$/;

/** Citas y agenda. Reglas: RNB-01/02/05/06/08, RF-M03-*. El rol sale del token, nunca del cuerpo. */
export function rutasCitas(repo) {
  const r = Router();
  const cliente = exigirRol('cliente');
  const admin = exigirRol('admin');

  async function serviciosElegidos(ids) {
    if (!Array.isArray(ids) || !ids.length || ids.length > 8) throw new ErrorValidacion('Elige entre 1 y 8 servicios.', 'servicios');
    const lista = await Promise.all(ids.map(async (i) => (await repo.servicioPorId(id(i, 'servicio'))) ?? (() => { throw new ErrorValidacion('Servicio no disponible.', 'servicios'); })()));
    return { lista, total: lista.reduce((a, s) => a + s.duracionMin, 0) };
  }
  async function libres(dia, total) {
    const cfg = await repo.configuracion();
    const ocupadas = await repo.horariosOcupados(local(dia), min(local(dia), 1440));
    const cierre = local(dia, `${String(cfg.horaCierre).padStart(2, '0')}:00`);
    const out = [];
    for (let t = local(dia, `${String(cfg.horaApertura).padStart(2, '0')}:00`); min(t, total) <= cierre; t = min(t, cfg.pasoMin)) {
      if (t > new Date() && !ocupadas.some((c) => c.inicio < min(t, total) && c.fin > t)) out.push(hhmm(t));
    }
    return out;
  }

  // ALG-05
  r.get('/horarios', exigirSesion, async (req, res) => {
    if (!DIA.test(String(req.query.dia))) throw new ErrorValidacion('Día inválido.', 'dia');
    const { total } = await serviciosElegidos(String(req.query.servicios ?? '').split(',').filter(Boolean));
    res.json({ horarios: await libres(String(req.query.dia), total) });
  });

  // ALG-06 (+ ALG-07 en el 409)
  r.post('/', cliente, async (req, res) => {
    const u = await repo.usuarioPorId(req.auth.sub);
    if (!u?.historialCifrado) return res.status(403).json({ error: 'Completa tu cuestionario de salud antes de agendar.', campo: 'cuestionario' }); // RNB-01
    const dia = texto(req.body.dia, 'dia', { regex: DIA }); const hora = texto(req.body.hora, 'hora', { regex: HORA });
    const { lista, total } = await serviciosElegidos(req.body.servicios);
    const inicio = local(dia, hora);
    if (inicio <= new Date()) throw new ErrorValidacion('Elige una fecha y hora futuras.', 'hora');
    const cita = await repo.crearCitaSiLibre({ idUsuario: u.id, inicio, fin: min(inicio, total), servicios: lista.map((s) => ({ idServicio: s.id, nombre: s.nombre, duracionMin: s.duracionMin, costo: s.precio })) });
    if (!cita) {
      const alternativos = (await libres(dia, total)).filter((h) => h > hora).slice(0, 3);
      return res.status(409).json({ error: 'Ese horario ya está ocupado.', alternativos });
    }
    res.status(201).json({ cita });
  });

  r.get('/mias', cliente, async (req, res) => res.json({ citas: await repo.citasDeUsuario(req.auth.sub) }));

  // ALG-08 · RNB-06 (no se borra) · RNB-08 (margen). La propiedad se verifica: solo TU cita.
  r.post('/:id/cancelar', cliente, async (req, res) => {
    const c = await repo.citaPorId(id(req.params.id));
    if (!c || c.idUsuario !== req.auth.sub) return res.status(404).json({ error: 'Cita no encontrada.' }); // 404 (no 403) para no revelar existencia
    if (c.estado !== 'Confirmada') return res.status(409).json({ error: 'Solo se puede cancelar una cita confirmada.' });
    const motivo = texto(req.body?.motivo, 'motivo', { max: 255 });
    const cfg = await repo.configuracion();
    if (c.inicio.getTime() - Date.now() < cfg.margenCancelacionHoras * 3_600_000) return res.status(409).json({ error: 'Ya no es posible cancelar con esta anticipación; comunícate con la clínica.' });
    await repo.actualizarCita(c.id, { estado: 'Cancelada', motivoCancelacion: motivo, canceladaEn: new Date() });
    res.status(204).end();
  });

  // ── Administradora ──
  r.get('/agenda', admin, async (req, res) => {
    if (!DIA.test(String(req.query.dia))) throw new ErrorValidacion('Día inválido.', 'dia');
    const citas = await repo.citasEntre(local(String(req.query.dia)), min(local(String(req.query.dia)), 1440));
    res.json({ citas: await Promise.all(citas.map(async (c) => { const u = await repo.usuarioPorId(c.idUsuario); return { ...c, cliente: u && { id: u.id, nombre: u.nombre, apellido: u.apellido, telefono: u.telefono } }; })) });
  });
  r.post('/:id/cerrar', admin, async (req, res) => {
    const c = await repo.citaPorId(id(req.params.id));
    if (!c) return res.status(404).json({ error: 'Cita no encontrada.' });
    const estado = req.body?.resultado === 'NoShow' ? 'NoShow' : 'Finalizada';
    if (c.estado !== 'Confirmada') return res.status(409).json({ error: 'Solo se pueden cerrar citas confirmadas.' });
    if (estado === 'NoShow' && c.inicio > new Date()) return res.status(409).json({ error: 'No se puede marcar "No se presentó" antes de la hora de inicio.' });
    await repo.actualizarCita(c.id, { estado }); res.status(204).end();
  });
  // RF-M01-03 / RNB-05: SOLO la administradora; se descifra aquí y no se registra en logs.
  r.get('/expediente/:idUsuario', admin, async (req, res) => {
    const u = await repo.usuarioPorId(id(req.params.idUsuario));
    if (!u) return res.status(404).json({ error: 'Cliente no encontrado.' });
    res.set('Cache-Control', 'no-store');
    res.json({ cliente: { id: u.id, nombre: u.nombre, apellido: u.apellido }, historial: u.historialCifrado ? JSON.parse(descifrar(u.historialCifrado)) : null });
  });
  return r;
}
