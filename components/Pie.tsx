import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AvisoLegal } from '@/components/AvisoLegal';
import { Redes } from '@/components/Redes';
import { Container } from '@/components/ui/Layout';
import { colors, fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/useLayout';
import { useT } from '@/lib/i18n';
import type { TipoLegal } from '@/lib/legal';

/** Pie de página de las páginas públicas. */
export function Pie() {
  const t = useT();
  const { esMovil } = useLayout();
  const [legal, setLegal] = useState<TipoLegal | null>(null);
  return (
    <View style={styles.raiz}>
      <Container style={{ paddingVertical: 36, gap: 24 }}>
        <View style={{ flexDirection: esMovil ? 'column' : 'row', justifyContent: 'space-between', gap: 24 }}>
          <View style={{ gap: 6 }}>
            <Text style={styles.marca}>Agua Marina</Text>
            <Text style={styles.texto}>Clínica de belleza & Spa</Text>
            <Text style={styles.texto}>{t('pie.zona')}</Text>
          </View>
          <View style={{ gap: 12 }}>
            <Redes />
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <Pressable accessibilityRole="button" onPress={() => setLegal('privacidad')}><Text style={styles.enlace}>{t('pie.privacidad')}</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => setLegal('terminos')}><Text style={styles.enlace}>{t('pie.terminos')}</Text></Pressable>
            </View>
          </View>
        </View>
        <Text style={styles.legal}>© {new Date().getFullYear()} Agua Marina. {t('pie.derechos')} · {t('pie.hecho')}</Text>
      </Container>
      {legal ? <AvisoLegal tipo={legal} alCerrar={() => setLegal(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: { backgroundColor: colors.marino, marginTop: 0 },
  marca: { color: '#fff', fontFamily: fonts.titulo, fontSize: 30, fontWeight: '600' },
  texto: { color: 'rgba(255,255,255,0.72)', fontSize: 14 },
  enlace: { color: 'rgba(255,255,255,0.82)', fontSize: 14, textDecorationLine: 'underline', cursor: 'pointer' } as never,
  legal: { color: 'rgba(255,255,255,0.5)', fontSize: 12 },
});
