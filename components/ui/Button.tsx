import { ActivityIndicator, Pressable, StyleSheet, Text, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius } from '@/constants/theme';
import { señalarEnvio } from '@/lib/envio';

type Variante = 'primario' | 'secundario' | 'peligro' | 'fantasma';

interface Props {
  titulo: string;
  onPress?: (e: GestureResponderEvent) => void;
  variante?: Variante;
  cargando?: boolean;
  deshabilitado?: boolean;
  /** `true` para que ocupe todo el ancho (formularios). */
  bloque?: boolean;
  compacto?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Botón único de la web. Copia el estilo del botón "Ingresar" de la app
 * (fondo púrpura, radio 12, texto blanco en negrita) y añade variantes para las
 * acciones secundarias/destructivas que la app todavía no tiene.
 * Usa Pressable (no TouchableOpacity) porque expone `hovered` en web.
 */
export function Button({ titulo, onPress, variante = 'primario', cargando, deshabilitado, bloque, compacto, style }: Props) {
  const inactivo = deshabilitado || cargando;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactivo, busy: !!cargando }}
      disabled={inactivo}
      onPress={(e) => { señalarEnvio(); onPress?.(e); }}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.base,
        compacto && styles.compacto,
        bloque && styles.bloque,
        fondo[variante],
        (pressed || hovered) && !inactivo && hover[variante],
        inactivo && styles.inactivo,
        style,
      ]}>
      {cargando ? (
        <ActivityIndicator color={variante === 'primario' || variante === 'peligro' ? '#fff' : colors.acento} />
      ) : (
        <Text style={[styles.texto, texto[variante], compacto && styles.textoCompacto]}>{titulo}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: radius.boton,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
    cursor: 'pointer',
  } as ViewStyle,
  compacto: { paddingVertical: 8, paddingHorizontal: 14 },
  bloque: { alignSelf: 'stretch' },
  inactivo: { opacity: 0.5, cursor: 'not-allowed' } as never,
  texto: { fontWeight: 'bold', fontSize: 15 },
  textoCompacto: { fontSize: 13 },
});

const fondo = StyleSheet.create({
  primario: { backgroundColor: colors.primario },
  secundario: { backgroundColor: colors.superficie, borderColor: colors.acento },
  peligro: { backgroundColor: colors.peligro },
  fantasma: { backgroundColor: 'transparent' },
});
const hover = StyleSheet.create({
  primario: { backgroundColor: colors.primarioOscuro },
  secundario: { backgroundColor: colors.acentoSuave },
  peligro: { opacity: 0.9 },
  fantasma: { backgroundColor: colors.primarioSuave },
});
const texto = StyleSheet.create({
  primario: { color: '#fff' },
  secundario: { color: colors.acentoOscuro },
  peligro: { color: '#fff' },
  fantasma: { color: colors.primario },
});
