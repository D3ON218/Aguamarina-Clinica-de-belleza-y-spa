import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '@/constants/theme';

/** Ventana modal sencilla (fondo oscuro, tarjeta centrada). Escape la cierra; con `cerrarAlFondo`, también un clic fuera de ella. */
export function Dialogo({ titulo, children, alCerrar, cerrarAlFondo, ancho = 400, conX }: { titulo: string; children: ReactNode; alCerrar: () => void; cerrarAlFondo?: boolean; ancho?: number; conX?: boolean }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') alCerrar(); };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [alCerrar]);

  // Portal al <body>: así no lo afectan las animaciones/transformaciones de la tarjeta donde se abrió.
  return createPortal(
    <View style={styles.fondo}>
      {cerrarAlFondo ? <Pressable accessibilityLabel="Cerrar" onPress={alCerrar} style={StyleSheet.absoluteFill} /> : null}
      <View accessibilityRole="none" {...({ role: 'dialog', 'aria-modal': true, 'aria-label': titulo } as object)} style={[styles.caja, { maxWidth: ancho }]}>
        {conX ? <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={alCerrar} style={styles.x}><Text style={styles.xTexto}>✕</Text></Pressable> : null}
        <Text style={[styles.titulo, conX && { paddingRight: 36 }]}>{titulo}</Text>
        {children}
      </View>
    </View>,
    document.body,
  );
}

const styles = StyleSheet.create({
  fondo: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 50, backgroundColor: 'rgba(8,6,14,0.6)', alignItems: 'center', justifyContent: 'center', padding: 16 } as never,
  caja: { width: '100%', maxWidth: 400, maxHeight: '100%', overflow: 'auto', backgroundColor: colors.superficie, borderRadius: radius.tarjeta, borderWidth: 1, borderColor: colors.borde, padding: 20, gap: 4 } as never,
  x: { position: 'absolute', top: 12, right: 12, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  xTexto: { fontSize: 16, color: colors.textoSecundario, fontWeight: '600' },
  titulo: { fontSize: 18, fontWeight: 'bold', color: colors.texto, marginBottom: 10 },
});
