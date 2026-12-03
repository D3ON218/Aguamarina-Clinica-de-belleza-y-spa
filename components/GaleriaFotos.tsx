import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { imagenes, } from '@/lib/imagenes';
import type { ImagenKey } from '@/lib/types';

const fuente = (v: string) => (v.startsWith('data:') ? { uri: v } : imagenes[v as ImagenKey]);

/** Fotos de un servicio o producto: la elegida en grande y, si hay varias, miniaturas para cambiar de una a otra. Sin fotos, el sello de la marca. */
export function GaleriaFotos({ fotos, alt, alto = 180 }: { fotos: string[]; alt: string; alto?: number }) {
  const [i, setI] = useState(0);
  const validas = fotos.filter((f) => f.startsWith('data:') || f in imagenes);
  const actual = validas[Math.min(i, validas.length - 1)];
  return (
    <View>
      <View style={[styles.marco, { height: alto }]}>
        {actual ? <Image source={fuente(actual)} resizeMode="cover" accessibilityLabel={alt} style={styles.img} /> : <Text style={styles.sinFoto}>AGUA MARINA</Text>}
      </View>
      {validas.length > 1 ? (
        <View style={styles.tira}>
          {validas.map((f, k) => (
            <Pressable key={`${k}-${f.slice(-10)}`} accessibilityRole="button" accessibilityLabel={`${alt}: foto ${k + 1} de ${validas.length}`} accessibilityState={{ selected: k === i }} onPress={() => setI(k)} style={[styles.mini, k === i && styles.miniActiva]}>
              <Image source={fuente(f)} resizeMode="cover" style={styles.img} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  marco: { backgroundColor: colors.primarioSuave, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  img: { width: '100%', height: '100%' },
  sinFoto: { color: colors.primario, fontWeight: 'bold', letterSpacing: 2, opacity: 0.5 },
  tira: { flexDirection: 'row', gap: 6, padding: 8, paddingBottom: 0 },
  mini: { width: 44, height: 44, borderRadius: 8, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent', opacity: 0.7, cursor: 'pointer' } as never,
  miniActiva: { borderColor: colors.acentoFuerte, opacity: 1 },
});
