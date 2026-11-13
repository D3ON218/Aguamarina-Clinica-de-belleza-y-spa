import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { dataset } from '@/lib/web';

/**
 * Aparece suavemente (fundido + 14 px de desplazamiento) UNA vez al entrar en
 * pantalla. Usa IntersectionObserver y deja la animación al CSS (`[data-reveal]`),
 * por lo que respeta `prefers-reduced-motion`. `delay` (ms) escalona hermanos.
 */
export function Reveal({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    const nodo = ref.current as unknown as HTMLElement | null;
    if (!nodo || typeof IntersectionObserver === 'undefined') return;
    nodo.style.setProperty('--d', `${delay}ms`);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          nodo.dataset.in = '1';
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    io.observe(nodo);
    return () => io.disconnect();
  }, [delay]);

  return (
    <View ref={ref} {...dataset({ reveal: '1' })} style={style}>
      {children}
    </View>
  );
}
