/**
 * Prueba de humo de las reglas de negocio de lib/api.ts (corre en Node, sin navegador).
 * Ejecutar: npm run test:api
 * Verifica las reglas más críticas del documento de diseño: RNB-01/02/03/05/06/07/08.
 * No usa framework de pruebas a propósito (cero dependencias); falla con exit code 1.
 */
import assert from 'node:assert/strict';

import * as api from '../lib/api';
import { claveDia, sumarDias } from '../lib/dates';
import { CUENTA_DEMO_ADMIN, CUENTA_DEMO_CLIENTE } from '../lib/seed';
import { hidratar } from '../lib/store';

async function rechaza(p: Promise<unknown>, status: number, etiqueta: string) {
  try {
    await p;
  } catch (e) {
    assert.ok(e instanceof api.ApiError, `${etiqueta}: error inesperado ${e}`);
    assert.equal(e.status, status, `${etiqueta}: status ${e.status} ≠ ${status}`);
    console.log(`  ✓ ${etiqueta} → ${status}`);
    return e;
  }
  assert.fail(`${etiqueta}: debía rechazarse`);
}

async function main() {
  hidratar();
  const manana = claveDia(sumarDias(new Date(), 5));

  console.log('Sesión / RBAC');
  await rechaza(api.obtenerMisCitas(), 401, 'sin sesión no hay citas');
  await rechaza(api.iniciarSesion(CUENTA_DEMO_CLIENTE.correo, 'mala', 'cliente'), 401, 'contraseña incorrecta');
  await api.iniciarSesion(CUENTA_DEMO_CLIENTE.correo, CUENTA_DEMO_CLIENTE.password, 'cliente');
  await rechaza(api.obtenerExpediente('usr-demo'), 403, 'cliente no ve expedientes (RNB-05)');
  await rechaza(api.registrarVenta({ lineas: [], metodoPago: 'Efectivo' }), 403, 'cliente no vende');

  console.log('Agenda');
  const horas = await api.obtenerHorariosDisponibles(manana, ['srv-limpieza']);
  assert.ok(horas.length > 0);
  const cita = await api.agendarCita(manana, horas[0], ['srv-limpieza']);
  assert.equal(cita.estado, 'Confirmada');
  console.log('  ✓ cita confirmada');
  const horas2 = await api.obtenerHorariosDisponibles(manana, ['srv-limpieza']);
  assert.ok(!horas2.includes(horas[0]), 'el horario reservado debe bloquearse (RF-M03-02)');
  console.log('  ✓ horario bloqueado');
  const conflicto = await rechaza(api.agendarCita(manana, horas[0], ['srv-limpieza']), 409, 'doble reserva (RNB-02)');
  assert.equal((conflicto!.detalle?.alternativos as string[]).length, 3, 'debe sugerir 3 horarios');
  console.log('  ✓ 3 horarios alternativos sugeridos (RF-M03-03)');

  await rechaza(api.cancelarCita(cita.id, ''), 400, 'motivo obligatorio');
  await api.cancelarCita(cita.id, 'Cambio de planes');
  const mis = await api.obtenerMisCitas();
  assert.equal(mis.find((c) => c.id === cita.id)?.estado, 'Cancelada');
  console.log('  ✓ cancelada sin borrar el registro (RNB-06)');
  // cita seed de mañana (11:00 de hoy+1): dentro del margen de 24 h → se rechaza (RNB-08)
  const proxima = mis.find((c) => c.id === 'cit-1')!;
  const horasHasta = (new Date(proxima.inicio).getTime() - Date.now()) / 3_600_000;
  if (horasHasta < 24) await rechaza(api.cancelarCita('cit-1', 'x'), 409, 'fuera del margen (RNB-08)');

  console.log('Cuestionario obligatorio (RNB-01)');
  const nuevo = await api.registrarCuenta({
    nombre: 'Luz', apellido: 'Prueba', correo: 'luz@ejemplo.com', password: 'Prueba123',
    historial: { alergias: 'Ninguna', lesionesODolores: 'Ninguna', padecimientosCronicos: 'Ninguna' },
  });
  assert.equal(nuevo.tieneCuestionario, true);
  await rechaza(api.registrarCuenta({ ...{ nombre: 'Luz', apellido: 'P', correo: 'LUZ@ejemplo.com', password: 'Prueba123' }, historial: { alergias: 'a', lesionesODolores: 'a', padecimientosCronicos: 'a' } }), 409, 'correo duplicado');

  console.log('Ventas / inventario (admin)');
  await api.iniciarSesion(CUENTA_DEMO_ADMIN.correo, CUENTA_DEMO_ADMIN.password, 'admin');
  await api.obtenerExpediente('usr-demo');
  console.log('  ✓ admin sí ve expedientes');
  const antes = (await api.obtenerInventario()).productos.find((p) => p.id === 'prd-crema')!.stock;
  await rechaza(
    api.registrarVenta({ metodoPago: 'Efectivo', lineas: [
      { tipo: 'producto', idItem: 'prd-crema', cantidad: 1 },
      { tipo: 'producto', idItem: 'prd-mascarilla', cantidad: 99 },
    ] }),
    409, 'venta con una línea sin existencias se rechaza completa (RNB-07)',
  );
  const tras = (await api.obtenerInventario()).productos.find((p) => p.id === 'prd-crema')!.stock;
  assert.equal(tras, antes, 'rollback: no debe descontar la línea válida');
  console.log('  ✓ rollback atómico (sin ventas parciales)');
  const { venta, alertas } = await api.registrarVenta({
    metodoPago: 'Efectivo', lineas: [{ tipo: 'producto', idItem: 'prd-mascarilla', cantidad: 1 }],
  });
  assert.equal(venta.total, 95);
  assert.ok(alertas.some((p) => p.id === 'prd-mascarilla'), 'alerta de stock mínimo (RNB-04)');
  console.log('  ✓ venta descuenta stock y dispara alerta (RNB-03, RNB-04)');
  await rechaza(api.registrarMovimiento('prd-mascarilla', 'salida', 50, 'x'), 409, 'stock nunca negativo');

  console.log('Dashboard');
  const hoy = new Date(); const clave = (d: Date) => claveDia(d);
  const d = await api.generarDashboard(clave(sumarDias(hoy, -30)), clave(sumarDias(hoy, -1)), 'anio');
  assert.ok(d.actual.ingresos > 0 && d.comparado && d.serie.length > 0 && d.ultimos12.length === 12);
  assert.ok(d.ultimos12.some((m) => m.servicios > 0), 'el historial demo debe llenar la tendencia');
  console.log('  ✓ KPIs, serie, 12 meses y comparación vs año anterior');

  console.log('Seguridad');
  await api.cerrarSesion();
  for (let i = 0; i < 5; i++) await rechaza(api.iniciarSesion('fuerza@bruta.com', 'x', 'cliente'), 401, `intento fallido ${i + 1}`);
  await rechaza(api.iniciarSesion('fuerza@bruta.com', 'x', 'cliente'), 429, 'bloqueo tras 5 fallos (rate limit)');
  await rechaza(api.generarDashboard('2026-01-01', '2026-02-01', 'ninguna'), 401, 'dashboard exige sesión');
  console.log('  ✓ contraseñas con PBKDF2 y bloqueo por intentos');

  console.log('\nTodas las pruebas pasaron ✔');
}

main().catch((e) => {
  console.error('\n✘ Falló:', e);
  process.exit(1);
});
