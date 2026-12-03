/**
 * Señal de "se intentó enviar": los botones la emiten al pulsarse y los campos con error oculto
 * (porque la persona empezó a corregirlo) lo vuelven a mostrar si sigue mal tras el nuevo intento.
 */
const oyentes = new Set<() => void>();
export const señalarEnvio = () => oyentes.forEach((f) => f());
export const alEnviar = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
