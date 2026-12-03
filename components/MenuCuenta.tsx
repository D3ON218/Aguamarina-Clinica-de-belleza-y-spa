import { usePathname, useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { colors, radius, shadow } from '@/constants/theme';
import { cerrarSesion } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { PANEL_ADMIN } from '@/lib/menus';
import { menuAbiertoAhora, recordarSeleccion, setMenuAbierto, ultimaSeleccion, useMenuAbierto } from '@/lib/menuEstado';
import { setIdioma, setTema, usePrefs, type Tema } from '@/lib/prefs';
import type { UsuarioPublico } from '@/lib/types';
import { dataset } from '@/lib/web';

const TEMAS: { valor: Tema; icono: string; clave: 'tema.c.claro' | 'tema.c.oscuro' | 'tema.c.sistema' }[] = [
  { valor: 'claro', icono: '☀', clave: 'tema.c.claro' },
  { valor: 'oscuro', icono: '☾', clave: 'tema.c.oscuro' },
  { valor: 'sistema', icono: '◐', clave: 'tema.c.sistema' },
];

const ALTO_FILA = 46;
const SUAVE = 'transform 260ms cubic-bezier(.4,0,.2,1), opacity 200ms';

/**
 * Fondo turquesa que se desliza hasta la opción seleccionada (`indice`; -1 = ninguna).
 * Recuerda la posición anterior para animar también si la pantalla se vuelve a montar al navegar.
 */
function Deslizante({ clave, indice, total, vertical, children, style }: { clave: string; indice: number; total: number; vertical?: boolean; children: ReactNode; style?: object }) {
  const [pos, setPos] = useState(Math.max(0, ultimaSeleccion(clave) ?? indice));
  useEffect(() => {
    const id = requestAnimationFrame(() => { if (indice >= 0) { setPos(indice); recordarSeleccion(clave, indice); } });
    return () => cancelAnimationFrame(id);
  }, [clave, indice]);
  const pastilla = vertical
    ? { borderRadius: 10, top: 0, left: 0, right: 0, height: ALTO_FILA, transform: [{ translateY: pos * ALTO_FILA }] }
    : { top: 3, bottom: 3, left: 3, width: `calc((100% - 6px) / ${total})`, transform: [{ translateX: `${pos * 100}%` }] };
  return (
    <View style={[{ position: 'relative' }, style]}>
      <View pointerEvents="none" style={[styles.pastilla, pastilla, { opacity: indice >= 0 ? 1 : 0, transition: SUAVE } as never]} />
      {children}
    </View>
  );
}

/** Contenido del menú: quién eres, idioma, tema, Mi perfil y Salir. Lo comparten el desplegable de escritorio y el panel móvil. */
export function OpcionesCuenta({ usuario, alNavegar, alSalir }: { usuario: UsuarioPublico; alNavegar: () => void; alSalir: () => void }) {
  const { tema, idioma } = usePrefs();
  const t = useT();
  const router = useRouter();
  const ruta = usePathname();
  return (
    <View>
      <View style={styles.quien}>
        <Avatar usuario={usuario} tam={44} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={styles.nombre}>{usuario.nombre} {usuario.apellido}</Text>
          <Text numberOfLines={1} style={styles.rol}>{usuario.rol === 'admin' ? t('cuenta.admin') : t('cuenta.cliente')} · {usuario.correo}</Text>
        </View>
      </View>

      <Text style={styles.etiqueta}>{t('cuenta.idioma')}</Text>
      <Deslizante clave="idioma" indice={idioma === 'es' ? 0 : 1} total={2} style={styles.segmentos}>
        {(['es', 'en'] as const).map((l) => (
          <Pressable key={l} accessibilityRole="radio" accessibilityState={{ selected: idioma === l }} onPress={() => setIdioma(l)} style={styles.segmento}>
            <Text style={[styles.segmentoTexto, idioma === l && styles.segmentoTextoActivo]}>{l === 'es' ? 'Español' : 'English'}</Text>
          </Pressable>
        ))}
      </Deslizante>

      <Text style={styles.etiqueta}>{t('cuenta.tema')}</Text>
      <Deslizante clave="tema" indice={TEMAS.findIndex((o) => o.valor === tema)} total={TEMAS.length} style={styles.segmentos}>
        {TEMAS.map((o) => (
          <Pressable key={o.valor} accessibilityRole="radio" accessibilityState={{ selected: tema === o.valor }} onPress={() => setTema(o.valor)} style={styles.segmento}>
            <Text style={[styles.segmentoTexto, tema === o.valor && styles.segmentoTextoActivo]}>{o.icono} {t(o.clave)}</Text>
          </Pressable>
        ))}
      </Deslizante>

      {usuario.rol === 'admin' ? (
        <>
          <View style={styles.separador} />
          <Text style={[styles.etiqueta, { marginTop: 0 }]}>{t('cuenta.panel')}</Text>
          <Deslizante clave="panel" vertical indice={PANEL_ADMIN.findIndex((e) => ruta.startsWith(e.href))} total={PANEL_ADMIN.length}>
            {PANEL_ADMIN.map((e) => {
              const activa = ruta.startsWith(e.href);
              return (
                <Pressable key={e.href} accessibilityRole="link" accessibilityState={{ selected: activa }} onPress={() => { alNavegar(); router.push(e.href as never); }} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.fila, styles.filaLista, hovered && !activa && styles.filaHover]}>
                  <Text style={[styles.filaTexto, activa && styles.filaTextoActiva]}>{t(e.clave)}</Text>
                </Pressable>
              );
            })}
          </Deslizante>
        </>
      ) : null}

      <View style={styles.separador} />
      <Pressable accessibilityRole="link" onPress={() => { alNavegar(); router.push('/perfil'); }} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.fila, styles.filaFondo, hovered && styles.filaHover, ruta === '/perfil' && styles.filaActiva]}>
        <IconoUsuario activo={ruta === '/perfil'} />
        <Text style={[styles.filaTexto, ruta === '/perfil' && styles.filaTextoActiva]}>{t('cuenta.perfil')}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => { cerrarSesion(); alSalir(); }} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.fila, hovered && styles.filaHover]}>
        <IconoSalir />
        <Text style={styles.filaTexto}>{t('nav.salir')}</Text>
      </Pressable>
    </View>
  );
}

