/** Validación de entrada (lista blanca). Todo dato externo pasa por aquí antes de tocar la base. */
export class ErrorValidacion extends Error {
  constructor(mensaje, campo) { super(mensaje); this.status = 400; this.campo = campo; }
}
// Quita caracteres de control (conserva \n y \t) para evitar basura/inyección de saltos en logs y correos.
const limpiar = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();

export const texto = (v, campo, { min = 1, max = 255, regex } = {}) => {
  const s = limpiar(v);
  if (s.length < min || s.length > max) throw new ErrorValidacion(`${campo}: longitud inválida`, campo);
  if (regex && !regex.test(s)) throw new ErrorValidacion(`${campo}: formato inválido`, campo);
  return s;
};
export const correo = (v) => texto(v, 'correo', { max: 120, regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ }).toLowerCase();
export const nombre = (v, c = 'nombre') => texto(v, c, { max: 60, regex: /^[\p{L}\s'’-]+$/u });
export const password = (v) => {
  const s = String(v ?? '');
  if (s.length < 8 || s.length > 128 || !/[A-Za-z]/.test(s) || !/\d/.test(s)) throw new ErrorValidacion('La contraseña debe tener 8+ caracteres con letras y números', 'password');
  return s;
};
export const entero = (v, campo, { min = 0, max = 1_000_000 } = {}) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new ErrorValidacion(`${campo}: entero inválido`, campo);
  return n;
};
export const id = (v, campo = 'id') => texto(v, campo, { max: 64, regex: /^[\w-]+$/ });
export const fechaIso = (v, campo) => {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw new ErrorValidacion(`${campo}: fecha inválida`, campo);
  return d;
};
