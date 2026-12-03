import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GaleriaFotos } from '@/components/GaleriaFotos';
import { Button } from '@/components/ui/Button';
import { Dialogo } from '@/components/ui/Dialogo';
import { Notice } from '@/components/ui/Feedback';
import { colors, radius } from '@/constants/theme';
import { ApiError, apartarProductos } from '@/lib/api';
import { dinero } from '@/lib/format';
import type { Producto } from '@/lib/types';

/**
 * Click & collect: la clienta aparta el producto desde el catálogo. No se paga en línea; lo recoge en la clínica y ahí
 * la administradora confirma el pago. El servidor calcula el precio y revisa las existencias (aquí solo se elige la cantidad).
 */
export function ApartarProducto({ producto, alCerrar }: { producto: Producto; alCerrar: () => void }) {
  const router = useRouter();
  const [cantidad, setCantidad] = useState(1);
  const [error, setError] = useState<string>();
  const [cargando, setCargando] = useState(false);
  const max = Math.max(1, Math.min(producto.stock, 10));

  const confirmar = async () => {
    setCargando(true);
    setError(undefined);
    try {
      await apartarProductos([{ idProducto: producto.id, cantidad }]);
      alCerrar();
      router.replace({ pathname: '/mis-apartados', params: { nuevo: '1' } });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo apartar. Inténtalo de nuevo.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <Dialogo titulo="Apartar producto" alCerrar={alCerrar} cerrarAlFondo conX>
      <GaleriaFotos fotos={producto.imagen ? [producto.imagen] : []} alt={producto.nombre} alto={160} />
      <Text style={[styles.nombre, { marginTop: 10 }]}>{producto.nombre}</Text>
      <Text style={styles.sub}>{dinero(producto.precio)} por pieza</Text>
      <View style={styles.cantidad}>
        <Text style={styles.sub}>Cantidad</Text>
        <View style={styles.contador}>
          <Pressable accessibilityRole="button" accessibilityLabel="Menos" disabled={cantidad <= 1} onPress={() => setCantidad((c) => c - 1)} style={[styles.paso, cantidad <= 1 && styles.pasoOff]}><Text style={styles.pasoTexto}>−</Text></Pressable>
          <Text style={styles.numero}>{cantidad}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Más" disabled={cantidad >= max} onPress={() => setCantidad((c) => c + 1)} style={[styles.paso, cantidad >= max && styles.pasoOff]}><Text style={styles.pasoTexto}>+</Text></Pressable>
        </View>
      </View>
      <Text style={styles.total}>Total: {dinero(producto.precio * cantidad)}</Text>
      <Notice tipo="info">No se cobra en línea. Pasa a recogerlo a la clínica y paga ahí; te lo guardamos unos días. Si ya no lo quieres, lo cancelas desde «Mis apartados».</Notice>
      {error ? <Notice tipo="error">{error}</Notice> : null}
      <View style={styles.acciones}>
        <Button titulo="Apartar" cargando={cargando} onPress={confirmar} />
        <Button variante="secundario" titulo="Cancelar" onPress={alCerrar} />
      </View>
    </Dialogo>
  );
}

const styles = StyleSheet.create({
  nombre: { fontSize: 16, fontWeight: 'bold', color: colors.texto },
  sub: { fontSize: 13, color: colors.textoSecundario },
  cantidad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 10 },
  contador: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  paso: { width: 34, height: 34, borderRadius: radius.input, borderWidth: 1, borderColor: colors.borde, alignItems: 'center', justifyContent: 'center' },
  pasoOff: { opacity: 0.4 },
  pasoTexto: { fontSize: 18, color: colors.texto, fontWeight: '600' },
  numero: { fontSize: 17, fontWeight: 'bold', color: colors.texto, minWidth: 24, textAlign: 'center' },
  total: { fontSize: 18, fontWeight: 'bold', color: colors.texto, marginBottom: 8 },
  acciones: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 8 },
});
