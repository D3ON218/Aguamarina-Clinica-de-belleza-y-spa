/**
 * Dashboard de negocio (CU-07 ampliado). Misma lógica que `generarDashboard` de
 * ../lib/api.ts (modo demostración del front): si cambias una, cambia la otra.
 * Recibe datos ya cargados (citas y ventas del rango necesario) y solo calcula.
 */
const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIA_MS = 86_400_000;
const pad = (n) => String(n).padStart(2, '0');
export const claveDia = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const desdeClave = (c) => { const [y, m, d] = c.split('-').map(Number); return new Date(y, m - 1, d); };
const sumarDias = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };

/** Rango de datos que hay que cargar para armar el dashboard. */
export function rangoNecesario(desde, hasta, comparar) {
  const ini = desdeClave(desde); const fin = sumarDias(desdeClave(hasta), 1);
  const dias = Math.round((fin - ini) / DIA_MS);
  let cIni = null; let cFin = null;
  if (comparar === 'anterior') { cFin = ini; cIni = sumarDias(ini, -dias); }
  if (comparar === 'anio') { cIni = new Date(ini); cIni.setFullYear(cIni.getFullYear() - 1); cFin = new Date(fin); cFin.setFullYear(cFin.getFullYear() - 1); }
  const f = desdeClave(hasta);
  const inicio12 = new Date(f.getFullYear(), f.getMonth() - 11, 1);
  const todos = [ini, inicio12, ...(cIni ? [cIni] : [])];
  return { ini, fin, cIni, cFin, dias, desdeDatos: new Date(Math.min(...todos)), hastaDatos: new Date(Math.max(fin, cFin ?? fin)) };
}

