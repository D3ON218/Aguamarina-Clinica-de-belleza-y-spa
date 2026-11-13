import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { dinero } from '@/lib/format';
import type { Diapositiva } from '@/lib/home-data';
import { useT } from '@/lib/i18n';
import { imagenes } from '@/lib/imagenes';

/**
 * Carrusel de servicios y promociones dentro de un marco en ARCO (motivo del spa).
 *
 * Decisiones:
 *  - Fundido cruzado + un acercamiento muy lento de la foto (escala 1.06→1): da vida
 *    sin distraer. Todo se hace con transiciones CSS, no con timers de animación.
 *  - Avanza solo cada 6.5 s, pero hay botón de PAUSA (accesibilidad WCAG 2.2.2),
 *    flechas, puntos y navegación con teclado (← →). Se pausa si la pestaña está oculta.
 *  - Las diapositivas inactivas se ocultan a lectores de pantalla y al foco (aria-hidden).
 *  - El radio superior = ancho/2 se calcula con onLayout para que el arco sea perfecto.
 */
const INTERVALO = 6500;

export function Carrusel({ diapositivas }: { diapositivas: Diapositiva[] }) {
  const t = useT();
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const [w, setW] = useState(400);
  const n = diapositivas.length;

  useEffect(() => {
    if (pausa) return;
    const id = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) setI((x) => (x + 1) % n);
    }, INTERVALO);
    return () => clearInterval(id); // `i` en deps: al navegar a mano se reinicia el reloj
  }, [pausa, n, i]);

  const ir = (k: number) => setI(((k % n) + n) % n);
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  return (
    <View
      accessibilityRole="none"
      {...({ 'aria-roledescription': 'carrusel', role: 'region', 'aria-label': 'Servicios y promociones', tabIndex: 0, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'ArrowRight') ir(i + 1); if (e.key === 'ArrowLeft') ir(i - 1); } } as object)}
      style={styles.raiz}>
      <View
        onLayout={onLayout}
        style={[styles.marco, { borderTopLeftRadius: w / 2, borderTopRightRadius: w / 2 }]}
        {...({ 'aria-live': pausa ? 'polite' : 'off' } as object)}>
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
              <View style={styles.pie}>
                <Text style={styles.titulo}>{d.titulo}</Text>
                <Text style={styles.detalle}>{d.detalle}</Text>
                <View style={styles.fila}>
                  {d.precio ? (
                    <Text style={styles.precio}>
                      {d.desde ? `${t('car.desde')} ` : ''}
                      {dinero(d.precio)}
                      {d.antes ? <Text style={styles.antes}>{`  ${dinero(d.antes)}`}</Text> : null}
                    </Text>
                  ) : <View />}
                  {d.servicio ? (
                    <Link href={{ pathname: '/agendar', params: { servicio: d.servicio } }} asChild>
                      <Pressable accessibilityRole="link" style={styles.reservar}>
                        <Text style={styles.reservarTexto}>{t('car.reservar')}</Text>
                      </Pressable>
                    </Link>
                  ) : (
                    <Link href="/catalogo-publico" asChild>
                      <Pressable accessibilityRole="link" style={styles.reservar}>
                        <Text style={styles.reservarTexto}>{t('hero.cta2')}</Text>
                      </Pressable>
                    </Link>
                  )}
                </View>
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.controles}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('car.ant')} onPress={() => ir(i - 1)} style={styles.flecha}>
          <Text style={styles.flechaTexto}>‹</Text>
        </Pressable>
        <View style={styles.puntos}>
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
        <Pressable accessibilityRole="button" accessibilityLabel={pausa ? t('car.reanudar') : t('car.pausar')} onPress={() => setPausa((p) => !p)} style={styles.flecha}>
          <Text style={styles.pausaTexto}>{pausa ? '▶' : '❚❚'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t('car.sig')} onPress={() => ir(i + 1)} style={styles.flecha}>
          <Text style={styles.flechaTexto}>›</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 16 },
  marco: {
    width: '100%', aspectRatio: 4 / 5, overflow: 'hidden', backgroundColor: colors.aguaSuave,
    borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
    shadowColor: '#0f3b45', shadowOpacity: 0.22, shadowRadius: 36, shadowOffset: { width: 0, height: 22 },
  },
  pie: {
    position: 'absolute', left: 12, right: 12, bottom: 12, padding: 16, gap: 6, borderRadius: 20,
    backgroundColor: 'rgba(15,59,69,0.84)', backdropFilter: 'blur(10px)',
  } as never,
  titulo: { color: '#fff', fontFamily: fonts.titulo, fontSize: 26, fontWeight: '600', lineHeight: 28 },
  detalle: { color: 'rgba(255,255,255,0.86)', fontSize: 14, lineHeight: 20 },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, gap: 8 },
  precio: { color: '#fff', fontSize: 22, fontWeight: '500' },
  antes: { color: 'rgba(255,255,255,0.6)', fontSize: 14, textDecorationLine: 'line-through' },
  reservar: { backgroundColor: '#f6d3df', paddingVertical: 9, paddingHorizontal: 18, borderRadius: 999 },
  reservarTexto: { color: '#5b1534', fontWeight: '600', fontSize: 14 },
  controles: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  flecha: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.borde, backgroundColor: colors.superficie },
  flechaTexto: { color: colors.texto, fontSize: 22, lineHeight: 24 },
  pausaTexto: { color: colors.texto, fontSize: 10, letterSpacing: 1 },
  puntos: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 6 },
  punto: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.borde },
  puntoActivo: { width: 26, backgroundColor: colors.loto },
});
