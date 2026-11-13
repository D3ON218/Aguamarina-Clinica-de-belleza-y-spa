/**
 * Utilidades SOLO WEB. El sitio se publica únicamente en web (ver MANUAL §2), así
 * que se usan atributos `data-*` (para que el CSS de constants/globalCss.ts anime)
 * y elementos <svg> nativos del navegador para ilustraciones y gráficas, sin
 * añadir librerías de gráficos.
 */
export const dataset = (o: Record<string, string>) => ({ dataSet: o }) as object;
export const esWeb = typeof document !== 'undefined';
