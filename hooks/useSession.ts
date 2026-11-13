import { usuarioActual } from '@/lib/api';
import { useDb } from '@/lib/store';

/**
 * Sesión actual derivada del store.
 * `listo` es false en el render del servidor (export estático) y en el primer
 * render del cliente, hasta que se lee localStorage; las rutas protegidas esperan
 * a `listo` antes de redirigir para no "parpadear" a /login con una sesión válida.
 */
export function useSession() {
  const db = useDb();
  const usuario = usuarioActual(db);
  return { listo: db.hidratado, usuario, rol: usuario?.rol ?? null, configuracion: db.configuracion };
}
