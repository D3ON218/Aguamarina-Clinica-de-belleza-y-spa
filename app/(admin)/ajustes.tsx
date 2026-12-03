import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Feedback';
import { Card, PageHeader } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { useSession } from '@/hooks/useSession';
import { ApiError, actualizarConfiguracion } from '@/lib/api';

/**
 * Ajustes de la administradora: parámetros de la agenda (anticipación para cancelar, horario de
 * atención) y el stock mínimo general. Los productos operativos usan siempre 1 como mínimo.
 */
export default function Ajustes() {
  const { configuracion: c } = useSession();
  const [margen, setMargen] = useState(String(c.margenCancelacionHoras));
  const [apertura, setApertura] = useState(String(c.horaApertura));
  const [cierre, setCierre] = useState(String(c.horaCierre));
  const [minimo, setMinimo] = useState(String(c.stockMinimoVenta ?? 3));
  const [msgAgenda, setMsgAgenda] = useState<{ tipo: 'exito' | 'error'; texto: string }>();
  const [msgStock, setMsgStock] = useState<{ tipo: 'exito' | 'error'; texto: string }>();

  const guardarAgenda = async () => {
    const m = Number(margen), a = Number(apertura), z = Number(cierre);
    if (![m, a, z].every(Number.isInteger) || m < 0 || a < 0 || z > 24 || a >= z) {
      return setMsgAgenda({ tipo: 'error', texto: 'Revisa los valores: usa números enteros y la hora de apertura debe ser menor a la de cierre (de 0 a 24).' });
    }
    try {
      await actualizarConfiguracion({ margenCancelacionHoras: m, horaApertura: a, horaCierre: z });
      setMsgAgenda({ tipo: 'exito', texto: 'Parámetros guardados.' });
    } catch (e) {
      setMsgAgenda({ tipo: 'error', texto: e instanceof ApiError ? e.message : 'No se pudo guardar.' });
    }
  };

  const guardarStock = async () => {
    const n = Number(minimo);
    if (!Number.isInteger(n) || n < 1 || n > 1000) return setMsgStock({ tipo: 'error', texto: 'Escribe un entero entre 1 y 1000.' });
    try {
      await actualizarConfiguracion({ stockMinimoVenta: n });
      setMsgStock({ tipo: 'exito', texto: 'Stock mínimo actualizado en todos los productos a la venta.' });
    } catch (e) {
      setMsgStock({ tipo: 'error', texto: e instanceof ApiError ? e.message : 'No se pudo guardar.' });
    }
  };

  return (
    <>
      <PageHeader sobretitulo="Administración" titulo="Ajustes" descripcion="Parámetros de la agenda y del inventario." />
      <View style={styles.columnas}>
        <Card style={styles.tarjeta}>
          <Text style={styles.titulo}>Parámetros de agenda</Text>
          <Field etiqueta="Anticipación mínima para cancelar (horas)" keyboardType="numeric" value={margen} onChangeText={setMargen} />
          <Field etiqueta="Hora de apertura (0–23)" keyboardType="numeric" value={apertura} onChangeText={setApertura} />
          <Field etiqueta="Hora de cierre (1–24)" keyboardType="numeric" value={cierre} onChangeText={setCierre} />
          {msgAgenda ? <Notice tipo={msgAgenda.tipo}>{msgAgenda.texto}</Notice> : null}
          <Button bloque compacto titulo="Guardar parámetros" onPress={guardarAgenda} />
        </Card>
        <Card style={styles.tarjeta}>
          <Text style={styles.titulo}>Stock mínimo general</Text>
          <Text style={styles.sub}>Aviso de stock bajo para los productos a la venta. Los productos operativos (guantes, jabón…) avisan siempre con 1.</Text>
          <Field etiqueta="Stock mínimo" keyboardType="numeric" value={minimo} onChangeText={setMinimo} />
          {msgStock ? <Notice tipo={msgStock.tipo}>{msgStock.texto}</Notice> : null}
          <Button bloque compacto titulo="Guardar stock mínimo" onPress={guardarStock} />
        </Card>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  columnas: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' },
  tarjeta: { flexGrow: 1, flexBasis: 320, maxWidth: 520 },
  titulo: { fontSize: 16, fontWeight: 'bold', color: colors.texto, marginBottom: 8 },
  sub: { fontSize: 13, color: colors.textoSecundario, marginBottom: 10 },
});
