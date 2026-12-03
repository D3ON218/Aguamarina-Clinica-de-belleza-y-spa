import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Estrellas } from '@/components/Estrellas';
import { Button } from '@/components/ui/Button';
import { Casilla } from '@/components/ui/Casilla';
import { Dialogo } from '@/components/ui/Dialogo';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Feedback';
import { colors, radius } from '@/constants/theme';
import { useAsync } from '@/hooks/useAsync';
import { useSession } from '@/hooks/useSession';
import { ApiError, enviarResena, obtenerCitasPorResenar, type CitaPorResenar } from '@/lib/api';
import { formatoFechaLarga } from '@/lib/dates';
import { useDb } from '@/lib/store';

/**
 * Aviso dentro de la página para clientas: cuando el sistema calcula que una cita ya debió terminar y todavía no tiene reseña,
 * pregunta cómo fue. Solo aparece si la administradora marcó la cita como FINALIZADA. Pasos: 1) confirmar que asistió, 2) calificar de 1 a 5 estrellas,
 * 3) reseña corta (opcional). Si dice que NO asistió (la administradora pudo equivocarse), se disculpa, la deja en el inicio y no vuelve a preguntar por esa cita.
 * "Ahora no" lo oculta mientras dure la visita; volverá a aparecer en la siguiente.
 */
const CLAVE_OMITIDAS = 'am_resena_no_asistio';
const leerOmitidas = (): string[] => { try { return JSON.parse(localStorage.getItem(CLAVE_OMITIDAS) ?? '[]') as string[]; } catch { return []; } };
const guardarOmitida = (id: string) => { try { localStorage.setItem(CLAVE_OMITIDAS, JSON.stringify([...leerOmitidas(), id])); } catch { /* sin almacenamiento: solo se oculta en esta visita */ } };

export function AvisoResena() {
  const db = useDb();
  const { usuario, rol } = useSession();
  const pendientes = useAsync(() => (rol === 'cliente' ? obtenerCitasPorResenar() : Promise.resolve([] as CitaPorResenar[])), [db.revision, usuario?.id]);
  const [ocultas, setOcultas] = useState<string[]>(leerOmitidas);
  const [abierta, setAbierta] = useState(false);

  const cita = (pendientes.datos ?? []).find((c) => !ocultas.includes(c.idCita));
  if (rol !== 'cliente' || !cita) return null;

  return (
    <>
      {abierta ? null : <View accessibilityRole="alert" style={styles.aviso}>
        <Text style={styles.titulo}>¿Cómo fue tu cita?</Text>
        <Text style={styles.texto}>{cita.servicios.join(', ')} · {formatoFechaLarga(cita.inicio)}</Text>
        <View style={styles.botones}>
          <Button titulo="Contar cómo me fue" onPress={() => setAbierta(true)} />
          <Button variante="fantasma" titulo="Ahora no" onPress={() => setOcultas((o) => [...o, cita.idCita])} />
        </View>
      </View>}
      {abierta ? <DialogoResena key={cita.idCita} cita={cita} alCerrar={() => setAbierta(false)} alNoAsistio={() => { guardarOmitida(cita.idCita); setOcultas((o) => [...o, cita.idCita]); setAbierta(false); }} alTerminar={() => { setAbierta(false); setOcultas((o) => [...o, cita.idCita]); pendientes.recargar(); }} /> : null}
    </>
  );
}

