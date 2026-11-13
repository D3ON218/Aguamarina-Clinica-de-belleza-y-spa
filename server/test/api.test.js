import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { crearApp } from '../src/index.js';
import { crearRepoMemoria } from '../src/db/memoria.js';

/** Pruebas de seguridad y de reglas clave contra la API real (repositorio en memoria). */
let servidor, base, adminCookie, clienteCookie;
const ORIGEN = 'http://localhost:8081';
const H = { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch', Origin: ORIGEN };

before(async () => {
  const app = await crearApp(await crearRepoMemoria());
  await new Promise((r) => { servidor = app.listen(0, r); });
  base = `http://127.0.0.1:${servidor.address().port}`;
  // Se inicia sesión de admin UNA vez, antes de la prueba que agota el límite de intentos de login.
  adminCookie = cookieDe(await pedir('/auth/login', { metodo: 'POST', cuerpo: { correo: 'admin@aguamarina.mx', password: 'Admin1234', rol: 'admin' } }));
  clienteCookie = cookieDe(await pedir('/auth/register', { metodo: 'POST', cuerpo: { nombre: 'Rol', apellido: 'Prueba', correo: 'rol@x.com', password: 'Prueba123', historial: { alergias: 'N', lesionesODolores: 'N', padecimientosCronicos: 'N' } } }));
});
after(() => servidor.close());

const pedir = (ruta, { metodo = 'GET', cuerpo, cookie, cabeceras = {} } = {}) =>
  fetch(base + ruta, { method: metodo, headers: { ...H, ...(cookie ? { Cookie: cookie } : {}), ...cabeceras }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
const cookieDe = (r) => r.headers.get('set-cookie')?.split(';')[0];

test('cabeceras de seguridad presentes y sin X-Powered-By', async () => {
  const r = await pedir('/health');
  assert.equal(r.headers.get('x-powered-by'), null);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.match(r.headers.get('content-security-policy'), /default-src 'none'/);
});

test('CORS: origen no autorizado es rechazado', async () => {
  const r = await pedir('/health', { cabeceras: { Origin: 'https://malo.example' } });
  assert.equal(r.status, 403);
});

test('CSRF: mutación sin cabecera X-Requested-With → 403', async () => {
  const r = await fetch(base + '/auth/logout', { method: 'POST', headers: { Origin: ORIGEN } });
  assert.equal(r.status, 403);
});

test('login: cookie HttpOnly + SameSite=Strict, sin token en el cuerpo', async () => {
  const r = await pedir('/auth/login', { metodo: 'POST', cuerpo: { correo: 'admin@aguamarina.mx', password: 'Admin1234', rol: 'admin' } });
  assert.equal(r.status, 200);
  const c = r.headers.get('set-cookie');
  assert.match(c, /HttpOnly/i); assert.match(c, /SameSite=Strict/i);
  assert.equal((await r.json()).token, undefined);
});

test('login: credenciales malas → mensaje genérico 401', async () => {
  const r = await pedir('/auth/login', { metodo: 'POST', cuerpo: { correo: 'noexiste@x.com', password: 'x', rol: 'cliente' } });
  assert.equal(r.status, 401);
});

test('RBAC: cliente no accede a rutas de admin; sin sesión → 401', async () => {
  const reg = await pedir('/auth/register', { metodo: 'POST', cuerpo: { nombre: 'Luz', apellido: 'Prueba', correo: 'luz@ejemplo.com', password: 'Prueba123', rol: 'admin', historial: { alergias: 'Ninguna', lesionesODolores: 'Ninguna', padecimientosCronicos: 'Ninguna' } } });
  assert.equal(reg.status, 201);
  const cookie = cookieDe(reg);
  assert.equal((await reg.json()).usuario.rol, 'cliente', 'el rol enviado por el cliente se ignora');
  assert.equal((await pedir('/citas/expediente/usr-admin', { cookie })).status, 403);
  assert.equal((await pedir('/citas/expediente/usr-admin')).status, 401);
});

test('agendar: horario ocupado → 409 con alternativos', async () => {
  const mk = async (correo) => cookieDe(await pedir('/auth/register', { metodo: 'POST', cuerpo: { nombre: 'Ana', apellido: 'Test', correo, password: 'Prueba123', historial: { alergias: 'N', lesionesODolores: 'N', padecimientosCronicos: 'N' } } }));
  const dia = new Date(Date.now() + 3 * 86_400_000); const clave = `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`;
  const cuerpo = { dia: clave, hora: '12:00', servicios: ['srv-limpieza'] };
  assert.equal((await pedir('/citas', { metodo: 'POST', cuerpo, cookie: await mk('a1@x.com') })).status, 201);
  const r = await pedir('/citas', { metodo: 'POST', cuerpo, cookie: await mk('a2@x.com') });
  assert.equal(r.status, 409);
  assert.ok(Array.isArray((await r.json()).alternativos));
});

test('validación: entradas malformadas → 400; JSON enorme → 413', async () => {
  assert.equal((await pedir('/contacto', { metodo: 'POST', cuerpo: { nombre: 'a', correo: 'no-correo', mensaje: 'corto' } })).status, 400);
  assert.equal((await pedir('/contacto', { metodo: 'POST', cuerpo: { nombre: 'x'.repeat(40_000) } })).status, 413);
});

test('rate limit de login: tras 10 intentos → 429', async () => {
  let ultimo;
  for (let i = 0; i < 12; i++) ultimo = await pedir('/auth/login', { metodo: 'POST', cuerpo: { correo: 'a@b.com', password: 'mala1234', rol: 'cliente' } });
  assert.equal(ultimo.status, 429);
});

// ───── Módulos de negocio (ventas, inventario, reportes, configuración) ─────
const admin = async () => adminCookie;


test('ventas: una línea sin existencias rechaza TODA la venta (rollback) y el total sale del servidor', async () => {
  const cookie = await admin();
  const antes = (await (await pedir('/inventario', { cookie })).json()).productos.find((p) => p.id === 'prd-crema').stock;
  const mala = await pedir('/ventas', { metodo: 'POST', cookie, cuerpo: { metodoPago: 'Efectivo', lineas: [{ tipo: 'producto', idItem: 'prd-crema', cantidad: 1 }, { tipo: 'producto', idItem: 'prd-mascarilla', cantidad: 99 }] } });
  assert.equal(mala.status, 409);
  assert.equal((await (await pedir('/inventario', { cookie })).json()).productos.find((p) => p.id === 'prd-crema').stock, antes);
  const ok = await pedir('/ventas', { metodo: 'POST', cookie, cuerpo: { metodoPago: 'Efectivo', total: 1, lineas: [{ tipo: 'producto', idItem: 'prd-mascarilla', cantidad: 1, precioUnitario: 0 }] } });
  const j = await ok.json();
  assert.equal(ok.status, 201);
  assert.equal(j.venta.total, 95, 'el precio y el total los calcula el servidor, no el cliente');
  assert.ok(j.alertas.some((p) => p.id === 'prd-mascarilla'));
});

test('inventario: stock nunca negativo; ventas/inventario/reportes exigen admin', async () => {
  const cookie = await admin();
  assert.equal((await pedir('/inventario/movimientos', { metodo: 'POST', cookie, cuerpo: { idProducto: 'prd-mascarilla', tipo: 'salida', cantidad: 500, motivo: 'x' } })).status, 409);
  const cli = clienteCookie;
  for (const [m, ruta] of [['GET', '/inventario'], ['POST', '/ventas'], ['GET', '/reportes/dashboard?desde=2026-01-01&hasta=2026-02-01']]) assert.equal((await pedir(ruta, { metodo: m, cookie: cli, cuerpo: m === 'POST' ? {} : undefined })).status, 403, ruta);
  assert.equal((await pedir('/ventas', { metodo: 'POST', cuerpo: {} })).status, 401);
});

test('dashboard: estructura y validación de fechas', async () => {
  const cookie = await admin();
  const d = await (await pedir('/reportes/dashboard?desde=2026-01-01&hasta=2026-12-31&comparar=anio', { cookie })).json();
  assert.equal(d.ultimos12.length, 12); assert.ok(d.comparado && d.serie.length > 0);
  assert.equal((await pedir('/reportes/dashboard?desde=2026-12-01&hasta=2026-01-01', { cookie })).status, 400);
});

test('catálogo: el público no ve bajas lógicas ni `?todos=1`; el admin sí; editar no cambia el stock', async () => {
  const cookie = await admin();
  await pedir('/catalogo/producto/prd-crema/activo', { metodo: 'PATCH', cookie, cuerpo: { activo: false } });
  assert.ok(!(await (await pedir('/catalogo?todos=1')).json()).productos.some((p) => p.id === 'prd-crema'));
  assert.ok((await (await pedir('/catalogo?todos=1', { cookie })).json()).productos.some((p) => p.id === 'prd-crema'));
  const stock = (await (await pedir('/catalogo?todos=1', { cookie })).json()).productos.find((p) => p.id === 'prd-crema').stock;
  await pedir('/catalogo/productos', { metodo: 'POST', cookie, cuerpo: { id: 'prd-crema', nombre: 'Crema', descripcion: 'x', categoria: 'Cuidado facial', precio: 200, stock: 9999, stockMinimo: 3 } });
  assert.equal((await (await pedir('/catalogo?todos=1', { cookie })).json()).productos.find((p) => p.id === 'prd-crema').stock, stock);
});

test('configuración: validación (apertura < cierre) y solo admin escribe', async () => {
  const cookie = await admin();
  assert.equal((await pedir('/configuracion', { metodo: 'PUT', cookie, cuerpo: { horaApertura: 20, horaCierre: 10 } })).status, 400);
  assert.equal((await pedir('/configuracion', { metodo: 'PUT', cookie, cuerpo: { margenCancelacionHoras: 12 } })).status, 204);
  assert.equal((await (await pedir('/configuracion', { cookie })).json()).margenCancelacionHoras, 12);
});
