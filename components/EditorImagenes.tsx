import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ImagenPromo } from '@/components/ImagenPromo';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { colors } from '@/constants/theme';
import { elegirFoto } from '@/lib/fotos';
import type { ImagenKey } from '@/lib/types';

const DEL_SITIO: { clave: ImagenKey; texto: string }[] = [
  { clave: 'promociones', texto: 'Promociones especiales' },
  { clave: 'papa', texto: 'Promoción Papá' },
  { clave: 'limpieza', texto: 'Limpieza profunda' },
  { clave: 'lifting', texto: 'Facial lifting' },
  { clave: 'organika', texto: 'Organika' },
];

/**
 * Editor de fotos para promociones (hasta 4), servicios (hasta 6) y productos (1). Miniaturas con ✕,
 * imágenes del sitio y fotos de la computadora (se reducen antes de guardarse). Con `max = 1`, elegir otra foto reemplaza la actual.
 */
export function EditorImagenes({ valor, onChange, onError, max }: { valor: string[]; onChange: (v: string[]) => void; onError: (m: string) => void; max: number }) {
  const lleno = valor.length >= max;
  const quitar = (i: number) => onChange(valor.filter((_, j) => j !== i));
  const agregar = (x: string) => onChange(max === 1 ? [x] : [...valor, x]);
  const delSitio = (clave: string) => {
    if (valor.includes(clave)) return onChange(valor.filter((x) => x !== clave));
    if (!lleno || max === 1) agregar(clave);
  };
  const deArchivo = async () => {
    try {
      const foto = await elegirFoto();
      if (foto) agregar(foto);
    } catch {
      onError('No se pudo preparar la imagen. Prueba con otra.');
    }
  };

  return (
    <View style={{ gap: 10, marginBottom: 14 }}>
      {valor.length ? (
        <View style={styles.miniaturas}>
          {valor.map((v, i) => (
            <View key={`${i}-${v.slice(-12)}`} style={styles.miniatura}>
              <ImagenPromo valor={v} style={{ height: 90, borderRadius: 10 }} />
              <Pressable accessibilityRole="button" accessibilityLabel="Quitar imagen" onPress={() => quitar(i)} style={styles.quitar}>
                <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>✕</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      <Text style={styles.sub}>Imágenes de la página web:</Text>
      <View style={styles.chips}>
        {DEL_SITIO.map((s) => <Chip key={s.clave} texto={s.texto} activo={valor.includes(s.clave)} deshabilitado={max > 1 && lleno && !valor.includes(s.clave)} onPress={() => delSitio(s.clave)} />)}
      </View>
      <Button bloque variante="secundario" titulo={max === 1 && valor.length ? 'Cambiar foto desde la computadora' : 'Subir foto desde la computadora'} deshabilitado={max > 1 && lleno} onPress={deArchivo} />
    </View>
  );
}

const styles = StyleSheet.create({
  sub: { fontSize: 13, color: colors.textoSecundario },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  miniaturas: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  miniatura: { width: '47%' },
  quitar: { position: 'absolute', top: 6, right: 6, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
});
