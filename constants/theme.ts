/**
 * Tokens de diseño. Los colores son VARIABLES CSS (`var(--c-xxx)`) en lugar de
 * hexadecimales fijos: así TODO StyleSheet existente cambia de tema (claro/oscuro)
 * sin reescribirse ni re-renderizar. Los valores reales viven en `paletaClara` y
 * `paletaOscura`, y `cssVariables()` los vuelca a CSS (ver app/+html.tsx).
 * react-native-web acepta `var()` en cualquier propiedad de color.
 *
 * Origen de la paleta:
 *  - primario*  → púrpura de la app móvil (login.styles.ts).
 *  - acento*    → verde azulado de las maquetas del documento de diseño.
 *  - loto/agua/marino → tomados del logotipo y los carteles del spa (loto rosa,
 *    línea azul pálido, tinta marina). Se usan en la home para dar identidad propia.
 */
export const paletaClara = {
  primario: '#6b21a8', primarioSuave: '#f3e8ff', primarioOscuro: '#4c1577',
  acento: '#1c8a8f', acentoFuerte: '#1c8a8f', acentoOscuro: '#146a6e', acentoSuave: '#d9f0f1',
  loto: '#d9638f', lotoSuave: '#fbe6ee', marino: '#0f3b45', agua: '#bfe6ee', aguaSuave: '#e7f4f7', perla: '#faf7f5',
  fondoOscuro: '#121212', superficie: '#ffffff', fondoClaro: '#f6f4f8',
  borde: '#e2dfe6', bordeInput: '#c9c6cf',
  texto: '#16141a', textoSecundario: '#5f5b66', textoTenue: '#8a8691', textoSobreOscuro: '#ffffff', textoEtiqueta: '#33303a',
  exito: '#15803d', exitoFondo: '#dcfce7', peligro: '#b91c1c', peligroFondo: '#fee2e2',
  aviso: '#b45309', avisoFondo: '#fef3c7', info: '#1d4ed8', infoFondo: '#dbeafe',
} as const;

export const paletaOscura: Record<keyof typeof paletaClara, string> = {
  primario: '#9150d6', primarioSuave: '#2b1a3d', primarioOscuro: '#a96be6',
  acento: '#3fb6bb', acentoFuerte: '#1f7d82', acentoOscuro: '#86d9dd', acentoSuave: '#12363a',
  loto: '#f08fb3', lotoSuave: '#3a1f2b', marino: '#0a2229', agua: '#1d4a55', aguaSuave: '#10262c', perla: '#17151a',
  fondoOscuro: '#0c0c0e', superficie: '#1c1b21', fondoClaro: '#121116',
  borde: '#34313b', bordeInput: '#4a4652',
  texto: '#f3f0f6', textoSecundario: '#b4afbd', textoTenue: '#8c8796', textoSobreOscuro: '#ffffff', textoEtiqueta: '#d9d5e0',
  exito: '#4ade80', exitoFondo: '#12301e', peligro: '#f87171', peligroFondo: '#3a1616',
  aviso: '#fbbf24', avisoFondo: '#3a2a0c', info: '#93c5fd', infoFondo: '#14253f',
};

type Clave = keyof typeof paletaClara;
export const colors = Object.fromEntries(
  (Object.keys(paletaClara) as Clave[]).map((k) => [k, `var(--c-${k})`]),
) as Record<Clave, string>;

const volcar = (p: Record<string, string>) =>
  Object.entries(p).map(([k, v]) => `--c-${k}:${v}`).join(';');

/** CSS con las variables: claro por defecto, oscuro por preferencia del sistema o por data-theme. */
export function cssVariables(): string {
  return (
    `:root{${volcar(paletaClara)};color-scheme:light}` +
    `@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${volcar(paletaOscura)};color-scheme:dark}}` +
    `:root[data-theme="dark"]{${volcar(paletaOscura)};color-scheme:dark}`
  );
}

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 40 } as const;
export const radius = { input: 10, boton: 12, tarjeta: 20, pill: 999 } as const;
export const MAX_ANCHO = 1120;
export const breakpoints = { movil: 640, escritorio: 960 } as const;

/** Titulares: Cormorant Garamond (afín a los carteles). Texto: Jost (geométrica ligera, afín a los rótulos). */
export const fonts = {
  titulo: '"Cormorant Garamond", Georgia, "Times New Roman", serif',
  cuerpo: 'Jost, system-ui, -apple-system, "Segoe UI", sans-serif',
} as const;

export const shadow = {
  tarjeta: { shadowColor: '#1b1330', shadowOpacity: 0.07, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 3 },
} as const;
