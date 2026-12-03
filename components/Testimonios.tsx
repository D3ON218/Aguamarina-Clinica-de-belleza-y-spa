import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { colors, fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/useLayout';
import type { OpinionPublica } from '@/lib/api';
import { dataset } from '@/lib/web';

/**
 * Opiniones de clientas. Con 4 o más se muestran en una cinta que se desplaza sola (CSS `data-anim=marquee`):
 * la lista se repite dos veces y la cinta avanza -50 %, así enlaza sin salto. Se detiene al pasar el cursor y,
 * con "reducir movimiento", queda quieta y se recorre con scroll horizontal. Con menos, se muestran en fila.
 */
export function Testimonios({ opiniones }: { opiniones: OpinionPublica[] }) {
  const { esMovil } = useLayout();
  const cinta = opiniones.length >= 4;
  const tarjeta = (q: OpinionPublica, copia: number) => (
    <View key={`${q.id}-${copia}`} {...(copia ? ({ 'aria-hidden': true } as object) : {})} style={[styles.tarjeta, cinta ? { width: esMovil ? 280 : 340 } : { flexGrow: 1, flexBasis: 280 }]}>
      <Text style={styles.comilla}>“</Text>
      <Text style={styles.texto}>{q.texto}</Text>
      <View style={styles.autor}>
        {q.foto ? <Avatar usuario={{ nombre: q.nombre, foto: q.foto }} tam={36} /> : null}
        <View>
          <Text style={styles.nombre}>{q.nombre}</Text>
          <Text style={styles.servicio}>{q.detalle}</Text>
        </View>
      </View>
    </View>
  );
  return (
    <View style={{ gap: 20 }}>
      {cinta ? (
        <View {...dataset({ marquee: 'caja' })} style={styles.ventana}>
          <View {...dataset({ anim: 'marquee' })} style={styles.cinta}>
            {[0, 1].map((c) => opiniones.map((q) => tarjeta(q, c)))}
          </View>
        </View>
      ) : (
        <View style={styles.fila}>{opiniones.map((q) => tarjeta(q, 0))}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ventana: { overflow: 'hidden', width: '100%' },
  cinta: { flexDirection: 'row', gap: 40, width: 'max-content' } as never,
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  // Sin sombra ni tarjeta genérica: filete lateral rosa, como una cita en un libro.
  tarjeta: { gap: 14, paddingLeft: 20, borderLeftWidth: 2, borderLeftColor: colors.loto },
  comilla: { color: colors.loto, fontFamily: fonts.titulo, fontSize: 56, lineHeight: 40, height: 28 },
  texto: { color: colors.texto, fontFamily: fonts.titulo, fontSize: 22, lineHeight: 30 },
  autor: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nombre: { color: colors.texto, fontSize: 14, fontWeight: '600' },
  servicio: { color: colors.textoSecundario, fontSize: 13 },
});
