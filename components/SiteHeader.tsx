import { Link, usePathname, useRouter } from 'expo-router';
import { useLayoutEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Campanita } from '@/components/Campanita';
import { MenuCuenta, OpcionesCuenta } from '@/components/MenuCuenta';
import { Preferencias } from '@/components/Preferencias';
import { Container } from '@/components/ui/Layout';
import { colors, fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/useLayout';
import { useSession } from '@/hooks/useSession';
import { cerrarSesion } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { imagenes } from '@/lib/imagenes';
import type { Rol } from '@/lib/types';
import { dataset } from '@/lib/web';

import type { Enlace } from '@/lib/menus';

/** Último desplazamiento calculado de la marca: al cambiar de página el encabezado se vuelve a montar y parte de aquí (así no "entra" desde la izquierda). */
let despGuardado = 0;

/** Menús por rol (mapas de navegación del diseño, sección 6.1). */
const LOGO_W = 150;
const RELACION = 1500 / 541; // proporción de la imagen de la sirena

const MENUS: Record<'publico' | Rol, Enlace[]> = {
  publico: [{ clave: 'nav.inicio', href: '/' }, { clave: 'nav.catalogo', href: '/catalogo-publico' }],
  cliente: [{ clave: 'nav.inicio', href: '/' }, { clave: 'nav.catalogo', href: '/catalogo' }, { clave: 'nav.agendar', href: '/agendar' }, { clave: 'nav.citas', href: '/mis-citas' }, { clave: 'nav.apartados', href: '/mis-apartados' }],
  // La administradora ve el sitio como lo vería una clienta; su gestión está en "Panel de administración" (menú de cuenta).
  admin: [{ clave: 'nav.inicio', href: '/' }, { clave: 'nav.catalogo', href: '/catalogo-publico' }],
};


/**
 * Barra superior. Escritorio: marca · enlaces · preferencias · sesión.
 * Móvil (< 640 px): marca · preferencias · botón hamburguesa; los enlaces y la sesión
 * se abren en un panel desplegable (se cierra al navegar). El menú se anuncia con
 * aria-expanded para lectores de pantalla.
 */
export function SiteHeader() {
  const { usuario, rol } = useSession();
  const ruta = usePathname();
  const router = useRouter();
  const { ancho } = useLayout();
  // Con enlaces + cuenta + zoom de escritorio la barra necesita ~1000 px; por debajo se usa el panel desplegable.
  const esMovil = ancho < 1000;
  const t = useT();
  const [abierto, setAbierto] = useState(false);
  // La marca se centra entre el borde izquierdo de la pantalla y el primer enlace (se mide en el DOM y se desplaza con transform).
  const barraRef = useRef<View>(null);
  const menuRef = useRef<View>(null);
  const [desp, setDespEstado] = useState(despGuardado);
  const setDesp = (v: number | ((d: number) => number)) => setDespEstado((d) => (despGuardado = typeof v === 'function' ? v(d) : v));
  useLayoutEffect(() => {
    const barra = barraRef.current as unknown as HTMLElement | null;
    // Se ubica la marca por su etiqueta (el Link asChild pisa refs, y el <a> es en línea: el transform va en el View interno).
    const marca = barra?.querySelector('[aria-label^="Agua Marina"]') as HTMLElement | null;
    const menu = menuRef.current as unknown as HTMLElement | null;
    if (esMovil || !barra || !marca || !menu) { setDesp(0); return; }
    let vueltas = 0;
    const medir = () => {
      const b = barra.getBoundingClientRect();
      const m = marca.getBoundingClientRect();
      const q = menu.getBoundingClientRect();
      const escala = b.width / (barra.offsetWidth || b.width) || 1; // el zoom de escritorio escala las medidas
      // Diferencia (en px de pantalla) entre el centro del hueco izquierdo y el centro actual de la marca.
      const falta = (q.left - b.left) / 2 - (m.left + m.width / 2 - b.left);
      if (Math.abs(falta) > 1 && vueltas++ < 8) {
        setDesp((d) => Math.max(-600, Math.min(600, d + falta / escala)));
        requestAnimationFrame(medir); // vuelve a medir hasta que el centro coincida
      }
    };
    medir();
    const obs = new ResizeObserver(() => { vueltas = 0; medir(); });
    [barra, marca, menu].forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [ancho, esMovil, usuario, rol]);
  const enlaces = MENUS[rol ?? 'publico'];

  const salir = () => { setAbierto(false); cerrarSesion(); router.replace('/'); };
  const enlace = (e: Enlace, bloque?: boolean) => {
    const activo = e.href === '/' ? ruta === '/' : ruta.startsWith(e.href);
    return (
      <Link key={e.href} href={e.href as never} asChild>
        <Pressable accessibilityRole="link" onPress={() => setAbierto(false)} style={StyleSheet.flatten([styles.enlace, bloque && styles.enlaceBloque, activo && styles.enlaceActivo])}>
          <Text style={[styles.enlaceTexto, activo && styles.enlaceTextoActivo]}>{t(e.clave)}</Text>
        </Pressable>
      </Link>
    );
  };

  // Con sesión: el menú de cuenta (foto/inicial + nombre + hamburguesa) concentra idioma, tema, perfil y salir.
  const campana = usuario ? <Campanita /> : null;
  const sesion = usuario ? (
    <>
      {campana}
      <MenuCuenta usuario={usuario} alSalir={salir} />
    </>
  ) : (
    <>
      <Link href="/login" asChild><Pressable accessibilityRole="link" onPress={() => setAbierto(false)} style={styles.salir}><Text style={styles.salirTexto}>{t('nav.entrar')}</Text></Pressable></Link>
      <Link href="/registro" asChild><Pressable accessibilityRole="link" onPress={() => setAbierto(false)} style={styles.cta}><Text style={styles.ctaTexto}>{t('nav.crear')}</Text></Pressable></Link>
    </>
  );

  return (
    <View ref={barraRef as never} {...dataset({ navbar: '1' })} style={styles.barra}>
      <Container style={styles.fila}>
        <Link href="/" asChild>
          <Pressable accessibilityRole="link" style={styles.marca}>
            {/* Misma marca que en el inicio de sesión: la sirena con el rótulo fino sobre la cola. */}
            <View accessibilityRole="image" accessibilityLabel="Agua Marina · Clínica de belleza y spa" style={{ width: LOGO_W, height: LOGO_W / RELACION, transform: [{ translateX: desp }] }}>
              <Image source={imagenes.sirena} resizeMode="contain" accessibilityLabel="" style={{ position: 'absolute', left: 0, top: 0, width: LOGO_W, height: LOGO_W / RELACION }} />
              <Text aria-hidden style={styles.rotulo}>AGUA{'\n'}MARINA</Text>
            </View>
          </Pressable>
        </Link>

        {!esMovil ? <View ref={menuRef as never} style={styles.menu}>{enlaces.map((e) => enlace(e))}</View> : <View style={{ flex: 1 }} />}
        {!usuario ? <Preferencias soloTema={esMovil} /> : null}
        {esMovil ? campana : null}
        {!esMovil ? <View style={styles.sesion}>{sesion}</View> : (
          <Pressable accessibilityRole="button" accessibilityLabel={t('nav.menu')} {...({ 'aria-expanded': abierto } as object)} onPress={() => setAbierto((a) => !a)} style={styles.hamburguesa}>
            <View style={[styles.linea, abierto && { transform: [{ translateY: 6 }, { rotate: '45deg' }] }]} />
            <View style={[styles.linea, abierto && { opacity: 0 }]} />
            <View style={[styles.linea, abierto && { transform: [{ translateY: -6 }, { rotate: '-45deg' }] }]} />
          </Pressable>
        )}
      </Container>

      {esMovil && abierto ? (
        <View {...dataset({ anim: 'rise' })} style={styles.panel}>
          {enlaces.map((e) => enlace(e, true))}
          {usuario ? (
            <View style={styles.panelSesion}><View style={{ flex: 1 }}><OpcionesCuenta usuario={usuario} alNavegar={() => setAbierto(false)} alSalir={salir} /></View></View>
          ) : (
            <>
              <View style={{ marginTop: 8 }}><Preferencias /></View>
              <View style={styles.panelSesion}>{sesion}</View>
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { backgroundColor: colors.superficie, borderBottomWidth: 1, borderBottomColor: colors.borde, zIndex: 20 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  // En el hueco libre bajo la cola de la sirena (el rótulo grande de la pantalla de acceso no cabe a este tamaño).
  rotulo: { position: 'absolute', left: LOGO_W * 0.015, top: (LOGO_W / RELACION) * 0.42, color: colors.texto, fontFamily: fonts.cuerpo, fontWeight: '300', fontSize: 16, lineHeight: 16, letterSpacing: 2 } as never,
  menu: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 2, marginLeft: 12 },
  enlace: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 999 },
  enlaceBloque: { paddingVertical: 12, borderRadius: 12 },
  enlaceActivo: { backgroundColor: colors.acentoFuerte },
  enlaceTexto: { color: colors.textoSecundario, fontSize: 16, fontWeight: '500' },
  enlaceTextoActivo: { color: colors.textoSobreOscuro },
  sesion: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  salir: { paddingVertical: 10, paddingHorizontal: 14 },
  salirTexto: { color: colors.texto, fontSize: 15, fontWeight: '600' },
  cta: { backgroundColor: colors.primario, paddingVertical: 11, paddingHorizontal: 20, borderRadius: 999 },
  ctaTexto: { color: '#fff', fontSize: 15, fontWeight: '600' },
  hamburguesa: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 22, borderWidth: 1, borderColor: colors.borde },
  linea: { width: 18, height: 2, borderRadius: 1, backgroundColor: colors.texto, transitionProperty: 'transform, opacity', transitionDuration: '220ms' } as never,
  panel: { paddingHorizontal: 16, paddingBottom: 14, gap: 2, borderTopWidth: 1, borderTopColor: colors.borde },
  panelSesion: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.borde },
});
