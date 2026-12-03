import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';

/** Calificación de 1 a 5 estrellas. Con `onChange` es interactiva (cada estrella es un botón); sin él, solo se muestra. */
export function Estrellas({ valor, onChange, tam = 22 }: { valor: number; onChange?: (n: number) => void; tam?: number }) {
  return (
    <View accessibilityRole={onChange ? 'radiogroup' : 'image'} accessibilityLabel={`${valor} de 5 estrellas`} style={styles.fila}>
      {[1, 2, 3, 4, 5].map((n) => {
        const llena = n <= valor;
        const estrella = <Text style={{ fontSize: tam, lineHeight: tam + 4, color: llena ? colors.aviso : colors.bordeInput }}>★</Text>;
        return onChange ? (
          <Pressable key={n} accessibilityRole="radio" accessibilityState={{ checked: n === valor }} accessibilityLabel={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`} onPress={() => onChange(n)} style={{ cursor: 'pointer' } as never}>
            {estrella}
          </Pressable>
        ) : <View key={n}>{estrella}</View>;
      })}
    </View>
  );
}

const styles = StyleSheet.create({ fila: { flexDirection: 'row', gap: 2 } });
