import { useSyncExternalStore } from 'react';
import { Image } from 'react-native';

const RELACION = 640 / 443; // proporción de las imágenes del loto

/** ¿Está activo el modo oscuro? Lo decide el selector de tema (atributo data-theme) o, si no hay elección, el sistema. */
function suscribir(cb: () => void) {
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  mq.addEventListener('change', cb);
  return () => { obs.disconnect(); mq.removeEventListener('change', cb); };
}
function esOscuro() {
  const t = document.documentElement.dataset.theme;
  return t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
}

/** Flor de loto de la marca: morada en modo claro y azul en modo oscuro (cambia al instante con el tema). */
export function Loto({ ancho = 96 }: { ancho?: number }) {
  const oscuro = useSyncExternalStore(suscribir, esOscuro, () => false);
  return (
    <Image
      source={oscuro ? require('../assets/images/loto-azul.png') : require('../assets/images/loto-morado.png')}
      resizeMode="contain"
      accessibilityLabel="Flor de loto de Agua Marina"
      style={{ width: ancho, height: ancho / RELACION }}
    />
  );
}
