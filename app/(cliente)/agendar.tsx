import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Loto } from '@/components/Loto';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Cargando, Notice } from '@/components/ui/Feedback';
import { Card, Columnas, PageHeader } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { useAsync } from '@/hooks/useAsync';
import { useSession } from '@/hooks/useSession';
import { ApiError, agendarCita, obtenerCatalogo, obtenerHorariosDisponibles } from '@/lib/api';
import { claveDia, formatoFechaCorta, formatoFechaLarga, proximosDias, desdeClaveYHora } from '@/lib/dates';
import { dinero, duracion } from '@/lib/format';
import { useDb } from '@/lib/store';

/**
 * INT-04 · Agendar cita (CU-02/CU-04, ENT-04 "Solicitud de cita", SAL-02).
 *
 * Cumple RNF-05 (máx. 4 pasos desde el inicio): 1) servicio(s) · 2) fecha ·
 * 3) hora · 4) confirmar. Todo está en UNA pantalla para que el usuario vea el
 * resumen mientras elige (en web hay espacio; en móvil las tarjetas se apilan).
 *
 * Reglas aplicadas:
 *  - La HORA no se teclea: se elige entre los horarios que calcula la API (ALG-05).
 *  - Cuestionario incompleto → reserva bloqueada (RNB-01, RF-M01-04).
 *  - Choque al confirmar (alguien reservó antes) → la API responde 409 con los 3
 *    próximos horarios libres y se muestran como botones (ALG-07, RF-M03-03).
 */
const DIAS_VISIBLES = 21;

