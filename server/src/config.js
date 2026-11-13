/**
 * Configuración desde variables de entorno. FALLA AL ARRANCAR si falta algo crítico
 * en producción: es preferible no iniciar a iniciar inseguro. Ningún secreto vive en
 * el código ni en el front-end; el front solo conoce la URL pública de la API.
 */
const prod = process.env.NODE_ENV === 'production';
const falta = (n) => { throw new Error(`Falta la variable de entorno ${n}`); };

const jwtSecret = process.env.JWT_SECRET || (prod ? falta('JWT_SECRET') : 'dev-solo-para-desarrollo-no-usar-en-produccion-0123456789');
if (prod && jwtSecret.length < 32) throw new Error('JWT_SECRET debe tener al menos 32 caracteres');

const dataKeyB64 = process.env.DATA_KEY || (prod ? falta('DATA_KEY') : Buffer.alloc(32, 7).toString('base64'));
const dataKey = Buffer.from(dataKeyB64, 'base64');
if (dataKey.length !== 32) throw new Error('DATA_KEY debe ser 32 bytes en base64 (AES-256)');

export const config = {
  prod,
  port: Number(process.env.PORT || 4000),
  jwtSecret,
  dataKey,
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:8081').split(',').map((s) => s.trim()).filter(Boolean),
  trustProxy: Number(process.env.TRUST_PROXY || 0),
  adminEmail: process.env.ADMIN_EMAIL || (prod ? '' : 'admin@aguamarina.mx'),
  adminPassword: process.env.ADMIN_PASSWORD || (prod ? '' : 'Admin1234'),
  db: { host: process.env.DB_HOST || '', port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME || 'aguamarina' },
  sesionHoras: 24,
};
