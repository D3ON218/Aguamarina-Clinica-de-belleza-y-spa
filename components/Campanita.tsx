import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { colors, radius, shadow } from '@/constants/theme';
import { borrarAviso, borrarAvisos, obtenerAvisos, marcarAvisosLeidos, type Aviso } from '@/lib/api';
import { dataset } from '@/lib/web';

const ICONO: Record<Aviso['tipo'], { glifo: string; fondo: string; color: string }> = {
  contacto: { glifo: '✉', fondo: colors.infoFondo, color: colors.info },
  cita: { glifo: '✚', fondo: colors.exitoFondo, color: colors.exito },
  cancelacion: { glifo: '✕', fondo: colors.peligroFondo, color: colors.peligro },
  resena: { glifo: '★', fondo: colors.avisoFondo, color: colors.aviso },
  apartado: { glifo: '🛍', fondo: colors.infoFondo, color: colors.info },
};

/** "hace 5 min", "hace 2 h", "ayer" o la fecha. */
function hace(iso: string) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  if (min < 1440) return `hace ${Math.round(min / 60)} h`;
  if (min < 2880) return 'ayer';
  return new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
}

/**
 * Campanita de la administradora: avisos de mensajes de contacto, citas nuevas o canceladas y reseñas nuevas.
 * Se actualiza sola cada minuto y al volver a la pestaña. Un clic en un aviso lo marca como leído y, si tiene destino, lleva ahí.
 */
