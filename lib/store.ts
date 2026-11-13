import { useSyncExternalStore } from 'react';

import { modoRemoto } from './config';
import { VERSION_DB, crearSeed, crearVacio } from './seed';
import type { DbState } from './types';

/**
 * Store global mínimo (patrón "external store" de React) que hace de BASE DE
 * DATOS mock mientras no exista el backend Node.js/MySQL del diseño.
 *
 * POR QUÉ NO Redux/Zustand/Context:
 *  - Cero dependencias nuevas (menos peso, menos riesgo con el SDK de Expo).
 *  - `useSyncExternalStore` es la API oficial de React para esto y es segura
 *    con renderizado estático/SSR (usa el mismo snapshot en servidor y en el
 *    primer render del cliente → sin errores de hidratación).
 *
 * PERSISTENCIA: localStorage (solo navegador). El estado "hidratado" arranca en
 * false; el layout raíz llama `hidratar()` en un useEffect y entonces las
 * pantallas protegidas ya pueden decidir si redirigir a /login.
 */

const CLAVE = 'aguamarina.db';

// En modo servidor NO se carga el historial de demostración (cientos de KB inútiles).
let estado: DbState = modoRemoto ? crearVacio() : crearSeed();
const oyentes = new Set<() => void>();

export const getEstado = () => estado;

export function subscribe(oyente: () => void) {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

function persistir() {
  try {
    if (typeof localStorage === 'undefined') return;
    const { hidratado: _omitido, revision: _rev, ...persistible } = estado;
    localStorage.setItem(CLAVE, JSON.stringify(persistible));
  } catch {
    // Modo privado / cuota llena: la app sigue funcionando en memoria.
  }
}

/** Reemplaza el estado completo y avisa a las pantallas suscritas. */
export function setEstado(siguiente: DbState) {
  estado = { ...siguiente, revision: estado.revision + 1 };
  persistir();
  oyentes.forEach((o) => o());
}

/** Lee localStorage (si hay datos válidos de la misma versión) y marca hidratado. */
export function hidratar() {
  if (estado.hidratado) return;
  let base = estado;
  try {
    const crudo = typeof localStorage !== 'undefined' ? localStorage.getItem(CLAVE) : null;
    if (crudo) {
      const guardado = JSON.parse(crudo) as DbState;
      if (guardado.version === VERSION_DB) base = guardado;
    }
  } catch {
    // JSON corrupto → se usa el seed.
  }
  estado = { ...base, hidratado: true, revision: estado.revision + 1 };
  oyentes.forEach((o) => o());
}

/** Borra todo y vuelve a los datos de demostración (útil en pruebas). */
export function reiniciarDatos() {
  setEstado({ ...(modoRemoto ? crearVacio() : crearSeed()), hidratado: true });
}

/** Cierra la sesión local (la cookie del servidor caducó o fue revocada). */
export function limpiarSesion() {
  if (estado.sesion) setEstado({ ...estado, sesion: null });
}

/** Avisa a las pantallas que los datos del servidor cambiaron (tras una mutación remota). */
export function invalidar() {
  setEstado({ ...estado });
}

/** Hook: devuelve el estado y re-renderiza al cambiar. */
export function useDb(): DbState {
  return useSyncExternalStore(subscribe, getEstado, getEstado);
}
