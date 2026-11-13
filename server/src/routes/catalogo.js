import { Router } from 'express';

import { exigirRol } from '../auth.js';
import { entero, id, texto } from '../validate.js';

export function rutasCatalogo(repo) {
  const r = Router();
  const admin = exigirRol('admin');

  // RF-M02-01 / RF-M02-03: público; bajas lógicas ocultas; stock 0 = agotado.
  r.get('/', async (req, res) => {
    // `?todos=1` (incluye bajas lógicas) solo para la administradora.
    const todos = req.query.todos === '1' && req.auth?.rol === 'admin';
    const [servicios, productos] = await Promise.all([repo.servicios(todos), repo.productos(todos)]);
    res.json({ servicios, productos: productos.map((p) => ({ ...p, agotado: p.stock <= 0 })) });
  });

  const base = (b) => ({ nombre: texto(b.nombre, 'nombre', { max: 100 }), descripcion: texto(b.descripcion ?? '-', 'descripcion', { min: 1, max: 1000 }), categoria: texto(b.categoria, 'categoria', { max: 60 }), precio: Number(b.precio) });
  const precioOk = (n) => { if (!(n >= 0) || n > 1_000_000) { const e = new Error('Precio inválido'); e.status = 400; throw e; } };

  r.post('/servicios', admin, async (req, res) => {
    const s = { ...base(req.body), duracionMin: entero(req.body.duracionMin, 'duracionMin', { min: 1, max: 1440 }), id: req.body.id ? id(req.body.id) : undefined };
    precioOk(s.precio); await repo.guardarServicio(s); res.status(204).end();
  });
  r.post('/productos', admin, async (req, res) => {
    const b = req.body;
    const p = { ...base(b), stock: entero(b.stock ?? 0, 'stock'), stockMinimo: entero(b.stockMinimo ?? 0, 'stockMinimo'), codigoBarras: b.codigoBarras ? texto(b.codigoBarras, 'codigoBarras', { max: 50 }) : undefined, id: b.id ? id(b.id) : undefined };
    precioOk(p.precio); await repo.guardarProducto(p); res.status(204).end();
  });
  r.patch('/:tipo/:id/activo', admin, async (req, res) => {
    if (!['servicio', 'producto'].includes(req.params.tipo)) return res.status(400).json({ error: 'Tipo inválido.' });
    const ok = await repo.cambiarActivo(req.params.tipo, id(req.params.id), Boolean(req.body?.activo));
    ok ? res.status(204).end() : res.status(404).json({ error: 'Elemento no encontrado.' });
  });
  return r;
}