export default function Agendar() {
  const router = useRouter();
  const db = useDb();
  const { usuario } = useSession();
  const { servicio: servicioInicial } = useLocalSearchParams<{ servicio?: string }>();

  // Permite llegar desde el catálogo con /agendar?servicio=<id> (se lee al montar).
  const [ids, setIds] = useState<string[]>(servicioInicial ? [servicioInicial] : []);
  // Si llegó eligiendo un servicio, no se vuelve a pedir: solo se muestra en el resumen. Desde "Mis citas" sí se elige.
  const servicioFijo = Boolean(servicioInicial);
  const [fecha, setFecha] = useState(claveDia(new Date()));
  const [horaElegida, setHora] = useState<string | null>(null);
  const [alternativos, setAlternativos] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const [enviando, setEnviando] = useState(false);

  const catalogo = useAsync(() => obtenerCatalogo(), [db.revision]);
  const servicios = catalogo.datos?.servicios ?? [];

  const elegidos = servicios.filter((s) => ids.includes(s.id));
  const totalMin = elegidos.reduce((a, s) => a + s.duracionMin, 0);
  const totalPrecio = elegidos.reduce((a, s) => a + s.precio, 0);

  const horarios = useAsync(
    () => (ids.length ? obtenerHorariosDisponibles(fecha, ids) : Promise.resolve([] as string[])),
    [fecha, ids.join(','), db.revision],
  );

  // Si el horario elegido deja de estar libre tras recargar, deja de contar como elegido
  // (se DERIVA en vez de sincronizar con un effect: menos renders y sin estados incoherentes).
  const hora = horaElegida && horarios.datos?.includes(horaElegida) ? horaElegida : null;

  const alternarServicio = (id: string) => {
    setHora(null);
    setAlternativos([]);
    setError(undefined);
    setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const elegirAlternativo = (alt: string) => {
    // La API devuelve "HH:MM" (mismo día) o "YYYY-MM-DD HH:MM" (otro día).
    const [a, b] = alt.includes(' ') ? alt.split(' ') : [fecha, alt];
    setFecha(a);
    setHora(b);
    setAlternativos([]);
    setError(undefined);
  };

  const confirmar = async () => {
    if (!hora || !ids.length) return;
    setEnviando(true);
    setError(undefined);
    try {
      await agendarCita(fecha, hora, ids);
      router.replace({ pathname: '/mis-citas', params: { nueva: '1' } });
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setAlternativos((e.detalle?.alternativos as string[]) ?? []);
        setHora(null);
        horarios.recargar();
      }
      setError(e instanceof ApiError ? e.message : 'No se pudo agendar la cita.');
    } finally {
      setEnviando(false);
    }
  };

  const dias = proximosDias(DIAS_VISIBLES);

  if (usuario && !usuario.tieneCuestionario) {
    return (
      <View style={styles.previo}>
        <Loto ancho={110} />
        <Text accessibilityRole="header" style={styles.previoTitulo}>Antes de agendar, cuéntanos de ti</Text>
        <Text style={styles.previoTexto}>Para cuidarte mejor necesitamos conocer tus alergias, lesiones y padecimientos. Solo toma un par de minutos y la información se guarda de forma segura: únicamente la verá la clínica.</Text>
        <Button titulo="Llenar mi cuestionario" onPress={() => router.push('/perfil')} />
      </View>
    );
  }

  return (
    <>
      <PageHeader sobretitulo="Reservar" titulo="Agendar cita" descripcion={servicioFijo ? (elegidos[0] ? `${elegidos[0].nombre}: elige la fecha y un horario disponible.` : 'Elige la fecha y un horario disponible.') : 'Elige tus servicios, la fecha y un horario disponible.'} />
      <Columnas gap={20}>
        <View style={{ flex: 2, alignSelf: 'stretch', gap: 16 }}>
          {servicioFijo ? null : <Card style={{ gap: 12 }}>
            <Text style={styles.paso}>1 · Servicio(s)</Text>
            {catalogo.cargando && !catalogo.datos ? <Cargando /> : null}
            <View style={styles.wrap}>
              {servicios.map((s) => (
                <Chip key={s.id} texto={`${s.nombre} · ${dinero(s.precio)}`} activo={ids.includes(s.id)} onPress={() => alternarServicio(s.id)} />
              ))}
            </View>
          </Card>}

          <Card style={{ gap: 12 }}>
            <Text style={styles.paso}>{servicioFijo ? '1' : '2'} · Fecha</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {dias.map((d) => (
                <Chip
                  key={claveDia(d)}
                  texto={formatoFechaCorta(d)}
                  activo={fecha === claveDia(d)}
                  onPress={() => {
                    setFecha(claveDia(d));
                    setHora(null);
                    setAlternativos([]);
                    setError(undefined);
                  }}
                />
              ))}
            </ScrollView>
          </Card>

          <Card style={{ gap: 12 }}>
            <Text style={styles.paso}>{servicioFijo ? '2' : '3'} · Hora</Text>
            {ids.length && horarios.cargando && !horarios.datos ? <Cargando filas={1} /> : null}
            {ids.length && horarios.datos && !horarios.datos.length ? (
              <Notice tipo="aviso">No hay horarios libres para esa fecha. Prueba con otro día.</Notice>
            ) : null}
            <View style={styles.wrap}>
              {(ids.length ? horarios.datos ?? [] : []).map((h) => (
                <Chip key={h} texto={h} activo={hora === h} onPress={() => { setHora(h); setError(undefined); setAlternativos([]); }} />
              ))}
            </View>
            {error ? <Notice tipo="error">{error}</Notice> : null}
            {alternativos.length ? (
              <View style={{ gap: 8 }}>
                <Notice tipo="aviso">Ese horario ya fue ocupado. Te sugerimos estos:</Notice>
                <View style={styles.wrap}>
                  {alternativos.map((a) => (
                    <Chip
                      key={a}
                      texto={a.includes(' ') ? `${formatoFechaCorta(desdeClaveYHora(a.split(' ')[0], '00:00'))} ${a.split(' ')[1]}` : a}
                      onPress={() => elegirAlternativo(a)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </Card>
        </View>

        {/* Resumen (4 · Confirmar) */}
        <Card style={[styles.resumen, { alignSelf: 'stretch' }]}>
          <Text style={styles.paso}>{servicioFijo ? '3' : '4'} · Confirma tu cita</Text>
          {elegidos.length ? (
            <>
              {elegidos.map((s) => (
                <Text key={s.id} style={styles.linea}>
                  • {s.nombre}
                </Text>
              ))}
              <Text style={styles.linea}>Fecha: {formatoFechaLarga(desdeClaveYHora(fecha, '00:00'))}</Text>
              <Text style={styles.linea}>Hora: {hora ?? '—'}</Text>
              <Text style={styles.linea}>Duración total: {duracion(totalMin)}</Text>
              <Text style={styles.total}>{dinero(totalPrecio)}</Text>
              <Text style={styles.ayuda}>El pago se realiza en el establecimiento al recibir el servicio.</Text>
            </>
          ) : (
            <Text style={styles.ayuda}>Aquí verás el resumen de tu cita.</Text>
          )}
          <Button bloque titulo="Confirmar cita" deshabilitado={!hora || !ids.length} cargando={enviando} onPress={confirmar} />
          <Link href="/mis-citas" style={styles.enlace}>
            Ver mis citas
          </Link>
        </Card>
      </Columnas>
    </>
  );
}

const styles = StyleSheet.create({
  previo: { alignItems: 'center', gap: 12, alignSelf: 'center', maxWidth: 560, width: '100%', marginTop: 24, padding: 32, borderRadius: 20, borderWidth: 1, borderColor: colors.borde, backgroundColor: colors.superficie },
  previoTitulo: { fontSize: 24, fontWeight: 'bold', color: colors.texto, textAlign: 'center' },
  previoTexto: { fontSize: 16, lineHeight: 24, color: colors.textoSecundario, textAlign: 'center', marginBottom: 6 },
  paso: { fontSize: 15, fontWeight: 'bold', color: colors.texto },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ayuda: { fontSize: 12, color: colors.textoSecundario },
  resumen: { flex: 1, gap: 8, minWidth: 260 },
  linea: { fontSize: 14, color: colors.textoEtiqueta },
  total: { fontSize: 26, fontWeight: 'bold', color: colors.primario, marginVertical: 6 },
  enlace: { color: colors.primario, fontWeight: '600', fontSize: 13, textAlign: 'center', marginTop: 4 },
});
