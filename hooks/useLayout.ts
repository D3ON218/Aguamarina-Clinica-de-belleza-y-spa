import { useWindowDimensions } from 'react-native';

import { breakpoints } from '@/constants/theme';

/**
 * Diseño responsivo: en web el ancho de ventana cambia constantemente, así que
 * en vez de `Platform`/medias CSS se usa `useWindowDimensions` (funciona igual en
 * React Native y react-native-web). Pantallas hijas deciden columnas con esto.
 */
export function useLayout() {
  const { width } = useWindowDimensions();
  return {
    ancho: width,
    esMovil: width < breakpoints.movil,
    esEscritorio: width >= breakpoints.escritorio,
  };
}
