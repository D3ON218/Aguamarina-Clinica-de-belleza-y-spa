import { Router } from 'express';

import { limiteContacto } from '../security.js';
import { correo, texto } from '../validate.js';

export function rutasContacto(repo) {
  const r = Router();
  r.post('/', limiteContacto, async (req, res) => {
    if (req.body?.trampa) return res.status(204).end(); // honeypot: los bots lo llenan; se responde "ok" sin guardar
    await repo.crearContacto({ nombre: texto(req.body?.nombre, 'nombre', { max: 80 }), correo: correo(req.body?.correo), mensaje: texto(req.body?.mensaje, 'mensaje', { min: 10, max: 1000 }) });
    res.status(204).end();
  });
  return r;
}
