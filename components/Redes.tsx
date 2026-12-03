import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { SOCIAL } from '@/lib/home-data';

/**
 * Botones de redes. Se abren en otra pestaña con rel="noopener noreferrer"
 * (Linking.openURL en web usa window.open con noopener) para que la página externa
 * no pueda manipular esta (tabnabbing).
 */
const ITEMS = [
  { id: 'ig', etiqueta: 'Instagram', url: SOCIAL.instagram, glifo: '◎' },
  { id: 'fb', etiqueta: 'Facebook', url: SOCIAL.facebook, glifo: 'f' },
  { id: 'wa', etiqueta: 'WhatsApp', url: SOCIAL.whatsapp, glifo: '✆' },
  { id: 'tel', etiqueta: SOCIAL.telefonoTexto, url: SOCIAL.telefono, glifo: '☎' },
];

export function Redes({ compacto }: { compacto?: boolean }) {
  return (
    <View style={styles.fila}>
      {ITEMS.map((r) => (
        <Pressable key={r.id} accessibilityRole="link" accessibilityLabel={r.etiqueta} onPress={() => Linking.openURL(r.url)} style={styles.boton}>
          <Text style={styles.glifo}>{r.glifo}</Text>
          {!compacto ? <Text style={styles.texto}>{r.etiqueta}</Text> : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  boton: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.borde, backgroundColor: colors.superficie },
  glifo: { color: colors.loto, fontSize: 16 },
  texto: { color: colors.texto, fontSize: 14, fontWeight: '500' },
});
