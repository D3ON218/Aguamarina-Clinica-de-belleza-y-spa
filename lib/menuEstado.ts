import { useSyncExternalStore } from 'react';

/**
 * Estado del menú de cuenta fuera de los componentes: al navegar a otra sección la pantalla (y su
 * cabecera) puede volver a montarse, y el menú debe seguir abierto y deslizar la selección desde
 * donde estaba en lugar de reaparecer ya colocada.
 */
let abierto = false;
const oyentes = new Set<() => void>();
const ultimo = new Map<string, number>();

export const useMenuAbierto = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => abierto, () => false);
export const setMenuAbierto = (v: boolean) => { abierto = v; oyentes.forEach((f) => f()); };
export const menuAbiertoAhora = () => abierto;
export const ultimaSeleccion = (clave: string) => ultimo.get(clave);
export const recordarSeleccion = (clave: string, i: number) => { ultimo.set(clave, i); };
