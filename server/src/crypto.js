import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

import { config } from './config.js';

/**
 * Cifrado AES-256-GCM del historial médico (RNF-03: cifrado en reposo).
 * GCM además AUTENTICA: si alguien altera el dato guardado, descifrar falla.
 * Formato: base64(iv[12] | tag[16] | cifrado).
 */
export function cifrar(texto) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', config.dataKey, iv);
  const enc = Buffer.concat([c.update(String(texto), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64');
}

export function descifrar(b64) {
  const b = Buffer.from(b64, 'base64');
  const d = createDecipheriv('aes-256-gcm', config.dataKey, b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
}
