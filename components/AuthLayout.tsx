import { useLayoutEffect, useState, type ReactNode } from 'react';
import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Ola } from '@/components/Ola';
import { PageShell } from '@/components/PageShell';
import { colors, fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/useLayout';
import { imagenes } from '@/lib/imagenes';
import { dataset } from '@/lib/web';

/**
 * Marco de las pantallas de acceso (iniciar sesión y crear cuenta): hero a la izquierda y tarjeta a la
 * derecha. El hero lleva la marca (rótulo en texto sobre la cola de la sirena), un mensaje abajo y un fondo
 * de agua difuminado con olas. En escritorio el hero queda fijo mientras la tarjeta (a veces larga) se desplaza.
 * Todos los colores son del tema: funciona en claro y oscuro. En móvil se apila.
 */
const FONDO = 'linear-gradient(135deg, var(--c-aguaSuave) 0%, var(--c-perla) 55%, var(--c-lotoSuave) 100%)';
const mancha = (color: string) => `radial-gradient(circle, var(${color}) 0%, transparent 68%)`;
const RELACION = 1500 / 541; // proporción de la imagen de la sirena
const retraso = (s: number) => ({ '--d': `${s}s` }) as never;

export function AuthLayout({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  const { esEscritorio, esMovil, ancho } = useLayout();
  // Todo se calcula en píxeles a partir del ancho de la marca: con porcentajes react-native-web usa el alto natural de la imagen.
  // En escritorio todo el hero debe caber en la altura de la ventana (sin scroll y con la ola visible): logo, título y texto se reducen con ella.
  const { height: altoVentana } = useWindowDimensions();
  // La barra superior puede medir más de 62 px (zoom, fuentes): se mide para que el hero ocupe justo lo que queda de pantalla.
  const [barra, setBarra] = useState({ alto: 62, zoom: 1 });
  useLayoutEffect(() => {
    const el = document.querySelector('[data-navbar]') as HTMLElement | null;
    if (!el) return;
    // #root tiene zoom CSS (public/index.html): el alto en pantalla = alto del elemento × zoom; el hero se dimensiona en unidades del elemento.
    const obs = new ResizeObserver(() => { const alto = el.getBoundingClientRect().height; setBarra({ alto, zoom: alto / (el.offsetHeight || alto) || 1 }); });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const util = Math.max(380, (altoVentana - barra.alto) / barra.zoom);
  const s = esEscritorio ? Math.max(0.6, Math.min(1, util / 760)) : 1; // escala de textos
  const relleno = esEscritorio ? Math.round(56 * s) : 0;
  const tope = esEscritorio ? Math.min(780, (util - 2 * relleno - 16 - 224 * s - 70) / 0.56, util * 0.8) : 780;
  const W = Math.round(Math.max(200, Math.min(tope, esEscritorio ? (ancho * 1.3) / 2.3 - 112 : ancho - (esMovil ? 48 : 80))));
  const alto = W / RELACION;
  const fs = W * 0.145;

  return (
    <PageShell completo>
      <View style={[styles.marco, { backgroundImage: FONDO, flexDirection: esEscritorio ? 'row' : 'column' } as never]}>
        <View aria-hidden pointerEvents="none" {...dataset({ anim: 'float' })} style={[styles.mancha, { top: -140, left: -120, backgroundImage: mancha('--c-agua') } as never]} />
        <View aria-hidden pointerEvents="none" {...dataset({ anim: 'float' })} style={[styles.mancha, { bottom: -180, right: '30%', width: 460, height: 460, backgroundImage: mancha('--c-lotoSuave'), opacity: 0.9, '--d': '5s' } as never]} />
        <View aria-hidden pointerEvents="none" style={styles.olas}>
          <Ola alto={esEscritorio ? 150 : 90} />
        </View>

        <View style={[styles.hero, esEscritorio ? { flex: 1.3, height: util, position: 'sticky', top: 0, alignSelf: 'flex-start', padding: relleno } : { padding: esMovil ? 24 : 40, paddingBottom: 8 }] as never}>
          {/* Marca: el rótulo es texto (letra fina y espaciada, como el logotipo) y entra un poco sobre la cola de la sirena. */}
          <View {...dataset({ anim: 'rise' })} accessibilityRole="image" accessibilityLabel="Agua Marina · Clínica de belleza y spa" style={{ width: W, height: alto + W * 0.2, zIndex: 1 }}>
            <Image source={imagenes.sirena} resizeMode="contain" accessibilityLabel="" style={{ position: 'absolute', left: 0, top: 0, width: W, height: alto }} />
            <View aria-hidden style={{ position: 'absolute', left: W * 0.1, top: W * 0.1 }}>
              <Text style={[styles.rotulo, { fontSize: fs, lineHeight: fs * 1.06, letterSpacing: fs * 0.08 }]}>AGUA{'\n'}MARINA</Text>
              <Text style={[styles.rotuloSub, { fontSize: Math.max(12, W * 0.031), letterSpacing: Math.max(12, W * 0.031) * 0.16, marginTop: W * 0.012 }]}>Clínica de belleza & Spa</Text>
            </View>
          </View>

          {esEscritorio ? <View style={{ flex: 1 }} /> : null}

          <View style={{ marginTop: esEscritorio ? 0 : 16, zIndex: 1 }}>
            <Text {...dataset({ anim: 'rise' })} accessibilityRole="header" style={[styles.heroTitulo, esMovil && { fontSize: 32, lineHeight: 36 }, esEscritorio && { fontSize: 48 * s, lineHeight: 52 * s }, retraso(0.12)]}>{titulo}</Text>
            <Text {...dataset({ anim: 'rise' })} style={[styles.heroTexto, esEscritorio && { fontSize: 17 * s, lineHeight: 26 * s, marginTop: 14 * s, paddingBottom: 28 * s }, retraso(0.24)]}>{texto}</Text>
          </View>
        </View>

        <View style={[styles.lado, esEscritorio ? { flex: 1, minHeight: util, paddingVertical: 32 } : { paddingVertical: 24, paddingHorizontal: esMovil ? 16 : 40 }] as never}>
          {children}
        </View>
      </View>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  marco: { position: 'relative', overflow: 'clip', flexGrow: 1 } as never,
  mancha: { position: 'absolute', width: 560, height: 560, borderRadius: 280, filter: 'blur(50px)', opacity: 0.85 } as never,
  hero: { justifyContent: 'flex-start', position: 'relative', zIndex: 1 },
  olas: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  rotulo: { color: colors.textoSecundario, fontFamily: fonts.cuerpo, fontWeight: '200', textTransform: 'uppercase' } as never,
  rotuloSub: { color: colors.textoTenue, fontFamily: fonts.cuerpo, fontWeight: '300' },
  heroTitulo: { color: colors.texto, fontSize: 48, lineHeight: 52, fontWeight: '600', fontFamily: fonts.titulo, maxWidth: 560 },
  heroTexto: { color: colors.textoSecundario, fontSize: 17, marginTop: 14, maxWidth: 480, lineHeight: 26, paddingBottom: 28 },
  lado: { alignItems: 'center', justifyContent: 'center', zIndex: 1 },
});
