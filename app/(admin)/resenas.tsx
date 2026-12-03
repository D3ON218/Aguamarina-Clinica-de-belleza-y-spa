import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Estrellas } from '@/components/Estrellas';
import { Badge, Cargando, ErrorCarga, Notice } from '@/components/ui/Feedback';
import { Card, PageHeader } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { useAsync } from '@/hooks/useAsync';
import { ApiError, destacarResena, obtenerResenasAdmin } from '@/lib/api';
import { formatoFechaLarga } from '@/lib/dates';
import { useDb } from '@/lib/store';

/**
 * Reseñas de las clientas (administradora). El corazón marca una reseña como destacada: solo esas se muestran en la página de inicio,
 * en «Lo que dicen quienes nos visitan». Volver a tocarlo la quita.
 */
export default function Resenas() {
  const db = useDb();
  const { datos, cargando, error, recargar } = useAsync(() => obtenerResenasAdmin(), [db.revision]);
  const [aviso, setAviso] = useState<string>();

  const alternar = async (id: string, destacada: boolean) => {
    setAviso(undefined);
    try {
      await destacarResena(id, !destacada);
      recargar();
    } catch (e) {
      setAviso(e instanceof ApiError ? e.message : 'No se pudo actualizar la reseña.');
    }
  };

  return (
    <>
      <PageHeader sobretitulo="Administración" titulo="Reseñas" descripcion="Lo que opinan los clientes. Toca el corazón para destacar una reseña en la página de inicio." />
      {datos?.total ? <Text style={styles.resumen}>{datos.total} {datos.total === 1 ? 'reseña' : 'reseñas'} · promedio {datos.promedio?.toFixed(1)} de 5</Text> : null}
      {aviso ? <Notice tipo="error">{aviso}</Notice> : null}
      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} /> : null}
      {cargando && !datos ? <Cargando /> : null}
      {datos && !datos.resenas.length ? <Card><Text style={styles.sub}>Aún no hay reseñas. Aparecerán cuando los clientes califiquen sus citas.</Text></Card> : null}

      <View style={{ gap: 12 }}>
        {(datos?.resenas ?? []).map((r) => (
          <Card key={r.id} style={[styles.fila, r.destacada && { borderWidth: 1, borderColor: colors.acentoFuerte }]}>
            <View style={{ flex: 1, gap: 4, minWidth: 220 }}>
              <View style={styles.cabecera}>
                <Estrellas valor={r.calificacion} tam={18} />
                {r.destacada ? <Badge tipo="exito" texto="Destacada en el inicio" /> : null}
              </View>
              <Text style={styles.nombre}>{r.cliente}{r.correo ? ` · ${r.correo}` : ''}</Text>
              <Text style={styles.sub}>{r.servicios.join(', ')}{r.fechaCita ? ` · cita del ${formatoFechaLarga(r.fechaCita)}` : ''}</Text>
              {r.comentario?.trim() ? <Text style={styles.comentario}>«{r.comentario.trim()}»</Text> : <Text style={styles.sub}>Sin comentario (solo calificación).</Text>}
              <Text style={styles.sub}>Escrita el {formatoFechaLarga(r.fecha)}</Text>
              {r.destacada && !r.comentario?.trim() ? <Text style={[styles.sub, { color: colors.aviso }]}>Sin comentario: no se mostrará en el inicio hasta que escriba uno.</Text> : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={r.destacada ? 'Quitar de destacadas' : 'Destacar en la página de inicio'}
              {...({ 'aria-pressed': r.destacada } as object)}
              onPress={() => alternar(r.id, r.destacada)}
              style={styles.corazon}>
              <svg viewBox="0 0 24 24" width={28} height={28} aria-hidden fill={r.destacada ? colors.peligro : 'none'} stroke={r.destacada ? colors.peligro : colors.textoSecundario} strokeWidth={1.9} strokeLinejoin="round" style={{ display: 'block' }}>
                <path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.8 6.6 4.8c2 0 3.5 1.1 5.4 3.2 1.9-2.1 3.4-3.2 5.4-3.2 3.2 0 5.2 3.2 3.9 6.5-1.8 4.6-9.3 9.2-9.3 9.2z" />
              </svg>
            </Pressable>
          </Card>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  resumen: { fontSize: 14, fontWeight: '600', color: colors.textoEtiqueta, marginBottom: 12 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: 16 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  nombre: { fontSize: 14, fontWeight: 'bold', color: colors.texto },
  sub: { fontSize: 12, color: colors.textoSecundario },
  comentario: { fontSize: 14, color: colors.textoEtiqueta, lineHeight: 20 },
  corazon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', cursor: 'pointer' } as never,
});
