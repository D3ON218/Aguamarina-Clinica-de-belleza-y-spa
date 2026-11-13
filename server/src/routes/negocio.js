import { Router } from 'express';

import { exigirRol, exigirSesion } from '../auth.js';
import { calcularDashboard, rangoNecesario } from '../dashboard.js';
import { ErrorHttp } from '../errores.js';
import { correo, entero, id, texto } from '../validate.js';

const DIA = /^\d{4}-\d{2}-\d{2}$/;

/** Ventas (POS), inventario, reportes y configuración. Todo exclusivo de la administradora salvo leer la configuración. */
export function rutasNegocio(repo) {
  const ventas = Router(); const inventario = Router(); const reportes = Router(); const configuracion = Router();
  const admin = exigirRol('admin');

  // ── Ventas (CU-05, ALG-10) ──
  ventas.post('/', admin, async (req, res) => {
    const b = req.body ?? {};
    const lineas = (Array.isArray(b.lineas) ? b.lineas : []).map((l) => ({ tipo: l?.tipo, idItem: id(l?.idItem, 'idItem'), cantidad: Number(l?.cantidad) }));
    if (!['Efectivo', 'Terminal bancaria', 'Transferencia'].includes(b.metodoPago)) throw new ErrorHttp(400, 'Método de pago inválido.');
    let idUsuario; let nombreCliente;
    if (b.correoCliente) {
      const u = await repo.usuarioPorCorreo(correo(b.correoCliente));
      if (!u) throw new ErrorHttp(404, 'No existe una cuenta con ese correo. Déjalo vacío y escribe solo el nombre.');
      idUsuario = u.id;
    } else if (b.nombreCliente) nombreCliente = texto(b.nombreCliente, 'nombreCliente', { max: 80 });
    res.status(201).json(await repo.registrarVenta({ idUsuario, nombreCliente, metodoPago: b.metodoPago, lineas }));
  });

  // ── Inventario (CU-06, ALG-11) ──
  inventario.get('/', admin, async (_req, res) => {
    const productos = (await repo.productos(true)).map((p) => ({ ...p, enAlerta: p.stock <= p.stockMinimo }));
    res.json({ productos, movimientos: await repo.movimientosRecientes(30) });
  });
  inventario.post('/movimientos', admin, async (req, res) => {
    const b = req.body ?? {};
    res.status(201).json(await repo.registrarMovimiento(id(b.idProducto, 'idProducto'), b.tipo, entero(b.cantidad, 'cantidad', { max: 1_000_000 }), texto(b.motivo || 'Sin motivo', 'motivo', { max: 120 })));
  });

  // ── Reportes / dashboard (CU-07) ──
  reportes.get('/dashboard', admin, async (req, res) => {
    const { desde, hasta } = req.query; const comparar = ['anterior', 'anio', 'ninguna'].includes(req.query.comparar) ? req.query.comparar : 'ninguna';
    if (!DIA.test(String(desde)) || !DIA.test(String(hasta))) throw new ErrorHttp(400, 'Fechas inválidas (AAAA-MM-DD).');
    if (desde > hasta) throw new ErrorHttp(400, 'La fecha de inicio no puede ser posterior a la de fin.', { campo: 'desde' });
    const { desdeDatos, hastaDatos } = rangoNecesario(desde, hasta, comparar);
    const [citas, ventasRango, servicios, productos] = await Promise.all([repo.citasEntre(desdeDatos, hastaDatos), repo.ventasEntre(desdeDatos, hastaDatos), repo.servicios(true), repo.productos(true)]);
    res.json(calcularDashboard({ desde, hasta, comparar, citas, ventas: ventasRango, servicios, productos }));
  });

  // ── Configuración (parámetros de agenda) ──
  configuracion.get('/', exigirSesion, async (_req, res) => res.json(await repo.configuracion()));
  configuracion.put('/', admin, async (req, res) => {
    const b = req.body ?? {}; const p = {};
    if (b.margenCancelacionHoras !== undefined) p.margenCancelacionHoras = entero(b.margenCancelacionHoras, 'margenCancelacionHoras', { max: 720 });
    if (b.horaApertura !== undefined) p.horaApertura = entero(b.horaApertura, 'horaApertura', { max: 23 });
    if (b.horaCierre !== undefined) p.horaCierre = entero(b.horaCierre, 'horaCierre', { min: 1, max: 24 });
    if (b.pasoMin !== undefined) p.pasoMin = entero(b.pasoMin, 'pasoMin', { min: 5, max: 240 });
    const actual = { ...(await repo.configuracion()), ...p };
    if (actual.horaApertura >= actual.horaCierre) throw new ErrorHttp(400, 'La apertura debe ser menor al cierre.');
    await repo.guardarConfiguracion(p);
    res.status(204).end();
  });
  return { ventas, inventario, reportes, configuracion };
}
