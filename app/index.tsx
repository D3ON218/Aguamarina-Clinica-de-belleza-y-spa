import { Link } from 'expo-router';
import { Image, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';

import { Carrusel } from '@/components/Carrusel';
import { FormularioContacto } from '@/components/FormularioContacto';
import { Ola } from '@/components/Ola';
import { PageShell } from '@/components/PageShell';
import { Redes } from '@/components/Redes';
import { Testimonios } from '@/components/Testimonios';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Layout';
import { Reveal } from '@/components/ui/Reveal';
import { colors, fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/useLayout';
import { useSession } from '@/hooks/useSession';
import { dinero, duracion } from '@/lib/format';
import { DIAPOSITIVAS } from '@/lib/home-data';
import { useT } from '@/lib/i18n';
import { imagenes } from '@/lib/imagenes';
import { useDb } from '@/lib/store';
import { dataset } from '@/lib/web';

/**
 * HOME pública (solo web; la app abre en el login).
 *
 * Concepto: la identidad del spa (sirena en línea azul pálido, loto rosa, rotulación
 * serif de los carteles) llevada a una página que se siente a "carta de tratamientos".
 *  - Hero: titular + CTA a la izquierda; carrusel en ARCO a la derecha; ola de agua abajo.
 *    Es el único movimiento autónomo junto con la entrada escalonada del titular.
 *  - Servicios como CARTA de spa (nombre ···· precio), no como rejilla de tarjetas.
 *  - Promoción destacada sobre fondo marino con la imagen en arco.
 *  - Pasos de reserva (sí es una secuencia real → numeración justificada).
 *  - Testimonios (de ejemplo), CTA final, contacto con formulario y pie.
 * CTA a "Agendar" aparece en: cabecera, hero, carrusel, promoción, banda final y contacto.
 */
/** Entrada del hero: sube y aparece con retardo escalonado (CSS `[data-anim=rise]`). */
function Rise({ children, retardo = 0, style }: { children: ReactNode; retardo?: number; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => { (ref.current as unknown as HTMLElement | null)?.style.setProperty('--d', `${retardo}s`); }, [retardo]);
  return <View ref={ref} {...dataset({ anim: 'rise' })} style={style}>{children}</View>;
}

function Seccion({ children, fondo, vertical = 80 }: { children: ReactNode; fondo?: string; vertical?: number }) {
  const { esMovil } = useLayout();
  return (
    <View style={{ backgroundColor: fondo }}>
      <Container style={{ paddingVertical: esMovil ? vertical * 0.65 : vertical, }}>{children}</Container>
    </View>
  );
}

export default function Inicio() {
  const t = useT();
  const { esMovil, esEscritorio } = useLayout();
  const { usuario } = useSession();
  const db = useDb();
  const [anchoArco, setAnchoArco] = useState(360);
  const servicios = db.servicios.filter((s) => s.activo).slice(0, 8);
  const destino = usuario ? (usuario.rol === 'admin' ? '/agenda' : '/agendar') : '/registro';
  const h1 = esMovil ? 40 : esEscritorio ? 68 : 54;

  return (
    <PageShell completo pie>
      {/* ───────── Hero ───────── */}
      <View style={{ backgroundColor: colors.perla }}>
        <Container style={{ paddingTop: esMovil ? 28 : 56, paddingBottom: 24, flexDirection: esEscritorio ? 'row' : 'column', gap: esEscritorio ? 56 : 36, alignItems: esEscritorio ? 'center' : 'stretch' }}>
          <View style={{ flex: esEscritorio ? 1.1 : undefined, gap: 22 }}>
            <Rise>
              <Text accessibilityRole="header" aria-level={1} style={[styles.h1, { fontSize: h1, lineHeight: h1 * 1.02 }]}>{t('hero.h1')}</Text>
            </Rise>
            <Rise retardo={0.15}>
              <Text style={styles.lead}>{t('hero.sub')}</Text>
            </Rise>
            <Rise retardo={0.3} style={{ gap: 12 }}>
              <View style={styles.botones}>
                <Link href={destino as never} asChild><Button titulo={usuario ? t('hero.cuenta') : t('hero.cta')} /></Link>
                <Link href="/catalogo-publico" asChild><Button variante="secundario" titulo={t('hero.cta2')} /></Link>
              </View>
              <Text style={styles.nota}>{t('hero.nota')}</Text>
            </Rise>
          </View>
          <Rise retardo={0.25} style={{ flex: esEscritorio ? 0.9 : undefined }}>
            <Carrusel diapositivas={DIAPOSITIVAS} />
          </Rise>
        </Container>
        <Ola alto={esMovil ? 60 : 96} />
      </View>

      {/* ───────── Carta de tratamientos ───────── */}
      <Seccion fondo={colors.aguaSuave} vertical={72}>
        <View style={{ gap: 8, marginBottom: 36 }}>
          <Reveal><Text accessibilityRole="header" aria-level={2} style={styles.h2}>{t('srv.titulo')}</Text></Reveal>
          <Reveal delay={80}><Text style={styles.sub}>{t('srv.sub')}</Text></Reveal>
        </View>
        <View style={[styles.carta, { columnGap: 56 }]}>
          {servicios.map((s, k) => (
            <Reveal key={s.id} delay={(k % 2) * 80} style={{ width: esEscritorio ? '47%' : '100%' }}>
              <Link href={{ pathname: '/agendar', params: { servicio: s.id } }} asChild>
                <View accessibilityRole="link" {...dataset({ lift: '1' })} style={styles.item}>
                  <View style={styles.itemFila}>
                    <Text style={styles.itemNombre} numberOfLines={2}>{s.nombre}</Text>
                    <View style={styles.guia} />
                    <Text style={styles.itemPrecio}>{dinero(s.precio)}</Text>
                  </View>
                  <Text style={styles.itemDet}>{duracion(s.duracionMin)} · {s.categoria}</Text>
                </View>
              </Link>
            </Reveal>
          ))}
        </View>
        <Reveal style={{ marginTop: 28, alignSelf: 'flex-start' }}>
          <Link href="/catalogo-publico" asChild><Button variante="secundario" titulo={t('srv.todos')} /></Link>
        </Reveal>
      </Seccion>

      {/* ───────── Promoción destacada ───────── */}
      <View style={{ backgroundColor: colors.marino }}>
        <Container style={{ paddingVertical: esMovil ? 52 : 88, flexDirection: esEscritorio ? 'row' : 'column', gap: esEscritorio ? 72 : 36, alignItems: 'center' }}>
          <Reveal style={{ width: '100%', maxWidth: 360, flexShrink: 0 }}>
            <View onLayout={(e: LayoutChangeEvent) => setAnchoArco(e.nativeEvent.layout.width)} style={{ width: '100%', aspectRatio: 4 / 5, overflow: 'hidden', borderTopLeftRadius: anchoArco / 2, borderTopRightRadius: anchoArco / 2, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
              <Image source={imagenes.papa} resizeMode="cover" accessibilityLabel={t('promo.titulo')} style={{ width: '100%', height: '100%' }} />
            </View>
          </Reveal>
          <View style={{ flex: 1, gap: 18 }}>
            <Reveal><Text accessibilityRole="header" aria-level={2} style={[styles.h2, { color: '#fff' }]}>{t('promo.titulo')}</Text></Reveal>
            <Reveal delay={80}><Text style={[styles.sub, { color: 'rgba(255,255,255,0.8)', maxWidth: 520 }]}>{t('promo.texto')}</Text></Reveal>
            <Reveal delay={140}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 14 }}>
                <Text style={styles.precioGrande}>{dinero(840)}</Text>
                <Text style={styles.antes}>{dinero(1050)}</Text>
              </View>
              <Text style={[styles.nota, { color: 'rgba(255,255,255,0.65)', marginTop: 4 }]}>{t('promo.regalo')}</Text>
            </Reveal>
            <Reveal delay={200} style={{ alignSelf: 'flex-start' }}>
              <Link href={{ pathname: '/agendar', params: { servicio: 'srv-papa' } }} asChild><Button titulo={t('promo.cta')} /></Link>
            </Reveal>
          </View>
        </Container>
      </View>

      {/* ───────── Pasos (secuencia real) ───────── */}
      <Seccion vertical={80}>
        <Reveal><Text accessibilityRole="header" aria-level={2} style={[styles.h2, { marginBottom: 36 }]}>{t('pasos.titulo')}</Text></Reveal>
        <View style={styles.pasos}>
          {(['1', '2', '3', '4'] as const).map((n, k) => (
            <Reveal key={n} delay={k * 90} style={{ flexBasis: 220, flexGrow: 1 }}>
              <View style={{ gap: 8 }}>
                <Text style={styles.numero}>{n}</Text>
                <Text style={styles.pasoT}>{t(`pasos.${n}` as never)}</Text>
                <Text style={styles.pasoD}>{t(`pasos.${n}d` as never)}</Text>
              </View>
            </Reveal>
          ))}
        </View>
      </Seccion>

      {/* ───────── Testimonios ───────── */}
      <Seccion fondo={colors.perla} vertical={80}>
        <Reveal><Text accessibilityRole="header" aria-level={2} style={[styles.h2, { marginBottom: 32 }]}>{t('test.titulo')}</Text></Reveal>
        <Testimonios />
      </Seccion>

      {/* ───────── CTA final ───────── */}
      <View style={{ backgroundColor: colors.lotoSuave }}>
        <Container style={{ paddingVertical: esMovil ? 48 : 72, alignItems: 'center', gap: 18 }}>
          <Reveal><Text accessibilityRole="header" aria-level={2} style={[styles.h2, { textAlign: 'center' }]}>{t('cta.titulo')}</Text></Reveal>
          <Reveal delay={80}><Text style={[styles.sub, { textAlign: 'center', maxWidth: 520 }]}>{t('cta.sub')}</Text></Reveal>
          <Reveal delay={140}><Link href={destino as never} asChild><Button titulo={t('cta.btn')} /></Link></Reveal>
        </Container>
      </View>

      {/* ───────── Contacto ───────── */}
      <Seccion vertical={80}>
        <View style={{ flexDirection: esEscritorio ? 'row' : 'column', gap: esEscritorio ? 64 : 32 }}>
          <View style={{ flex: 1, gap: 14 }}>
            <Reveal><Text accessibilityRole="header" aria-level={2} style={styles.h2}>{t('ctc.titulo')}</Text></Reveal>
            <Reveal delay={80}><Text style={styles.sub}>{t('ctc.sub')}</Text></Reveal>
            <Reveal delay={140}><Redes /></Reveal>
          </View>
          <Reveal delay={100} style={{ flex: 1.1 }}>
            <View style={styles.formCard}><FormularioContacto /></View>
          </Reveal>
        </View>
      </Seccion>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  h1: { color: colors.texto, fontFamily: fonts.titulo, fontWeight: '600', letterSpacing: -0.5 },
  lead: { color: colors.textoSecundario, fontSize: 18, lineHeight: 28, maxWidth: 520 },
  botones: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  nota: { color: colors.textoTenue, fontSize: 13 },
  h2: { color: colors.texto, fontFamily: fonts.titulo, fontSize: 42, lineHeight: 46, fontWeight: '600', letterSpacing: -0.3 },
  sub: { color: colors.textoSecundario, fontSize: 17, lineHeight: 26, maxWidth: 560 },
  carta: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 22 },
  item: { gap: 4, cursor: 'pointer' } as never,
  itemFila: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  itemNombre: { color: colors.texto, fontFamily: fonts.titulo, fontSize: 24, fontWeight: '600', flexShrink: 1 },
  guia: { flex: 1, minWidth: 16, borderBottomWidth: 1.5, borderBottomColor: colors.agua, borderStyle: 'dotted', transform: [{ translateY: -5 }] },
  itemPrecio: { color: colors.loto, fontFamily: fonts.titulo, fontSize: 24, fontWeight: '700' },
  itemDet: { color: colors.textoSecundario, fontSize: 14 },
  precioGrande: { color: '#fff', fontFamily: fonts.titulo, fontSize: 64, fontWeight: '600' },
  antes: { color: 'rgba(255,255,255,0.55)', fontSize: 22, textDecorationLine: 'line-through' },
  pasos: { flexDirection: 'row', flexWrap: 'wrap', gap: 32 },
  numero: { color: colors.loto, fontFamily: fonts.titulo, fontSize: 64, lineHeight: 60, fontWeight: '500' },
  pasoT: { color: colors.texto, fontSize: 19, fontWeight: '600' },
  pasoD: { color: colors.textoSecundario, fontSize: 15, lineHeight: 23 },
  formCard: { backgroundColor: colors.superficie, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: colors.borde },
});
