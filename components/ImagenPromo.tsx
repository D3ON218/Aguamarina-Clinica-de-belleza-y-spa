import { Image, type ImageStyle, type StyleProp } from 'react-native';

import { imagenes } from '@/lib/imagenes';
import type { ImagenKey } from '@/lib/types';

/** Imagen de una promoción: clave de una imagen del sitio o foto subida (data URI). Sin valor, la imagen general de promociones. */
export function ImagenPromo({ valor, style }: { valor?: string; style?: StyleProp<ImageStyle> }) {
  const fuente = valor?.startsWith('data:') ? { uri: valor } : imagenes[(valor as ImagenKey) in imagenes ? (valor as ImagenKey) : 'promociones'];
  return <Image source={fuente} resizeMode="cover" accessibilityLabel="Imagen de la promoción" style={[{ width: '100%', height: 150, borderRadius: 12, backgroundColor: '#0001' }, style]} />;
}
