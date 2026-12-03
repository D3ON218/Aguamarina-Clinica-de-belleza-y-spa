import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Dialogo } from '@/components/ui/Dialogo';
import { Badge, Cargando, ErrorCarga, Notice, Vacio } from '@/components/ui/Feedback';
import { Card, PageHeader } from '@/components/ui/Layout';
import { colors, radius } from '@/constants/theme';
import { useAsync } from '@/hooks/useAsync';
import { ApiError, cancelarApartado, obtenerMisApartados, obtenerTicketApartado } from '@/lib/api';
import { armarTicket } from '@/lib/ticket';
import { dinero } from '@/lib/format';
import { useDb } from '@/lib/store';
import type { Apartado, EstadoApartado, Venta } from '@/lib/types';

/**
 * Click & collect · Mis apartados. La clienta ve lo que apartó, hasta cuándo se lo guardan y puede cancelarlo mientras esté pendiente.
 * El pago no se hace aquí: lo confirma la administradora cuando la clienta recoge sus productos en la clínica.
 */
const TIPO: Record<EstadoApartado, 'exito' | 'info' | 'error' | 'aviso'> = { Pendiente: 'aviso', Entregado: 'exito', Cancelado: 'error', Vencido: 'info' };
const ETIQUETA: Record<EstadoApartado, string> = { Pendiente: 'Listo para recoger', Entregado: 'Entregado', Cancelado: 'Cancelado', Vencido: 'Perdido' };
const hastaDia = (iso: string) => `${new Date(iso).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}`;
const fecha = (iso: string) => new Date(iso).toLocaleString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

export default function MisApartados() {
  const { nuevo } = useLocalSearchParams<{ nuevo?: string }>();
  const db = useDb();
  const { datos, cargando, error, recargar } = useAsync(() => obtenerMisApartados(), [db.revision]);

  return (
    <>
      <PageHeader
        sobretitulo="Mi cuenta"
        titulo="Mis apartados"
        descripcion="Productos que apartaste para recoger en la clínica."
        acciones={<Link href="/catalogo" asChild><Button titulo="Ver productos" compacto /></Link>}
      />
      {nuevo ? <Notice tipo="exito">¡Listo! Apartamos tus productos. Pasa por ellos a la clínica: el pago se hace ahí, al recogerlos.</Notice> : null}
      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} /> : null}
      {cargando && !datos ? <Cargando /> : null}
      {datos && !datos.apartados.length ? <Vacio titulo="Aún no has apartado nada" detalle="Elige un producto en el catálogo y apártalo; lo recoges y pagas en la clínica." /> : null}
      <View style={{ gap: 12 }}>
        {(datos?.apartados ?? []).map((a) => <TarjetaApartado key={a.id} apartado={a} alCambiar={recargar} />)}
      </View>
    </>
  );
}

function TarjetaApartado({ apartado: a, alCambiar }: { apartado: Apartado; alCambiar: () => void }) {
  const [confirmando, setConfirmando] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string>();
  const [ticket, setTicket] = useState<Venta | null>(null);
  const [cargandoTicket, setCargandoTicket] = useState(false);

  const verTicket = async () => {
    setCargandoTicket(true);
    setError(undefined);
    try {
      setTicket((await obtenerTicketApartado(a.id)).venta);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo abrir el ticket.');
    } finally {
      setCargandoTicket(false);
    }
  };

  const cancelar = async () => {
    setCargando(true);
    setError(undefined);
    try {
      await cancelarApartado(a.id);
      alCambiar();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo cancelar.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <Card style={{ gap: 8 }}>
      <View style={styles.fila}>
        <Text style={styles.titulo}>{a.lineas.map((l) => `${l.cantidad} × ${l.nombre}`).join(', ')}</Text>
        <Badge tipo={TIPO[a.estado]} texto={ETIQUETA[a.estado]} />
      </View>
      <Text style={styles.sub}>Total: {dinero(a.total)}</Text>
      {a.estado === 'Pendiente' ? <Text style={styles.sub}>Te lo guardamos hasta el {hastaDia(a.venceEn)}. Pagas al recogerlo.</Text> : null}
      {a.estado === 'Entregado' && a.resueltoEn ? <Text style={styles.sub}>Entregado el {fecha(a.resueltoEn)}.</Text> : null}
      {a.estado === 'Vencido' ? <Text style={styles.sub}>Pasaron los 3 días sin recogerlo: el apartado se perdió y la compra quedó cancelada. Las piezas volvieron a la tienda; puedes apartarlas de nuevo.</Text> : null}
      {a.estado === 'Cancelado' && a.nota ? <Text style={styles.sub}>{a.nota}</Text> : null}
      {error ? <Notice tipo="error">{error}</Notice> : null}
      {a.estado === 'Entregado' && a.idVenta ? <View style={{ flexDirection: 'row' }}><Button compacto variante="secundario" titulo="Ver mi ticket" cargando={cargandoTicket} onPress={verTicket} /></View> : null}
      {ticket ? (
        <Dialogo titulo="Mi ticket" alCerrar={() => setTicket(null)} cerrarAlFondo conX>
          <View style={styles.papel}><Text style={styles.ticket}>{armarTicket(ticket)}</Text></View>
          <View style={{ flexDirection: 'row', marginTop: 12 }}><Button variante="secundario" titulo="Cerrar" onPress={() => setTicket(null)} /></View>
        </Dialogo>
      ) : null}
      {a.estado === 'Pendiente' ? (
        confirmando ? (
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Button variante="peligro" compacto titulo="Sí, cancelar apartado" cargando={cargando} onPress={cancelar} />
            <Button variante="secundario" compacto titulo="Conservarlo" onPress={() => setConfirmando(false)} />
          </View>
        ) : (
          <View style={{ alignSelf: 'flex-start' }}><Button variante="secundario" compacto titulo="Cancelar…" onPress={() => setConfirmando(true)} /></View>
        )
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  papel: { backgroundColor: colors.perla, borderRadius: radius.tarjeta, padding: 14, borderWidth: 1, borderColor: colors.borde },
  ticket: { fontFamily: 'monospace', fontSize: 13, color: colors.texto, lineHeight: 20 },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' },
  titulo: { fontSize: 16, fontWeight: 'bold', color: colors.texto, flex: 1 },
  sub: { fontSize: 13, color: colors.textoSecundario },
});
