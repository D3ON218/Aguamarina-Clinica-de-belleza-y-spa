/**
 * Hash de contraseñas con PBKDF2-SHA256 (WebCrypto), sal aleatoria de 16 bytes y
 * 120 000 iteraciones. Formato guardado: `pbkdf2$iteraciones$sal$hash` (todo en base64).
 *
 * Es el algoritmo de derivación disponible de forma nativa en el navegador y en Node.
 * Se usa en el MOCK del navegador; el SERVIDOR real (server/) usa bcrypt (coste 12).
 * Ambos son aceptables; lo importante es: sal única por usuario, coste alto y
 * comparación en tiempo constante. NUNCA se guarda ni se registra la contraseña en claro.
 */
const ITERACIONES = 120_000;
const enc = new TextEncoder();

const aB64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf as ArrayBuffer)));

async function derivar(password: string, sal: string, iter: number): Promise<string> {
  const clave = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const salBytes = Uint8Array.from(atob(sal), (c) => c.charCodeAt(0));
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salBytes, iterations: iter }, clave, 256);
  return aB64(bits);
}

export async function hashPassword(password: string, sal?: string): Promise<string> {
  const s = sal ?? aB64(crypto.getRandomValues(new Uint8Array(16)));
  return `pbkdf2$${ITERACIONES}$${s}$${await derivar(password, s, ITERACIONES)}`;
}

/** Comparación en tiempo constante (no se corta en la primera diferencia). */
function iguales(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function verificarPassword(password: string, guardado: string): Promise<boolean> {
  const [alg, iter, sal, hash] = guardado.split('$');
  if (alg !== 'pbkdf2' || !iter || !sal || !hash) return false;
  return iguales(await derivar(password, sal, Number(iter)), hash);
}

/** Hash "señuelo" para igualar el tiempo de respuesta cuando el usuario no existe. */
export const HASH_SENUELO = 'pbkdf2$120000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
