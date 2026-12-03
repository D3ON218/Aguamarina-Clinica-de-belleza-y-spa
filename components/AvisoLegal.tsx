import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Dialogo } from '@/components/ui/Dialogo';
import { colors } from '@/constants/theme';
import { LEGAL, type TipoLegal } from '@/lib/legal';

/** Ventana emergente con el aviso de privacidad o los términos. Se cierra con clic fuera de ella o con Esc. */
export function AvisoLegal({ tipo, alCerrar }: { tipo: TipoLegal; alCerrar: () => void }) {
  const doc = LEGAL[tipo];
  return (
    <Dialogo titulo={doc.titulo} alCerrar={alCerrar} cerrarAlFondo conX ancho={620}>
      <Text style={styles.fecha}>{doc.actualizado}</Text>
      <ScrollView style={styles.cuerpo} contentContainerStyle={{ gap: 16, paddingRight: 8 }}>
        {doc.secciones.map((s) => (
          <View key={s.titulo} style={{ gap: 6 }}>
            <Text style={styles.seccion}>{s.titulo}</Text>
            {s.parrafos.map((p, k) => <Text key={k} style={styles.parrafo}>{p}</Text>)}
          </View>
        ))}
      </ScrollView>
    </Dialogo>
  );
}

const styles = StyleSheet.create({
  fecha: { fontSize: 12, color: colors.textoTenue, marginTop: -6, marginBottom: 8 },
  cuerpo: { maxHeight: 420 },
  seccion: { fontSize: 15, fontWeight: '700', color: colors.texto },
  parrafo: { fontSize: 14, lineHeight: 21, color: colors.textoSecundario },
});
