import { Link, usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Preferencias } from '@/components/Preferencias';
import { Container } from '@/components/ui/Layout';
import { colors, fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/useLayout';
import { useSession } from '@/hooks/useSession';
import { cerrarSesion } from '@/lib/api';
import { useT, type ClaveI18n } from '@/lib/i18n';
import { imagenes } from '@/lib/imagenes';
import type { Rol } from '@/lib/types';
import { dataset } from '@/lib/web';

interface Enlace { clave: ClaveI18n; href: string }

/** Menús por rol (mapas de navegación del diseño, sección 6.1). */
const MENUS: Record<'publico' | Rol, Enlace[]> = {
  publico: [{ clave: 'nav.inicio', href: '/' }, { clave: 'nav.catalogo', href: '/catalogo-publico' }],
  cliente: [{ clave: 'nav.catalogo', href: '/catalogo' }, { clave: 'nav.agendar', href: '/agendar' }, { clave: 'nav.citas', href: '/mis-citas' }],
  admin: [{ clave: 'nav.agenda', href: '/agenda' }, { clave: 'nav.catalogo', href: '/gestion-catalogo' }, { clave: 'nav.venta', href: '/venta' }, { clave: 'nav.inventario', href: '/inventario' }, { clave: 'nav.reportes', href: '/reportes' }],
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
  const { esMovil } = useLayout();
  const t = useT();
  const [abierto, setAbierto] = useState(false);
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

  const sesion = usuario ? (
    <>
      {!esMovil && <Text style={styles.usuario} numberOfLines={1}>{usuario.nombre}{rol === 'admin' ? ' · Admin' : ''}</Text>}
      <Pressable accessibilityRole="button" onPress={salir} style={styles.salir}><Text style={styles.salirTexto}>{t('nav.salir')}</Text></Pressable>
    </>
  ) : (
    <>
      <Link href="/login" asChild><Pressable accessibilityRole="link" onPress={() => setAbierto(false)} style={styles.salir}><Text style={styles.salirTexto}>{t('nav.entrar')}</Text></Pressable></Link>
      <Link href="/registro" asChild><Pressable accessibilityRole="link" onPress={() => setAbierto(false)} style={styles.cta}><Text style={styles.ctaTexto}>{t('nav.crear')}</Text></Pressable></Link>
    </>
  );

  return (
    <View style={styles.barra}>
      <Container style={styles.fila}>
        <Link href={rol === 'admin' ? '/agenda' : rol === 'cliente' ? '/catalogo' : '/'} asChild>
          <Pressable accessibilityRole="link" style={styles.marca}>
            <Image source={imagenes.logo} style={styles.logo} accessibilityLabel="Logotipo Agua Marina" />
            <Text style={styles.marcaTexto}>Agua Marina</Text>
          </Pressable>
        </Link>

        {!esMovil ? <View style={styles.menu}>{enlaces.map((e) => enlace(e))}</View> : <View style={{ flex: 1 }} />}
        <Preferencias soloTema={esMovil} />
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
          <View style={{ marginTop: 8 }}><Preferencias /></View>
          <View style={styles.panelSesion}>{sesion}</View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { backgroundColor: colors.superficie, borderBottomWidth: 1, borderBottomColor: colors.borde, zIndex: 20 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff' },
  marcaTexto: { color: colors.texto, fontFamily: fonts.titulo, fontSize: 22, fontWeight: '600', letterSpacing: 0.5 },
  menu: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 2, marginLeft: 12 },
  enlace: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999 },
  enlaceBloque: { paddingVertical: 12, borderRadius: 12 },
  enlaceActivo: { backgroundColor: colors.acentoFuerte },
  enlaceTexto: { color: colors.textoSecundario, fontSize: 14, fontWeight: '500' },
  enlaceTextoActivo: { color: colors.textoSobreOscuro },
  sesion: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  usuario: { color: colors.textoSecundario, fontSize: 13, maxWidth: 160 },
  salir: { paddingVertical: 8, paddingHorizontal: 12 },
  salirTexto: { color: colors.texto, fontSize: 13, fontWeight: '600' },
  cta: { backgroundColor: colors.primario, paddingVertical: 9, paddingHorizontal: 16, borderRadius: 999 },
  ctaTexto: { color: '#fff', fontSize: 13, fontWeight: '600' },
  hamburguesa: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 19, borderWidth: 1, borderColor: colors.borde },
  linea: { width: 18, height: 2, borderRadius: 1, backgroundColor: colors.texto, transitionProperty: 'transform, opacity', transitionDuration: '220ms' } as never,
  panel: { paddingHorizontal: 16, paddingBottom: 14, gap: 2, borderTopWidth: 1, borderTopColor: colors.borde },
  panelSesion: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.borde },
});