/** Icono de usuario (silueta de persona). */
function IconoUsuario({ activo }: { activo?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ color: activo ? '#fff' : colors.texto, flexShrink: 0, transition: 'color 200ms' }}>
      <circle cx={12} cy={8} r={4} />
      <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
    </svg>
  );
}

/** Icono de cerrar sesión (puerta con flecha de salida). */
function IconoSalir() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ color: colors.texto, flexShrink: 0 }}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}

/**
 * Escritorio: botón con foto/inicial + nombre + hamburguesa que abre un desplegable (se cierra al
 * hacer clic fuera, con Esc o al navegar). Idioma y tema viven aquí cuando hay sesión.
 */
export function MenuCuenta({ usuario, alSalir }: { usuario: UsuarioPublico; alSalir: () => void }) {
  const abierto = useMenuAbierto();
  const setAbierto = (v: boolean | ((a: boolean) => boolean)) => setMenuAbierto(typeof v === 'function' ? v(menuAbiertoAhora()) : v);
  // Si el menú ya estaba abierto al montarse (se navegó con él abierto) no se repite la animación de entrada.
  const [animar, setAnimar] = useState(!abierto);
  const t = useT();
  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false); };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [abierto]);

  return (
    <View style={{ position: 'relative', zIndex: 30 }}>
      {abierto ? <Pressable accessibilityLabel={t('cuenta.menu')} onPress={() => setAbierto(false)} style={FONDO} /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('cuenta.menu')}
        {...({ 'aria-expanded': abierto, 'aria-haspopup': 'menu' } as object)}
        onPress={() => { setAnimar(true); setAbierto((a) => !a); }}
        style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.boton, (hovered || abierto) && styles.botonActivo]}>
        <Avatar usuario={usuario} tam={38} />
        <Text numberOfLines={1} style={styles.botonNombre}>{usuario.nombre}</Text>
        <View style={styles.lineas}>
          <View style={styles.linea} /><View style={styles.linea} /><View style={styles.linea} />
        </View>
      </Pressable>
      {abierto ? (
        <View {...(animar ? dataset({ anim: 'rise' }) : {})} accessibilityRole="menu" style={styles.desplegable}>
          <OpcionesCuenta usuario={usuario} alNavegar={() => undefined} alSalir={() => { setAbierto(false); alSalir(); }} />
        </View>
      ) : null}
    </View>
  );
}

/** Capa transparente que cubre la pantalla para cerrar el menú al hacer clic fuera (position: fixed solo existe en web). */
const FONDO = { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1 } as never;

const styles = StyleSheet.create({
  boton: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5, paddingLeft: 6, paddingRight: 12, borderRadius: 999, borderWidth: 1, borderColor: colors.borde, zIndex: 2, cursor: 'pointer' } as never,
  botonActivo: { backgroundColor: colors.acentoSuave, borderColor: colors.acentoFuerte },
  botonNombre: { color: colors.texto, fontSize: 15, fontWeight: '600', maxWidth: 120 },
  lineas: { gap: 3 },
  linea: { width: 14, height: 2, borderRadius: 1, backgroundColor: colors.texto },
  desplegable: { position: 'absolute', top: 56, right: 0, width: 320, maxHeight: 'calc(100vh - 90px)', overflowY: 'auto',  padding: 14, backgroundColor: colors.superficie, borderRadius: radius.tarjeta, borderWidth: 1, borderColor: colors.borde, zIndex: 3, ...shadow.tarjeta } as never,
  quien: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 12, marginBottom: 4, borderBottomWidth: 1, borderBottomColor: colors.borde },
  nombre: { color: colors.texto, fontSize: 15, fontWeight: '700' },
  rol: { color: colors.textoSecundario, fontSize: 12, marginTop: 2 },
  etiqueta: { color: colors.textoTenue, fontSize: 11, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', marginTop: 10, marginBottom: 6 },
  segmentos: { flexDirection: 'row', borderWidth: 1, borderColor: colors.borde, borderRadius: 999, padding: 3, gap: 2 },
  segmento: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 999 },
  pastilla: { position: 'absolute', backgroundColor: colors.acentoFuerte, borderRadius: 999 },
  segmentoTexto: { color: colors.textoSecundario, fontSize: 12, fontWeight: '600', transition: 'color 200ms' } as never,
  segmentoTextoActivo: { color: colors.textoSobreOscuro },
  separador: { height: 1, backgroundColor: colors.borde, marginVertical: 12 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 10, borderRadius: 10 },
  filaHover: { backgroundColor: colors.acentoSuave },
  filaActiva: { backgroundColor: colors.acentoFuerte },
  filaFondo: { transition: 'background-color 220ms' } as never,
  filaLista: { height: ALTO_FILA, paddingVertical: 0, borderRadius: 10 },
  filaTextoActiva: { color: colors.textoSobreOscuro },
  filaTexto: { color: colors.texto, fontSize: 14, fontWeight: '600', transition: 'color 200ms' } as never,
});