function DialogoResena({ cita, alCerrar, alNoAsistio, alTerminar }: { cita: CitaPorResenar; alCerrar: () => void; alNoAsistio: () => void; alTerminar: () => void }) {
  const router = useRouter();
  const [paso, setPaso] = useState<'asistencia' | 'calificar' | 'gracias' | 'noasistio'>('asistencia');
  const [estrellas, setEstrellas] = useState(0);
  const [comentario, setComentario] = useState('');
  const [mostrarFoto, setMostrarFoto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string>();

  // Tras la disculpa se olvida esta cita (no se vuelve a preguntar) y se regresa al inicio.
  const salir = () => { alNoAsistio(); router.replace('/'); };

  const enviar = async () => {
    if (!estrellas) return setError('Elige cuántas estrellas das a la atención.');
    setEnviando(true);
    setError(undefined);
    try {
      await enviarResena({ idCita: cita.idCita, calificacion: estrellas, comentario: comentario.trim() || undefined, mostrarFoto });
      setPaso('gracias');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo enviar tu reseña.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Dialogo titulo={paso === 'gracias' ? '¡Gracias por tu opinión!' : paso === 'noasistio' ? 'Lamentamos el inconveniente' : '¿Cómo fue tu cita?'} alCerrar={paso === 'gracias' ? alTerminar : paso === 'noasistio' ? salir : alCerrar} ancho={460}>
      {paso === 'noasistio' ? (
        <View style={{ gap: 12, marginTop: 4, alignItems: 'center' }}>
          <Text accessibilityLabel="Carita triste" style={styles.carita}>:(</Text>
          <Text style={[styles.pregunta, { textAlign: 'center' }]}>Comunícate con la clínica para obtener ayuda al respecto.</Text>
          <Button titulo="Entendido" onPress={salir} />
        </View>
      ) : null}
      {paso !== 'noasistio' ? <Text style={styles.texto}>{cita.servicios.join(', ')} · {formatoFechaLarga(cita.inicio)}</Text> : null}

      {paso === 'asistencia' ? (
        <View style={{ gap: 12, marginTop: 12 }}>
          <Text style={styles.pregunta}>¿Confirmas que asististe a esta cita?</Text>
          <View style={styles.botones}>
            <Button compacto titulo="Sí, asistí" onPress={() => setPaso('calificar')} />
            <Button compacto variante="secundario" titulo="No asistí" onPress={() => setPaso('noasistio')} />
          </View>
        </View>
      ) : null}

      {paso === 'calificar' ? (
        <View style={{ gap: 12, marginTop: 12 }}>
          <Text style={styles.pregunta}>¿Qué calificación das a la atención?</Text>
          <Estrellas valor={estrellas} onChange={(n) => { setEstrellas(n); setError(undefined); }} tam={34} />
          <Field etiqueta="Cuéntanos más (opcional)" multiline maxLength={500} value={comentario} onChangeText={setComentario} placeholder="Una reseña corta ayuda a otras personas" />
          <Casilla texto="Mostrar mi foto de perfil junto a mi reseña" valor={mostrarFoto} onChange={setMostrarFoto} />
          <Text style={styles.nota}>Tu reseña podría mostrarse en la página de inicio con tu nombre y la inicial de tu apellido, nunca con tu correo.</Text>
          {error ? <Notice tipo="error">{error}</Notice> : null}
          <View style={styles.botones}>
            <Button compacto titulo="Enviar reseña" cargando={enviando} onPress={enviar} />
            <Button compacto variante="fantasma" titulo="Cancelar" onPress={alCerrar} />
          </View>
        </View>
      ) : null}

      {paso === 'gracias' ? (
        <View style={{ gap: 12, marginTop: 12 }}>
          <Text style={styles.pregunta}>Tu reseña se guardó. Nos ayuda a seguir mejorando.</Text>
          <View style={styles.botones}><Button compacto titulo="Cerrar" onPress={alTerminar} /></View>
        </View>
      ) : null}
    </Dialogo>
  );
}

const styles = StyleSheet.create({
  aviso: { position: 'fixed', left: 20, right: 20, bottom: 20, zIndex: 40, maxWidth: 440, backgroundColor: colors.superficie, borderWidth: 1, borderColor: colors.borde, borderRadius: radius.tarjeta, padding: 24, gap: 8, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } } as never,
  titulo: { fontSize: 21, fontWeight: 'bold', color: colors.texto },
  carita: { fontSize: 64, lineHeight: 76, fontWeight: '300', color: colors.textoSecundario, transform: [{ rotate: '90deg' }] },
  texto: { fontSize: 15, color: colors.textoSecundario },
  pregunta: { fontSize: 15, fontWeight: '600', color: colors.texto },
  nota: { fontSize: 12, color: colors.textoSecundario },
  botones: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 },
});
