import { randomUUID } from 'node:crypto';

import mysql from 'mysql2/promise';

import { config } from '../config.js';
import { planearMovimiento, planearVenta } from '../ventas.js';

/**
 * Repositorio MySQL (producción). TODAS las consultas son PARAMETRIZADAS (`?`): el
 * driver envía los valores por separado, lo que elimina la inyección SQL. Nunca se
 * concatenan entradas de usuario en el SQL. Requiere `npm i mysql2` y src/db/schema.sql.
 */
export async function crearRepoMysql() {
  const pool = mysql.createPool({ ...config.db, waitForConnections: true, connectionLimit: 10, timezone: 'local', namedPlaceholders: false, charset: 'utf8mb4' });
  const q1 = async (sql, p = []) => (await pool.query(sql, p))[0];

  const mapUsuario = (r) => r && { id: r.id, nombre: r.nombre, apellido: r.apellido, correo: r.correo, telefono: r.telefono ?? undefined, passwordHash: r.password_hash, rol: r.rol, activo: !!r.activo, historialCifrado: r.historial_medico ?? undefined };
  const mapSrv = (r) => ({ id: r.id, nombre: r.nombre, descripcion: r.descripcion, categoria: r.categoria, precio: Number(r.precio), duracionMin: r.duracion_min, activo: !!r.activo, imagen: r.imagen ?? undefined });
  const mapPrd = (r) => ({ id: r.id, nombre: r.nombre, descripcion: r.descripcion, categoria: r.categoria, precio: Number(r.precio), stock: r.stock, stockMinimo: r.stock_minimo, codigoBarras: r.codigo_barras ?? undefined, activo: !!r.activo, imagen: r.imagen ?? undefined });
  async function hidratarCitas(rows) {
    if (!rows.length) return [];
    const det = await q1('SELECT * FROM cita_servicio WHERE id_cita IN (?)', [rows.map((r) => r.id)]);
    return rows.map((r) => ({ id: r.id, idUsuario: r.id_usuario, inicio: new Date(r.inicio), fin: new Date(r.fin), estado: r.estado, motivoCancelacion: r.motivo_cancelacion ?? undefined, canceladaEn: r.cancelada_en ?? undefined, creadaEn: r.creada_en, servicios: det.filter((d) => d.id_cita === r.id).map((d) => ({ idServicio: d.id_servicio, nombre: d.nombre, duracionMin: d.duracion_min, costo: Number(d.costo) })) }));
  }

  return {
    tipo: 'mysql',
    configuracion: async () => Object.fromEntries((await q1('SELECT clave, valor FROM configuracion')).map((r) => [r.clave, Number(r.valor)])),
    usuarioPorCorreo: async (c) => mapUsuario((await q1('SELECT * FROM usuario WHERE correo = ?', [c]))[0]) ?? null,
    usuarioPorId: async (id) => mapUsuario((await q1('SELECT * FROM usuario WHERE id = ?', [id]))[0]) ?? null,
    crearUsuario: async (u) => { const id = `usr-${randomUUID()}`; await q1('INSERT INTO usuario (id,nombre,apellido,correo,telefono,password_hash,rol,historial_medico) VALUES (?,?,?,?,?,?,?,?)', [id, u.nombre, u.apellido, u.correo, u.telefono ?? null, u.passwordHash, u.rol, u.historialCifrado ?? null]); return { id, activo: true, ...u }; },
    servicios: async (todos) => (await q1(`SELECT * FROM servicio ${todos ? '' : 'WHERE activo = 1'} ORDER BY nombre`)).map(mapSrv),
    productos: async (todos) => (await q1(`SELECT * FROM producto ${todos ? '' : 'WHERE activo = 1'} ORDER BY nombre`)).map(mapPrd),
    guardarServicio: async (s) => { if (s.id) await q1('UPDATE servicio SET nombre=?,descripcion=?,categoria=?,precio=?,duracion_min=? WHERE id=?', [s.nombre, s.descripcion, s.categoria, s.precio, s.duracionMin, s.id]); else await q1('INSERT INTO servicio (id,nombre,descripcion,categoria,precio,duracion_min) VALUES (?,?,?,?,?,?)', [`srv-${randomUUID()}`, s.nombre, s.descripcion, s.categoria, s.precio, s.duracionMin]); },
    guardarProducto: async (p) => { if (p.id) await q1('UPDATE producto SET nombre=?,descripcion=?,categoria=?,precio=?,stock_minimo=?,codigo_barras=? WHERE id=?', [p.nombre, p.descripcion, p.categoria, p.precio, p.stockMinimo, p.codigoBarras ?? null, p.id]); else await q1('INSERT INTO producto (id,nombre,descripcion,categoria,precio,stock,stock_minimo,codigo_barras) VALUES (?,?,?,?,?,?,?,?)', [`prd-${randomUUID()}`, p.nombre, p.descripcion, p.categoria, p.precio, p.stock ?? 0, p.stockMinimo, p.codigoBarras ?? null]); },
    cambiarActivo: async (tipo, id, activo) => { const tabla = tipo === 'servicio' ? 'servicio' : 'producto'; /* tabla viene de lista blanca, no del usuario */ const r = await pool.query(`UPDATE ${tabla} SET activo = ? WHERE id = ?`, [activo ? 1 : 0, id]); return r[0].affectedRows > 0; },
    servicioPorId: async (id) => { const r = (await q1('SELECT * FROM servicio WHERE id = ? AND activo = 1', [id]))[0]; return r ? mapSrv(r) : null; },
    citasDeUsuario: async (id) => hidratarCitas(await q1('SELECT * FROM cita WHERE id_usuario = ? ORDER BY inicio', [id])),
    citasEntre: async (ini, fin) => hidratarCitas(await q1('SELECT * FROM cita WHERE inicio >= ? AND inicio < ? ORDER BY inicio', [ini, fin])),
    citaPorId: async (id) => (await hidratarCitas(await q1('SELECT * FROM cita WHERE id = ?', [id])))[0] ?? null,
    horariosOcupados: async (ini, fin) => hidratarCitas(await q1("SELECT * FROM cita WHERE estado = 'Confirmada' AND inicio < ? AND fin > ?", [fin, ini])),
    /** Transacción con bloqueo de filas (SELECT … FOR UPDATE): dos reservas simultáneas no pueden ocupar el mismo horario (ALG-06). */
    crearCitaSiLibre: async (c) => {
      const con = await pool.getConnection();
      try {
        await con.beginTransaction();
        const [ocupado] = await con.query("SELECT id FROM cita WHERE estado = 'Confirmada' AND inicio < ? AND fin > ? FOR UPDATE", [c.fin, c.inicio]);
        if (ocupado.length) { await con.rollback(); return null; }
        const id = `cit-${randomUUID()}`;
        await con.query('INSERT INTO cita (id,id_usuario,inicio,fin) VALUES (?,?,?,?)', [id, c.idUsuario, c.inicio, c.fin]);
        for (const s of c.servicios) await con.query('INSERT INTO cita_servicio (id_cita,id_servicio,nombre,duracion_min,costo) VALUES (?,?,?,?,?)', [id, s.idServicio, s.nombre, s.duracionMin, s.costo]);
        await con.commit();
        return { id, estado: 'Confirmada', ...c };
      } catch (e) { await con.rollback(); throw e; } finally { con.release(); }
    },
    guardarConfiguracion: async (p) => { for (const [k, v] of Object.entries(p)) await q1('INSERT INTO configuracion (clave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor = VALUES(valor)', [k, String(v)]); },
    ventasEntre: async (ini, fin) => {
      const vs = await q1('SELECT * FROM venta WHERE fecha >= ? AND fecha < ?', [ini, fin]);
      if (!vs.length) return [];
      const ls = await q1('SELECT * FROM venta_linea WHERE id_venta IN (?)', [vs.map((v) => v.id)]);
      return vs.map((v) => ({ id: v.id, fecha: new Date(v.fecha), idUsuario: v.id_usuario ?? undefined, nombreCliente: v.nombre_cliente ?? undefined, metodoPago: v.metodo_pago, total: Number(v.total), lineas: ls.filter((l) => l.id_venta === v.id).map((l) => ({ tipo: l.tipo, idItem: l.id_item, nombre: l.nombre, cantidad: l.cantidad, precioUnitario: Number(l.precio_unitario) })) }));
    },
    movimientosRecientes: async (n) => (await q1('SELECT * FROM movimiento_inventario ORDER BY fecha DESC LIMIT ?', [n])).map((m) => ({ id: m.id, idProducto: m.id_producto, tipo: m.tipo, cantidad: m.cantidad, motivo: m.motivo, fecha: new Date(m.fecha) })),
    /** Transacción: bloquea los productos implicados (FOR UPDATE), valida y descuenta; todo o nada (ALG-10). */
    registrarVenta: async ({ idUsuario, nombreCliente, metodoPago, lineas }) => {
      const con = await pool.getConnection();
      try {
        await con.beginTransaction();
        const ids = lineas.filter((l) => l.tipo === 'producto').map((l) => l.idItem);
        const [prods] = ids.length ? await con.query('SELECT * FROM producto WHERE id IN (?) FOR UPDATE', [ids]) : [[]];
        const [srvs] = await con.query('SELECT * FROM servicio WHERE activo = 1');
        const productos = prods.map(mapPrd); const servicios = srvs.map(mapSrv);
        const plan = planearVenta(lineas, productos, servicios);
        const id = `vta-${randomUUID()}`;
        await con.query('INSERT INTO venta (id,id_usuario,nombre_cliente,metodo_pago,total) VALUES (?,?,?,?,?)', [id, idUsuario ?? null, nombreCliente ?? null, metodoPago, plan.total]);
        for (const l of plan.lineas) await con.query('INSERT INTO venta_linea (id_venta,tipo,id_item,nombre,cantidad,precio_unitario) VALUES (?,?,?,?,?,?)', [id, l.tipo, l.idItem, l.nombre, l.cantidad, l.precioUnitario]);
        for (const d of plan.descuentos) {
          await con.query('UPDATE producto SET stock = stock - ? WHERE id = ?', [d.cantidad, d.idProducto]);
          await con.query("INSERT INTO movimiento_inventario (id,id_producto,tipo,cantidad,motivo) VALUES (?,?,'salida',?,'Venta')", [`mov-${randomUUID()}`, d.idProducto, d.cantidad]);
        }
        const [act] = ids.length ? await con.query('SELECT * FROM producto WHERE id IN (?)', [ids]) : [[]];
        await con.commit();
        return { venta: { id, fecha: new Date(), idUsuario, nombreCliente, metodoPago, lineas: plan.lineas, total: plan.total }, alertas: act.map(mapPrd).filter((p) => p.stock <= p.stockMinimo) };
      } catch (e) { await con.rollback(); throw e; } finally { con.release(); }
    },
    registrarMovimiento: async (idProducto, tipo, cantidad, motivo) => {
      const con = await pool.getConnection();
      try {
        await con.beginTransaction();
        const [rows] = await con.query('SELECT * FROM producto WHERE id = ? FOR UPDATE', [idProducto]);
        const p = rows[0] ? mapPrd(rows[0]) : null;
        const nuevo = planearMovimiento(p, tipo, cantidad);
        await con.query('UPDATE producto SET stock = ? WHERE id = ?', [nuevo, idProducto]);
        await con.query('INSERT INTO movimiento_inventario (id,id_producto,tipo,cantidad,motivo) VALUES (?,?,?,?,?)', [`mov-${randomUUID()}`, idProducto, tipo, cantidad, motivo]);
        await con.commit();
        return { producto: { ...p, stock: nuevo }, enAlerta: nuevo <= p.stockMinimo };
      } catch (e) { await con.rollback(); throw e; } finally { con.release(); }
    },
    actualizarCita: async (id, p) => { await q1('UPDATE cita SET estado = COALESCE(?, estado), motivo_cancelacion = COALESCE(?, motivo_cancelacion), cancelada_en = COALESCE(?, cancelada_en) WHERE id = ?', [p.estado ?? null, p.motivoCancelacion ?? null, p.canceladaEn ?? null, id]); return true; },
    crearContacto: async (c) => { await q1('INSERT INTO contacto (id,nombre,correo,mensaje) VALUES (?,?,?,?)', [`ctc-${randomUUID()}`, c.nombre, c.correo, c.mensaje]); },
  };
}
