import { StyleSheet, Text, View } from 'react-native';

import { Reveal } from '@/components/ui/Reveal';
import { colors, fonts } from '@/constants/theme';
import { TESTIMONIOS } from '@/lib/home-data';
import { useT } from '@/lib/i18n';

/** Testimonios. En desarrollo muestra un aviso: los textos son de ejemplo (ver lib/home-data.ts). */
export function Testimonios() {
  const t = useT();
  return (
    <View style={{ gap: 20 }}>
      {__DEV__ ? <Text style={styles.aviso}>{t('test.ejemplo')}</Text> : null}
      <View style={styles.fila}>
        {TESTIMONIOS.map((q, k) => (
          <Reveal key={q.id} delay={k * 100} style={styles.col}>
            <View style={styles.tarjeta}>
              <Text style={styles.comilla}>“</Text>
              <Text style={styles.texto}>{q.texto}</Text>
              <View>
                <Text style={styles.nombre}>{q.nombre}</Text>
                <Text style={styles.servicio}>{q.servicio}</Text>
              </View>
            </View>
          </Reveal>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  aviso: { color: colors.aviso, backgroundColor: colors.avisoFondo, padding: 10, borderRadius: 10, fontSize: 12 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  col: { flexGrow: 1, flexBasis: 280 },
  // Sin sombra ni tarjeta genérica: filete lateral rosa, como una cita en un libro.
  tarjeta: { gap: 14, paddingLeft: 20, borderLeftWidth: 2, borderLeftColor: colors.loto },
  comilla: { color: colors.loto, fontFamily: fonts.titulo, fontSize: 56, lineHeight: 40, height: 28 },
  texto: { color: colors.texto, fontFamily: fonts.titulo, fontSize: 22, lineHeight: 30 },
  nombre: { color: colors.texto, fontSize: 14, fontWeight: '600' },
  servicio: { color: colors.textoSecundario, fontSize: 13 },
});
