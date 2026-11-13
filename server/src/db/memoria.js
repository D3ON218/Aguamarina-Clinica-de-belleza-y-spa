import { randomUUID } from 'node:crypto';

import { hashPassword } from '../auth.js';
import { config } from '../config.js';
import { planearMovimiento, planearVenta } from '../ventas.js';

/**
 * Repositorio EN MEMORIA (solo desarrollo/pruebas). Implementa EXACTAMENTE la misma
 * interfaz que db/mysql.js; las rutas no saben cuál usan. Al reiniciar se pierde todo.
 */
export async function crearRepoMemoria() {
  const usuarios = [], servicios = [], productos = [], citas = [], contactos = [], ventas = [], movimientos = [];
  const cfg = { horaApertura: 10, horaCierre: 19, pasoMin: 30, margenCancelacionHoras: 24, diasVentana: 60 };

  if (config.adminEmail && config.adminPassword) {
    usuarios.push({ id: 'usr-admin', nombre: 'Administradora', apellido: 'Agua Marina', correo: config.adminEmail.toLowerCase(), passwordHash: await hashPassword(config.adminPassword), rol: 'admin', activo: true });
  }
  // Semillas SOLO de desarrollo (en producción la base MySQL es la fuente).
  servicios.push({ id: 'srv-limpieza', nombre: 'Limpieza facial profunda', descripcion: 'Limpieza profunda con vapor.', categoria: 'Facial', precio: 650, duracionMin: 90, activo: true });
  servicios.push({ id: 'srv-lifting', nombre: 'Facial lifting con mascarilla de oro', descripcion: 'Luminosidad y firmeza visible.', categoria: 'Facial', precio: 1100, duracionMin: 90, activo: true });
  productos.push({ id: 'prd-crema', nombre: 'Crema hidratante 50 ml', descripcion: 'Uso diario.', categoria: 'Cuidado facial', precio: 180, stock: 12, stockMinimo: 3, codigoBarras: '7501234567890', activo: true });
  productos.push({ id: 'prd-mascarilla', nombre: 'Mascarilla de arcilla', descripcion: 'Purificante.', categoria: 'Cuidado facial', precio: 95, stock: 3, stockMinimo: 3, codigoBarras: '7501234567891', activo: true });

  return {
    tipo: 'memoria',
    configuracion: async () => ({ ...cfg }),
    guardarConfiguracion: async (p) => { Object.assign(cfg, p); },
    ventasEntre: async (ini, fin) => ventas.filter((v) => v.fecha >= ini && v.fecha < fin),
    movimientosRecientes: async (n) => [...movimientos].sort((a, b) => b.fecha - a.fecha).slice(0, n),
    /** Atómico: se planea (valida todo) y luego se aplica sin awaits intermedios. */
    registrarVenta: async ({ idUsuario, nombreCliente, metodoPago, lineas }) => {
      const plan = planearVenta(lineas, productos, servicios);
      plan.descuentos.forEach((d) => { const p = productos.find((x) => x.id === d.idProducto); p.stock -= d.cantidad; movimientos.push({ id: `mov-${randomUUID()}`, idProducto: p.id, tipo: 'salida', cantidad: d.cantidad, motivo: 'Venta', fecha: new Date() }); });
      const venta = { id: `vta-${randomUUID()}`, fecha: new Date(), idUsuario, nombreCliente, metodoPago, lineas: plan.lineas, total: plan.total };
      ventas.push(venta);
      return { venta, alertas: plan.descuentos.map((d) => productos.find((p) => p.id === d.idProducto)).filter((p) => p.stock <= p.stockMinimo) };
    },
    registrarMovimiento: async (idProducto, tipo, cantidad, motivo) => {
      const p = productos.find((x) => x.id === idProducto);
      p && (p.stock = planearMovimiento(p, tipo, cantidad));
      if (!p) planearMovimiento(null, tipo, cantidad);
      movimientos.push({ id: `mov-${randomUUID()}`, idProducto, tipo, cantidad, motivo, fecha: new Date() });
      return { producto: p, enAlerta: p.stock <= p.stockMinimo };
    },
    usuarioPorCorreo: async (c) => usuarios.find((u) => u.correo === c) ?? null,
    usuarioPorId: async (id) => usuarios.find((u) => u.id === id) ?? null,
    crearUsuario: async (u) => { const n = { id: `usr-${randomUUID()}`, activo: true, ...u }; usuarios.push(n); return n; },
    servicios: async (todos) => servicios.filter((s) => todos || s.activo),
    productos: async (todos) => productos.filter((p) => todos || p.activo),
    guardarServicio: async (s) => { const i = servicios.findIndex((x) => x.id === s.id); if (i >= 0) servicios[i] = { ...servicios[i], ...s }; else servicios.push({ id: `srv-${randomUUID()}`, activo: true, ...s }); },
    guardarProducto: async (p) => { const i = productos.findIndex((x) => x.id === p.id); if (i >= 0) { const { stock: _ignorado, ...resto } = p; productos[i] = { ...productos[i], ...resto }; } else { const n = { id: `prd-${randomUUID()}`, activo: true, ...p }; productos.push(n); movimientos.push({ id: `mov-${randomUUID()}`, idProducto: n.id, tipo: 'entrada', cantidad: n.stock ?? 0, motivo: 'Existencia inicial', fecha: new Date() }); } },
    cambiarActivo: async (tipo, id, activo) => { const l = tipo === 'servicio' ? servicios : productos; const e = l.find((x) => x.id === id); if (e) e.activo = activo; return Boolean(e); },
    servicioPorId: async (id) => servicios.find((s) => s.id === id && s.activo) ?? null,
    citasDeUsuario: async (id) => citas.filter((c) => c.idUsuario === id).sort((a, b) => a.inicio - b.inicio),
    citasEntre: async (ini, fin) => citas.filter((c) => c.inicio >= ini && c.inicio < fin).sort((a, b) => a.inicio - b.inicio),
    citaPorId: async (id) => citas.find((c) => c.id === id) ?? null,
    /** Atómico: comprueba traslape e inserta sin await intermedio (en MySQL: transacción + FOR UPDATE). */
    crearCitaSiLibre: async (cita) => {
      if (citas.some((c) => c.estado === 'Confirmada' && c.inicio < cita.fin && c.fin > cita.inicio)) return null;
      const n = { id: `cit-${randomUUID()}`, estado: 'Confirmada', creadaEn: new Date(), ...cita }; citas.push(n); return n;
    },
    horariosOcupados: async (ini, fin) => citas.filter((c) => c.estado === 'Confirmada' && c.inicio < fin && c.fin > ini),
    actualizarCita: async (id, parche) => { const c = citas.find((x) => x.id === id); if (c) Object.assign(c, parche); return c ?? null; },
    crearContacto: async (c) => { contactos.push({ id: `ctc-${randomUUID()}`, fecha: new Date(), ...c }); },
  };
}
