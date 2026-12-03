import { Link } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Container } from '@/components/ui/Layout';
import { colors, fonts } from '@/constants/theme';
import { useAsync } from '@/hooks/useAsync';
import { useLayout } from '@/hooks/useLayout';
import { obtenerCatalogo } from '@/lib/api';
import { dinero } from '@/lib/format';
import type { Diapositiva } from '@/lib/home-data';
import { useT } from '@/lib/i18n';
import { imagenes } from '@/lib/imagenes';

/**
 * Carrusel de servicios y promociones como FONDO de toda la sección de inicio.
 *
 *  - Las fotos cubren la sección completa (fundido cruzado + acercamiento lento 1.06→1) y una capa
 *    oscura degradada mantiene legible el texto (`children`) que se pone encima.
 *  - Avanza solo cada 6.5 s (se detiene si la pestaña está oculta); flechas a cada lado, puntos
 *    abajo al centro y teclado (← →). Las diapositivas inactivas se ocultan a lectores de pantalla.
 *  - `margenInferior`: espacio que ocupa lo que está bajo la sección (la ola), para que los puntos
 *    queden por encima.
 */
const INTERVALO = 6500;

export function Carrusel({ diapositivas, children, margenInferior = 0, minAlto = 560 }: { diapositivas: Diapositiva[]; children?: ReactNode; margenInferior?: number; minAlto?: number }) {
  const t = useT();
  const { esMovil } = useLayout();
  const [i, setI] = useState(0);
  const catalogo = useAsync(() => obtenerCatalogo(), []);
  const n = diapositivas.length;

  useEffect(() => {
    const id = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) setI((x) => (x + 1) % n);
    }, INTERVALO);
    return () => clearInterval(id); // `i` en deps: al navegar a mano se reinicia el reloj
  }, [n, i]);

  const ir = (k: number) => setI(((k % n) + n) % n);
  const actual = diapositivas[i];
  // Los ids de la base no son los de la demo: se busca el servicio por id o por nombre; si no existe, se abre Agendar sin preselección.
  const servicioReal = actual.servicio ? catalogo.datos?.servicios.find((s) => s.id === actual.servicio || s.nombre === actual.titulo)?.id : undefined;

  return (
    <View
      accessibilityRole="none"
      {...({ 'aria-roledescription': 'carrusel', role: 'region', 'aria-label': 'Servicios y promociones', tabIndex: 0, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'ArrowRight') ir(i + 1); if (e.key === 'ArrowLeft') ir(i - 1); } } as object)}
      style={[styles.raiz, { minHeight: minAlto + margenInferior }]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {diapositivas.map((d, k) => {
          const activa = k === i;
          return (
            <View
              key={d.id}
              {...({ 'aria-hidden': !activa, inert: !activa } as object)}
              style={[StyleSheet.absoluteFill, { opacity: activa ? 1 : 0, transitionProperty: 'opacity', transitionDuration: '900ms', zIndex: activa ? 2 : 1 } as never]}>
              <Image
                source={imagenes[d.imagen]}
                resizeMode="cover"
                accessibilityLabel={d.titulo}
                style={[{ width: '100%', height: '100%', transform: [{ scale: activa ? 1 : 1.06 }], transitionProperty: 'transform', transitionDuration: activa ? '7500ms' : '0ms' } as never]}
              />
            </View>
          );
        })}
        <View style={[StyleSheet.absoluteFill, { zIndex: 3, backgroundImage: esMovil ? 'linear-gradient(180deg, rgba(8,22,28,.62), rgba(8,22,28,.72))' : 'linear-gradient(90deg, rgba(8,22,28,.84) 0%, rgba(8,22,28,.6) 50%, rgba(8,22,28,.22) 100%)' } as never]} />
        {/* Degradado superior con el color de la barra: la imagen entra suave bajo la navegación, sin corte brusco. */}
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 150, zIndex: 3, backgroundImage: 'linear-gradient(180deg, color-mix(in srgb, var(--c-superficie) 100.0%, transparent) 0%, color-mix(in srgb, var(--c-superficie) 98.5%, transparent) 7%, color-mix(in srgb, var(--c-superficie) 94.5%, transparent) 14%, color-mix(in srgb, var(--c-superficie) 88.2%, transparent) 21%, color-mix(in srgb, var(--c-superficie) 80.2%, transparent) 29%, color-mix(in srgb, var(--c-superficie) 70.8%, transparent) 36%, color-mix(in srgb, var(--c-superficie) 60.6%, transparent) 43%, color-mix(in srgb, var(--c-superficie) 50.0%, transparent) 50%, color-mix(in srgb, var(--c-superficie) 39.4%, transparent) 57%, color-mix(in srgb, var(--c-superficie) 29.2%, transparent) 64%, color-mix(in srgb, var(--c-superficie) 19.8%, transparent) 71%, color-mix(in srgb, var(--c-superficie) 11.8%, transparent) 79%, color-mix(in srgb, var(--c-superficie) 5.5%, transparent) 86%, color-mix(in srgb, var(--c-superficie) 1.5%, transparent) 93%, color-mix(in srgb, var(--c-superficie) 0.0%, transparent) 100%)' } as never} />
      </View>

      <View style={{ zIndex: 4, flexGrow: 1, justifyContent: 'center' }}>{children}</View>

      {/* Diapositiva actual: título, detalle, precio y reservar (abajo a la derecha). */}
      <View style={[styles.pieContenedor, { bottom: margenInferior + 56 }]} pointerEvents="box-none">
      <Container style={{ alignItems: 'flex-end' }}>
        <View key={actual.id} style={[styles.pie, esMovil && { alignSelf: 'stretch', maxWidth: undefined }]}>
          <Text style={styles.titulo}>{actual.titulo}</Text>
          <Text style={styles.detalle}>{actual.detalle}</Text>
          <View style={styles.fila}>
            {actual.precio ? (
              <Text style={styles.precio}>
                {actual.desde ? `${t('car.desde')} ` : ''}
                {dinero(actual.precio)}
                {actual.antes ? <Text style={styles.antes}>{`  ${dinero(actual.antes)}`}</Text> : null}
              </Text>
            ) : <View />}
            {actual.servicio ? (
              <Link href={(servicioReal ? { pathname: '/agendar', params: { servicio: servicioReal } } : '/agendar') as never} asChild>
                <Pressable accessibilityRole="link" style={styles.reservar}><Text style={styles.reservarTexto}>{t('car.reservar')}</Text></Pressable>
              </Link>
            ) : (
              <Link href="/catalogo-publico" asChild>
                <Pressable accessibilityRole="link" style={styles.reservar}><Text style={styles.reservarTexto}>{t('hero.cta2')}</Text></Pressable>
              </Link>
            )}
          </View>
        </View>
      </Container>
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel={t('car.ant')} onPress={() => ir(i - 1)} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.flecha, { left: esMovil ? 8 : 20 }, hovered && styles.flechaHover]}>
        <Text style={styles.flechaTexto}>‹</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={t('car.sig')} onPress={() => ir(i + 1)} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.flecha, { right: esMovil ? 8 : 20 }, hovered && styles.flechaHover]}>
        <Text style={styles.flechaTexto}>›</Text>
      </Pressable>

      <View style={[styles.puntos, { bottom: margenInferior + 18 }]}>
        {diapositivas.map((d, k) => (
          <Pressable
            key={d.id}
            accessibilityRole="button"
            accessibilityLabel={`${k + 1} / ${n}: ${d.titulo}`}
            accessibilityState={{ selected: k === i }}
            onPress={() => ir(k)}
            hitSlop={8}
            style={[styles.punto, k === i && styles.puntoActivo, { transitionProperty: 'width, background-color', transitionDuration: '300ms' } as never]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: { width: '100%', position: 'relative', overflow: 'hidden', backgroundColor: colors.marino },
  pieContenedor: { position: 'absolute', left: 0, right: 0, zIndex: 5 } as never,
  pie: { maxWidth: 340, padding: 16, gap: 6, borderRadius: 20, backgroundColor: 'rgba(15,59,69,0.78)', backdropFilter: 'blur(10px)' } as never,
  titulo: { color: '#fff', fontFamily: fonts.titulo, fontSize: 24, fontWeight: '600', lineHeight: 26 },
  detalle: { color: 'rgba(255,255,255,0.86)', fontSize: 14, lineHeight: 20 },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, gap: 8 },
  precio: { color: '#fff', fontSize: 22, fontWeight: '500' },
  antes: { color: 'rgba(255,255,255,0.6)', fontSize: 14, textDecorationLine: 'line-through' },
  reservar: { backgroundColor: '#f6d3df', paddingVertical: 9, paddingHorizontal: 18, borderRadius: 999 },
  reservarTexto: { color: '#5b1534', fontWeight: '600', fontSize: 14 },
  flecha: { position: 'absolute', top: '50%', marginTop: -24, zIndex: 6, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', cursor: 'pointer' } as never,
  flechaHover: { backgroundColor: 'rgba(255,255,255,0.32)' },
  flechaTexto: { color: '#fff', fontSize: 28, lineHeight: 30 },
  puntos: { position: 'absolute', left: 0, right: 0, zIndex: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  punto: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.55)' },
  puntoActivo: { width: 26, backgroundColor: '#fff' },
});
