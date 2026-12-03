import { usePathname } from 'expo-router';
import { useRef, useState, useSyncExternalStore, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { AvisoCorreo } from '@/components/AvisoCorreo';
import { AvisoResena } from '@/components/AvisoResena';
import { Pie } from '@/components/Pie';
import { SiteHeader } from '@/components/SiteHeader';
import { Container } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { dataset } from '@/lib/web';

function suscribirConexion(cb: () => void) {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => { window.removeEventListener('online', cb); window.removeEventListener('offline', cb); };
}

/**
 * Marco común: barra superior + área con scroll + (opcional) pie.
 *  - `completo`: sin contenedor (la página controla su ancho; usado por la home).
 *  - Botón "volver arriba": aparece tras 500 px de scroll, con fundido.
 *  - Transición de página: el contenido se re-monta con `key={ruta}` y el CSS
 *    `[data-page]` lo desvanece 6 px hacia arriba (sutil, 450 ms).
 */
export function PageShell({ children, oscuro, completo, pie }: { children: ReactNode; oscuro?: boolean; completo?: boolean; pie?: boolean }) {
  const t = useT();
  const ruta = usePathname();
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const [visible, setVisible] = useState(false);
  // Aviso de pérdida de conexión (eventos online/offline del navegador).
  const enLinea = useSyncExternalStore(suscribirConexion, () => navigator.onLine, () => true);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const v = e.nativeEvent.contentOffset.y > 500;
    if (v !== visible) setVisible(v);
  };

  return (
    <View style={[styles.raiz, oscuro && { backgroundColor: colors.fondoOscuro }]}>
      <SiteHeader />
      <AvisoCorreo />
      {!enLinea ? <Text accessibilityRole="alert" style={styles.offline}>Sin conexión. Algunas acciones no funcionarán hasta que vuelva internet.</Text> : null}
      <ScrollView ref={ref} onScroll={onScroll} scrollEventThrottle={64} contentContainerStyle={styles.scroll}>
        <View key={ruta} {...dataset({ page: '1' })} style={{ flexGrow: 1 }}>
          {completo ? children : <Container style={{ paddingVertical: 24 }}>{children}</Container>}
        </View>
        {pie ? <Pie /> : null}
      </ScrollView>
      <AvisoResena />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('arriba')}
        onPress={() => ref.current?.scrollTo({ y: 0, animated: true })}
        pointerEvents={visible ? 'auto' : 'none'}
        style={[styles.arriba, { opacity: visible ? 1 : 0, transform: [{ translateY: visible ? 0 : 12 }], transitionProperty: 'opacity, transform', transitionDuration: '300ms' } as never]}>
        <Text style={styles.flecha}>↑</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colors.fondoClaro },
  scroll: { flexGrow: 1 },
  offline: { backgroundColor: colors.avisoFondo, color: colors.aviso, textAlign: 'center', paddingVertical: 8, paddingHorizontal: 16, fontSize: 13, fontWeight: '500' },
  arriba: { position: 'absolute', right: 20, bottom: 20, width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primario, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  flecha: { color: '#fff', fontSize: 20, fontWeight: '700' },
});
