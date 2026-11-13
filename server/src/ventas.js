import { ErrorHttp } from './errores.js';

/**
 * Lógica PURA de ventas e inventario, compartida por los dos repositorios (memoria y MySQL)
 * para que las reglas sean idénticas sin importar dónde se guarde. Los repositorios solo
 * cargan datos (en MySQL, dentro de una transacción con bloqueo de filas) y aplican el plan.
 *
 *  - RNB-03 descuento automático · RNB-07 / RF-M04-04 sin existencias no se vende.
 *  - ATÓMICO: si UNA línea falla se lanza error ANTES de tocar nada (sin ventas parciales).
 *  - Los PRECIOS siempre salen de la base, nunca de lo que mande el cliente.
 */
export function planearVenta(lineas, productos, servicios) {
  if (!Array.isArray(lineas) || !lineas.length || lineas.length > 50) throw new ErrorHttp(400, 'Agrega al menos un artículo a la venta.');
  // Une líneas repetidas del mismo artículo para validar la existencia TOTAL pedida.
  const acumulado = new Map();
  for (const l of lineas) {
    if (!['producto', 'servicio'].includes(l.tipo) || !Number.isInteger(l.cantidad) || l.cantidad <= 0 || l.cantidad > 1000) throw new ErrorHttp(400, 'La cantidad debe ser un entero mayor a 0.');
    const k = `${l.tipo}:${l.idItem}`;
    acumulado.set(k, { ...l, cantidad: (acumulado.get(k)?.cantidad ?? 0) + l.cantidad });
  }
  const resueltas = []; const descuentos = [];
  for (const l of acumulado.values()) {
    if (l.tipo === 'producto') {
      const p = productos.find((x) => x.id === l.idItem && x.activo);
      if (!p) throw new ErrorHttp(404, 'Producto no encontrado.');
      if (p.stock <= 0 || l.cantidad > p.stock) throw new ErrorHttp(409, `Sin existencias suficientes de "${p.nombre}" (disponibles: ${p.stock}).`, { idProducto: p.id });
      resueltas.push({ tipo: 'producto', idItem: p.id, nombre: p.nombre, cantidad: l.cantidad, precioUnitario: p.precio });
      descuentos.push({ idProducto: p.id, cantidad: l.cantidad });
    } else {
      const s = servicios.find((x) => x.id === l.idItem && x.activo);
      if (!s) throw new ErrorHttp(404, 'Servicio no encontrado.');
      resueltas.push({ tipo: 'servicio', idItem: s.id, nombre: s.nombre, cantidad: l.cantidad, precioUnitario: s.precio });
    }
  }
  return { lineas: resueltas, descuentos, total: resueltas.reduce((a, l) => a + l.cantidad * l.precioUnitario, 0) };
}

/** ALG-11: ningún movimiento deja el stock en negativo. "ajuste" fija la existencia al conteo físico. */
export function planearMovimiento(producto, tipo, cantidad) {
  if (!producto) throw new ErrorHttp(404, 'Producto no encontrado.');
  if (!['entrada', 'salida', 'ajuste'].includes(tipo)) throw new ErrorHttp(400, 'Tipo de movimiento inválido.');
  if (!Number.isInteger(cantidad) || cantidad < 0 || cantidad > 1_000_000 || (tipo !== 'ajuste' && cantidad === 0)) throw new ErrorHttp(400, 'La cantidad debe ser un entero válido.', { campo: 'cantidad' });
  const nuevo = tipo === 'entrada' ? producto.stock + cantidad : tipo === 'salida' ? producto.stock - cantidad : cantidad;
  if (nuevo < 0) throw new ErrorHttp(409, 'El movimiento dejaría el stock en negativo.', { campo: 'cantidad' });
  return nuevo;
}
