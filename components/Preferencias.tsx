import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { setIdioma, setTema, usePrefs, type Tema } from '@/lib/prefs';

/** Selector de idioma (ES | EN) y de tema (sistema → claro → oscuro). */
const SIGUIENTE: Record<Tema, Tema> = { sistema: 'claro', claro: 'oscuro', oscuro: 'sistema' };
const ICONO: Record<Tema, string> = { sistema: '◐', claro: '☀', oscuro: '☾' };

export function Preferencias({ soloTema }: { soloTema?: boolean }) {
  const { tema, idioma } = usePrefs();
  const t = useT();
  return (
    <View style={styles.fila}>
      {!soloTema ? <View style={styles.idiomas} accessibilityRole="radiogroup">
        {(['es', 'en'] as const).map((l) => (
          <Pressable key={l} accessibilityRole="radio" accessibilityState={{ selected: idioma === l }} accessibilityLabel={l === 'es' ? 'Español' : 'English'} onPress={() => setIdioma(l)} style={[styles.idioma, idioma === l && styles.idiomaActivo]}>
            <Text style={[styles.idiomaTexto, idioma === l && styles.idiomaTextoActivo]}>{l.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View> : null}
      <Pressable accessibilityRole="button" accessibilityLabel={t(`tema.${tema}` as never)} onPress={() => setTema(SIGUIENTE[tema])} style={styles.tema}>
        <Text style={styles.temaIcono}>{ICONO[tema]}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  idiomas: { flexDirection: 'row', borderWidth: 1, borderColor: colors.borde, borderRadius: 999, padding: 2 },
  idioma: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 },
  idiomaActivo: { backgroundColor: colors.texto },
  idiomaTexto: { color: colors.textoSecundario, fontSize: 12, fontWeight: '600' },
  idiomaTextoActivo: { color: colors.superficie },
  tema: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.borde },
  temaIcono: { color: colors.texto, fontSize: 16 },
});