export function calcularDashboard({ desde, hasta, comparar, citas, ventas, servicios, productos }) {
  const { ini, fin, cIni, cFin, dias } = rangoNecesario(desde, hasta, comparar);
  const lineaMonto = (l) => l.cantidad * l.precioUnitario;
  const catDe = (l) => (l.tipo === 'producto' ? productos.find((p) => p.id === l.idItem)?.categoria : servicios.find((s) => s.id === l.idItem)?.categoria) ?? 'Otros';
  const dentro = (d, a, b) => { const x = new Date(d); return x >= a && x < b; };

  const periodo = (a, b) => {
    const cs = citas.filter((c) => dentro(c.inicio, a, b));
    const fin_ = cs.filter((c) => c.estado === 'Finalizada');
    const vs = ventas.filter((v) => dentro(v.fecha, a, b));
    const serv = fin_.reduce((s, c) => s + c.servicios.reduce((t, x) => t + x.costo, 0), 0) + vs.reduce((s, v) => s + v.lineas.filter((l) => l.tipo === 'servicio').reduce((t, l) => t + lineaMonto(l), 0), 0);
    const prod = vs.reduce((s, v) => s + v.lineas.filter((l) => l.tipo === 'producto').reduce((t, l) => t + lineaMonto(l), 0), 0);
    const ops = fin_.length + vs.length; const canc = cs.filter((c) => c.estado === 'Cancelada').length;
    return { cs, fin_, vs, m: { ingresos: serv + prod, ingresosServicios: serv, ingresosProductos: prod, citas: cs.length, finalizadas: fin_.length, canceladas: canc, noShow: cs.filter((c) => c.estado === 'NoShow').length, tasaCancelacion: cs.length ? canc / cs.length : 0, ticketPromedio: ops ? (serv + prod) / ops : 0, clientesUnicos: new Set(cs.map((c) => c.idUsuario)).size } };
  };
  const A = periodo(ini, fin); const C = cIni ? periodo(cIni, cFin) : null;

  const ingresos = (a, b) => {
    const o = [];
    citas.forEach((c) => { if (c.estado === 'Finalizada' && dentro(c.inicio, a, b)) o.push({ f: new Date(c.inicio), m: c.servicios.reduce((t, x) => t + x.costo, 0), t: 'servicio' }); });
    ventas.forEach((v) => { if (dentro(v.fecha, a, b)) v.lineas.forEach((l) => o.push({ f: new Date(v.fecha), m: lineaMonto(l), t: l.tipo })); });
    return o;
  };
  const gran = dias <= 45 ? 'día' : dias <= 200 ? 'semana' : 'mes';
  const cubeta = (d, base) => gran === 'día' ? Math.floor((d - base) / DIA_MS) : gran === 'semana' ? Math.floor((d - base) / (7 * DIA_MS)) : (d.getFullYear() - base.getFullYear()) * 12 + d.getMonth() - base.getMonth();
  const n = gran === 'día' ? dias : gran === 'semana' ? Math.ceil(dias / 7) : cubeta(sumarDias(fin, -1), ini) + 1;
  const act = Array(n).fill(0); const cmp = Array(n).fill(0);
  ingresos(ini, fin).forEach((x) => { const k = cubeta(x.f, ini); if (k >= 0 && k < n) act[k] += x.m; });
  if (cIni) ingresos(cIni, cFin).forEach((x) => { const k = cubeta(x.f, cIni); if (k >= 0 && k < n) cmp[k] += x.m; });
  const etiqueta = (k) => { if (gran === 'mes') { const d = new Date(ini.getFullYear(), ini.getMonth() + k, 1); return `${MESES[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`; } const d = sumarDias(ini, gran === 'día' ? k : k * 7); return `${d.getDate()} ${MESES[d.getMonth()]}`; };

  const f = desdeClave(hasta);
  const ultimos12 = Array.from({ length: 12 }, (_, i) => {
    const m0 = new Date(f.getFullYear(), f.getMonth() - (11 - i), 1); const m1 = new Date(m0.getFullYear(), m0.getMonth() + 1, 1);
    const mv = ingresos(m0, m1);
    return { mes: `${MESES[m0.getMonth()]} ${String(m0.getFullYear()).slice(2)}`, servicios: mv.filter((x) => x.t === 'servicio').reduce((a, x) => a + x.m, 0), productos: mv.filter((x) => x.t === 'producto').reduce((a, x) => a + x.m, 0) };
  });

  const cat = new Map(); const srv = new Map(); const prd = new Map();
  const acum = (mapa, k, cant, monto) => { const t = mapa.get(k) ?? { cantidad: 0, ingresos: 0 }; t.cantidad += cant; t.ingresos += monto; mapa.set(k, t); };
  A.fin_.forEach((c) => c.servicios.forEach((x) => { const k = servicios.find((q) => q.id === x.idServicio)?.categoria ?? 'Otros'; cat.set(k, (cat.get(k) ?? 0) + x.costo); acum(srv, x.nombre, 1, x.costo); }));
  A.vs.forEach((v) => v.lineas.forEach((l) => { cat.set(catDe(l), (cat.get(catDe(l)) ?? 0) + lineaMonto(l)); if (l.tipo === 'producto') acum(prd, l.nombre, l.cantidad, lineaMonto(l)); }));
  const top = (m) => [...m.entries()].map(([nombre, v]) => ({ nombre, ...v })).sort((a, b) => b.ingresos - a.ingresos).slice(0, 5);
  const porDia = (cs) => { const r = Array(7).fill(0); cs.forEach((c) => { r[new Date(c.inicio).getDay()] += 1; }); return r; };
  const dA = porDia(A.cs); const dC = C ? porDia(C.cs) : Array(7).fill(0);
  const motivos = new Map();
  A.cs.filter((c) => c.estado === 'Cancelada').forEach((c) => { const k = c.motivoCancelacion ?? 'Sin motivo'; motivos.set(k, (motivos.get(k) ?? 0) + 1); });

  return {
    rango: { desde, hasta, comparadoDesde: cIni ? claveDia(cIni) : undefined, comparadoHasta: cFin ? claveDia(sumarDias(cFin, -1)) : undefined },
    actual: A.m, comparado: C?.m ?? null, granularidad: gran,
    serie: act.map((v, k) => ({ etiqueta: etiqueta(k), actual: v, comparado: cmp[k] })), ultimos12,
    porCategoria: [...cat.entries()].map(([categoria, ingresos]) => ({ categoria, ingresos })).sort((a, b) => b.ingresos - a.ingresos),
    topServicios: top(srv), topProductos: top(prd),
    citasPorDiaSemana: [1, 2, 3, 4, 5, 6, 0].map((d) => ({ dia: DIAS[d], actual: dA[d], comparado: dC[d] })),
    motivosCancelacion: [...motivos.entries()].map(([motivo, cantidad]) => ({ motivo, cantidad })).sort((a, b) => b.cantidad - a.cantidad),
  };
}