export function Campanita() {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const [abierta, setAbierta] = useState<string>();

  const cargar = useCallback(() => {
    obtenerAvisos().then((r) => { setAvisos(r.avisos); setNoLeidas(r.noLeidas); }).catch(() => undefined);
  }, []);
  useEffect(() => {
    cargar();
    const cada = setInterval(cargar, 60_000);
    const alVolver = () => { if (document.visibilityState === 'visible') cargar(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => { clearInterval(cada); document.removeEventListener('visibilitychange', alVolver); };
  }, [cargar]);
  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false); };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [abierto]);

  const leer = (a: Aviso) => {
    if (a.leida) return;
    setAvisos((l) => l.map((x) => (x.id === a.id ? { ...x, leida: true } : x)));
    setNoLeidas((n) => Math.max(0, n - 1));
    marcarAvisosLeidos(a.id).catch(cargar);
  };
  const tocar = (a: Aviso) => {
    leer(a);
    if (a.tipo === 'contacto') return setAbierta((x) => (x === a.id ? undefined : a.id));
    if (a.enlace) { setAbierto(false); router.push(a.enlace as never); }
  };
  const quitar = (a: Aviso) => {
    setAvisos((l) => l.filter((x) => x.id !== a.id));
    if (!a.leida) setNoLeidas((n) => Math.max(0, n - 1));
    borrarAviso(a.id).catch(cargar);
  };
  const limpiar = () => { setAvisos([]); setNoLeidas(0); borrarAvisos().catch(cargar); };
  const todoLeido = () => { setAvisos((l) => l.map((x) => ({ ...x, leida: true }))); setNoLeidas(0); marcarAvisosLeidos().catch(cargar); };

  return (
    <View style={{ position: 'relative', zIndex: 31 }}>
      {abierto ? <Pressable accessibilityLabel="Cerrar avisos" onPress={() => setAbierto(false)} style={FONDO} /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={noLeidas ? `Avisos: ${noLeidas} sin leer` : 'Avisos'}
        {...({ 'aria-expanded': abierto, 'aria-haspopup': 'dialog' } as object)}
        onPress={() => { setAbierto((a) => !a); if (!abierto) cargar(); }}
        style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.boton, (hovered || abierto) && styles.botonActivo]}>
        <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ color: colors.texto }}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {noLeidas ? <View style={styles.insignia}><Text style={styles.insigniaTexto}>{noLeidas > 9 ? '9+' : noLeidas}</Text></View> : null}
      </Pressable>

      {abierto ? (
        <View {...dataset({ anim: 'rise' })} accessibilityRole="none" {...({ role: 'dialog', 'aria-label': 'Avisos' } as object)} style={styles.panel}>
          <View style={styles.cabecera}>
            <Text style={styles.titulo}>Avisos</Text>
            <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              {noLeidas ? <Text accessibilityRole="button" onPress={todoLeido} style={styles.enlace}>Marcar todo como leído</Text> : null}
              {avisos.length ? <Text accessibilityRole="button" onPress={limpiar} style={[styles.enlace, { color: colors.peligro }]}>Limpiar todo</Text> : null}
            </View>
          </View>
          {avisos.length === 0 ? (
            <Text style={styles.vacio}>Todo al día, aún no hay avisos.</Text>
          ) : (
            <View style={styles.lista}>
              {avisos.map((a) => {
                const i = ICONO[a.tipo];
                const [correo, , ...resto] = a.tipo === 'contacto' ? a.detalle.split('\n') : [undefined, undefined, a.detalle];
                const texto = a.tipo === 'contacto' ? resto.join('\n') : a.detalle;
                const expandido = abierta === a.id;
                return (
                  // La fila NO es un botón que contenga otros botones (HTML no lo permite): el área del aviso y la ✕ son hermanos.
                  <View key={a.id} style={[styles.fila, { flexWrap: 'wrap' }, !a.leida && styles.filaNueva]}>
                    <Pressable accessibilityRole="button" onPress={() => tocar(a)} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.areaAviso, hovered && styles.filaHover]}>
                      <View style={[styles.icono, { backgroundColor: i.fondo }]}><Text style={{ color: i.color, fontSize: 15, fontWeight: '700' }}>{i.glifo}</Text></View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.filaTitulo, !a.leida && { fontWeight: '700' }]}>{a.titulo}</Text>
                        {a.tipo === 'contacto' && correo ? <Text style={styles.filaMeta}>{correo}</Text> : null}
                        <Text numberOfLines={expandido ? undefined : 2} style={styles.filaTexto}>{texto}</Text>
                        <Text style={styles.filaMeta}>{hace(a.fecha)}</Text>
                      </View>
                      {!a.leida ? <View style={styles.punto} /> : null}
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel="Quitar este aviso" onPress={() => quitar(a)} style={styles.quitar}><Text style={styles.quitarTexto}>✕</Text></Pressable>
                    {expandido && correo ? <View style={{ width: '100%', paddingLeft: 46 }}><View style={{ alignSelf: 'flex-start' }}><Button compacto variante="secundario" titulo="Responder por correo" onPress={() => void Linking.openURL(`mailto:${correo}`)} /></View></View> : null}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

/** Capa transparente que cubre la pantalla para cerrar el panel al hacer clic fuera (position: fixed solo existe en web). */
const FONDO = { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1 } as never;

const styles = StyleSheet.create({
  boton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.borde, alignItems: 'center', justifyContent: 'center', zIndex: 2, cursor: 'pointer' } as never,
  botonActivo: { backgroundColor: colors.acentoSuave, borderColor: colors.acentoFuerte },
  insignia: { position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: colors.peligro, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.superficie },
  insigniaTexto: { color: '#fff', fontSize: 11, fontWeight: '700' },
  panel: { position: 'absolute', top: 56, right: 0, width: 380, maxWidth: 'calc(100vw - 32px)', maxHeight: 'calc(100vh - 90px)', overflowY: 'auto', padding: 14, backgroundColor: colors.superficie, borderRadius: radius.tarjeta, borderWidth: 1, borderColor: colors.borde, zIndex: 3, ...shadow.tarjeta } as never,
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 },
  titulo: { fontSize: 17, fontWeight: 'bold', color: colors.texto },
  enlace: { fontSize: 13, color: colors.acentoFuerte, fontWeight: '600', textDecorationLine: 'underline' } as never,
  vacio: { fontSize: 14, color: colors.textoSecundario, textAlign: 'center', paddingVertical: 24 },
  lista: { gap: 4 },
  fila: { flexDirection: 'row', gap: 10, padding: 10, borderRadius: 12, alignItems: 'flex-start' },
  areaAviso: { flex: 1, flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderRadius: 8 },
  filaNueva: { backgroundColor: colors.acentoSuave },
  filaHover: { backgroundColor: colors.fondoClaro },
  icono: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  filaTitulo: { fontSize: 14, color: colors.texto, fontWeight: '600' },
  filaTexto: { fontSize: 13, lineHeight: 18, color: colors.textoSecundario },
  filaMeta: { fontSize: 12, color: colors.textoTenue },
  quitar: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', cursor: 'pointer' } as never,
  quitarTexto: { fontSize: 13, color: colors.textoSecundario, fontWeight: '600' },
  punto: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.acentoFuerte, marginTop: 4 },
});
