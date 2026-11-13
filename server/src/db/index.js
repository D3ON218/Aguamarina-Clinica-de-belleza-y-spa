import { config } from '../config.js';

import { crearRepoMemoria } from './memoria.js';

/** Elige el repositorio: MySQL si hay DB_HOST, memoria si no (solo desarrollo). */
export async function crearRepo() {
  if (config.db.host) {
    const { crearRepoMysql } = await import('./mysql.js');
    return crearRepoMysql();
  }
  if (config.prod) throw new Error('En producción debes configurar DB_HOST (MySQL).');
  return crearRepoMemoria();
}
