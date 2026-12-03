import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { dataset } from '@/lib/web';

/**
 * Casilla de verificación real (role="checkbox"): se activa con clic o con la barra espaciadora.
 * Al marcarla la caja "rebota", el fondo se llena con una transición, el palomeado se dibuja
 * trazo a trazo y sale un aro de agua. Con "reducir movimiento" todo queda sin animar.
 */
export function Casilla({ texto, valor, onChange }: { texto: string; valor: boolean; onChange: (v: boolean) => void }) {
  const [toques, setToques] = useState(0);
  const alternar = () => { setToques((n) => n + 1); onChange(!valor); };
  const suave = { transitionProperty: 'background-color, border-color, box-shadow', transitionDuration: '220ms', transitionTimingFunction: 'ease' };

  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: valor }} onPress={alternar} style={styles.fila}>
      <View style={styles.zona}>
        {valor && toques > 0 ? <View key={toques} {...dataset({ anim: 'ripple' })} style={styles.aro} pointerEvents="none" /> : null}
        <View key={`caja-${toques}`} {...(toques > 0 ? dataset({ anim: 'pop' }) : {})} style={[styles.caja, valor && styles.cajaActiva, suave as never]}>
          <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12.5l4.6 4.6L19 7.4" style={{ strokeDasharray: 24, strokeDashoffset: valor ? 0 : 24, transition: 'stroke-dashoffset 260ms cubic-bezier(.4,0,.2,1) 60ms' }} />
          </svg>
        </View>
      </View>
      <Text style={styles.texto}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4, cursor: 'pointer' } as never,
  zona: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  aro: { position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: colors.acento },
  caja: { width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: colors.bordeInput, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.superficie },
  cajaActiva: { backgroundColor: colors.acentoFuerte, borderColor: colors.acentoFuerte },
  texto: { fontSize: 14, color: colors.texto, flexShrink: 1 },
});
