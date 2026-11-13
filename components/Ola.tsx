import { View } from 'react-native';

import { dataset } from '@/lib/web';

/**
 * Ola de agua decorativa: dos capas SVG que derivan lentamente (CSS `data-anim=drift`).
 * El trazo se repite cada 600 unidades y el ancho es 200 %, así `translateX(-50%)`
 * enlaza sin salto. `color` (variable CSS del tema) se aplica con currentColor.
 */
const D = 'M0 50 q150 -46 300 0 t300 0 t300 0 t300 0 t300 0 t300 0 t300 0 t300 0 V120 H0 Z';

export function Ola({ alto = 90 }: { alto?: number }) {
  return (
    <View aria-hidden style={{ height: alto, overflow: 'hidden', width: '100%' }} pointerEvents="none">
      <View {...dataset({ anim: 'drift-slow' })} style={{ position: 'absolute', bottom: 0, height: alto, color: 'var(--c-aguaSuave)' } as never}>
        <svg viewBox="0 0 2400 120" preserveAspectRatio="none" width="100%" height="100%" fill="currentColor" style={{ display: 'block', transform: 'translateY(6px)' }}>
          <path d={D} />
        </svg>
      </View>
      <View {...dataset({ anim: 'drift' })} style={{ position: 'absolute', bottom: 0, height: alto * 0.72, color: 'var(--c-agua)', opacity: 0.55 } as never}>
        <svg viewBox="0 0 2400 120" preserveAspectRatio="none" width="100%" height="100%" fill="currentColor" style={{ display: 'block' }}>
          <path d={D} />
        </svg>
      </View>
    </View>
  );
}
