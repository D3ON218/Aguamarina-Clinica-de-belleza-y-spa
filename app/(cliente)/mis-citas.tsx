import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Badge, Cargando, Notice, Vacio, ErrorCarga } from '@/components/ui/Feedback';
import { Card, PageHeader } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { useAsync } from '@/hooks/useAsync';
import { useSession } from '@/hooks/useSession';
import { ApiError, cancelarCita, obtenerMisCitas, puedeCancelar } from '@/lib/api';
import { formatoRango } from '@/lib/dates';
import { dinero } from '@/lib/format';
import { useDb } from '@/lib/store';
import type { Cita, EstadoCita } from '@/lib/types';

/**
 * INT-05 · Mis citas y cancelación (CU-08, ENT-05, SAL-03; RF-M03-04/05).
 *  - Solo una cita CONFIRMADA puede cancelarse y el motivo es obligatorio.
 *  - Fuera del margen mínimo de anticipación (configurable, RNB-08) el botón
 *    queda bloqueado con un aviso; la API vuelve a verificar de todos modos.
 *  - La cita cancelada NO se borra: cambia de estado y sigue visible (RNB-06).
 * La confirmación de reserva se muestra como aviso cuando llegamos con ?nueva=1.
 */
const TIPO_ESTADO: Record<EstadoCita, 'exito' | 'info' | 'error' | 'aviso'> = {
  Confirmada: 'exito',
  Finalizada: 'info',
  NoShow: 'aviso',
  Cancelada: 'error',
};
const ETIQUETA_ESTADO: Record<EstadoCita, string> = {
  Confirmada: 'Confirmada',
  Finalizada: 'Finalizada',
  NoShow: 'No se presentó',
  Cancelada: 'Cancelada',
};

export default function MisCitas() {
  const { nueva } = useLocalSearchParams<{ nueva?: string }>();
  const db = useDb();
  const { configuracion } = useSession();
  const { datos, cargando, error, recargar } = useAsync(() => obtenerMisCitas(), [db.revision]);
  const [abierta, setAbierta] = useState<string | null>(null);

  return (
    <>
      <PageHeader
        sobretitulo="Mi cuenta"
        titulo="Mis citas"
        descripcion="Resumen de tus reservaciones."
        acciones={
          <Link href="/agendar" asChild>
            <Button titulo="Agendar nueva cita" compacto />
          </Link>
        }
      />
      {nueva ? <Notice tipo="exito">¡Tu cita quedó confirmada! No se genera comprobante; el pago se realiza en el establecimiento.</Notice> : null}
      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} /> : null}
      {cargando && !datos ? <Cargando /> : null}
      {datos && !datos.length ? (
        <Vacio titulo="Aún no tienes citas" detalle="Agenda tu primera cita y aparecerá aquí." />
      ) : null}

      <View style={{ gap: 12 }}>
        {(datos ?? []).map((c) => (
          <TarjetaCita
            key={c.id}
            cita={c}
            abierta={abierta === c.id}
            puedeCancelar={puedeCancelar(c, configuracion)}
            margenHoras={configuracion.margenCancelacionHoras}
            onAbrir={() => setAbierta(abierta === c.id ? null : c.id)}
            onCancelada={() => {
              setAbierta(null);
              recargar();
            }}
          />
        ))}
      </View>
    </>
  );
}

function TarjetaCita({
  cita,
  abierta,
  puedeCancelar: permitido,
  margenHoras,
  onAbrir,
  onCancelada,
}: {
  cita: Cita;
  abierta: boolean;
  puedeCancelar: boolean;
  margenHoras: number;
  onAbrir: () => void;
  onCancelada: () => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string>();
  const [cargando, setCargando] = useState(false);
  const total = cita.servicios.reduce((a, s) => a + s.costo, 0);

  const cancelar = async () => {
    setCargando(true);
    setError(undefined);
    try {
      await cancelarCita(cita.id, motivo);
      onCancelada();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo cancelar.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <Card style={{ gap: 8 }}>
      <View style={styles.fila}>
        <Text style={styles.titulo}>{cita.servicios.map((s) => s.nombre).join(' + ')}</Text>
        <Badge tipo={TIPO_ESTADO[cita.estado]} texto={ETIQUETA_ESTADO[cita.estado]} />
      </View>
      <Text style={styles.sub}>{formatoRango(cita.inicio, cita.fin)}</Text>
      <Text style={styles.sub}>Total: {dinero(total)}</Text>
      {cita.estado === 'Cancelada' && cita.motivoCancelacion ? <Text style={styles.sub}>Motivo: {cita.motivoCancelacion}</Text> : null}

      {cita.estado === 'Confirmada' ? (
        !permitido ? (
          <Notice tipo="aviso">Ya no es posible cancelar con esta anticipación (mínimo {margenHoras} h); comunícate con la clínica.</Notice>
        ) : abierta ? (
          <View style={{ marginTop: 8 }}>
            <Field etiqueta="Motivo de la cancelación" placeholder="Cuéntanos por qué cancelas" multiline value={motivo} onChangeText={setMotivo} maxLength={255} />
            {error ? <Notice tipo="error">{error}</Notice> : null}
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Button variante="peligro" compacto titulo="Cancelar cita" deshabilitado={!motivo.trim()} cargando={cargando} onPress={cancelar} />
              <Button variante="secundario" compacto titulo="Mantener cita" onPress={onAbrir} />
            </View>
          </View>
        ) : (
          <View style={{ alignSelf: 'flex-start' }}>
            <Button variante="secundario" compacto titulo="Cancelar…" onPress={onAbrir} />
          </View>
        )
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' },
  titulo: { fontSize: 16, fontWeight: 'bold', color: colors.texto, flex: 1 },
  sub: { fontSize: 13, color: colors.textoSecundario },
});
