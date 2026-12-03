import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors, radius } from '@/constants/theme';
import { alEnviar, señalarEnvio } from '@/lib/envio';

interface Props extends Omit<TextInputProps, 'style'> {
  etiqueta: string;
  error?: string;
  /** Muestra el botón "Ver/Ocultar" (campo de contraseña, igual que la app). */
  alternarVisibilidad?: boolean;
  /** Botón o ícono pegado al borde derecho dentro del campo (p. ej. el calendario de las fechas). */
  accion?: ReactNode;
}

/**
 * Campo de formulario: etiqueta + input + mensaje de error JUNTO al campo
 * (el diseño pide errores junto al campo afectado y no al final del formulario).
 * Estilos tomados de `input`, `label` y `passwordWrapper` de login.styles.ts.
 */
export function Field({ etiqueta, error, alternarVisibilidad, accion, secureTextEntry, multiline, onChangeText, onSubmitEditing, ...rest }: Props) {
  const [oculto, setOculto] = useState(true);
  // El error se muestra solo tras un intento de enviar; al volver a escribir en el campo desaparece.
  const [errorOculto, setErrorOculto] = useState<string>();
  useEffect(() => alEnviar(() => setErrorOculto(undefined)), []);
  const esPassword = !!alternarVisibilidad;

  return (
    <View style={styles.grupo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <View>
        <TextInput
          {...rest}
          onChangeText={(v) => { setErrorOculto(error); onChangeText?.(v); }}
          onSubmitEditing={(e) => { señalarEnvio(); onSubmitEditing?.(e); }}
          {...(rest.editable === false ? ({ tabIndex: -1, 'aria-disabled': true } as object) : null)}
          accessibilityLabel={etiqueta}
          multiline={multiline}
          secureTextEntry={esPassword ? oculto : secureTextEntry}
          placeholderTextColor={colors.textoTenue}
          style={[
            styles.input,
            multiline && styles.multilinea,
            (esPassword || !!accion) && { paddingRight: 48 },
            !!error && error !== errorOculto && styles.inputError,
            rest.editable === false && styles.soloLectura,
          ]}
        />
        {accion ? <View style={styles.ver}>{accion}</View> : null}
        {esPassword && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={oculto ? 'Mostrar contraseña' : 'Ocultar contraseña'}
            {...({ 'aria-pressed': !oculto } as object)}
            style={styles.ver}
            onPress={() => setOculto((o) => !o)}>
            <Ojo abierto={!oculto} />
          </Pressable>
        )}
      </View>
      {error && error !== errorOculto ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

/**
 * Ojo animado (0.1 s). La forma se calcula en cada cuadro con `p` (0 = abierto, 1 = cerrado): el párpado
 * superior baja hasta coincidir con el inferior y el ojo cerrado queda como una curva hacia abajo con tres
 * pestañas que nacen sobre la propia curva. Se anima con requestAnimationFrame (y no con transiciones CSS)
 * porque cambiar la forma de un trazo solo se puede interpolar así en todos los navegadores.
 * Con "reducir movimiento" cambia al instante.
 */
const DURACION_OJO = 100;
const punto = (t: number, p0: number[], p1: number[], p2: number[], p3: number[]) => {
  const u = 1 - t;
  const f = (i: number) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i];
  return [f(0), f(1)];
};

function Ojo({ abierto }: { abierto: boolean }) {
  const [p, setP] = useState(abierto ? 0 : 1);
  const actual = useRef(p);
  useEffect(() => {
    const meta = abierto ? 0 : 1;
    const reducir = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const duracion = reducir ? 0 : DURACION_OJO;
    const desde = actual.current;
    const ini = performance.now();
    let id = 0;
    const paso = (ahora: number) => {
      const k = duracion === 0 ? 1 : Math.min(1, (ahora - ini) / duracion);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; // ease-in-out
      actual.current = desde + (meta - desde) * e;
      setP(actual.current);
      if (k < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [abierto]);

  // Párpado superior: de 4.8 (ojo abierto) a 15.4 (cerrado). Inferior: de 19.2 a 15.4. Al final coinciden en una curva hacia abajo.
  const ys = 4.8 + (15.4 - 4.8) * p;
  const yi = 19.2 + (15.4 - 19.2) * p;
  const curva = (ym: number) => {
    const y1 = 12 + (ym - 12) * 0.62;
    return { p0: [2, 12], p1: [4.8, y1], p2: [8.2, ym], p3: [12, ym], d: `C4.8 ${y1.toFixed(2)} 8.2 ${ym.toFixed(2)} 12 ${ym.toFixed(2)}S19.2 ${y1.toFixed(2)} 22 12` };
  };
  const sup = curva(ys);
  const inf = curva(yi);
  // Pestañas: nacen sobre la curva (t=.58 a cada lado y el punto central) y salen hacia abajo; crecen al cerrar.
  const largo = 3.3 * p;
  const pestanas = [0.55, 1, 0.55].map((t, i) => {
    const lado = i === 2 ? -1 : 1;
    if (i === 1) return { x1: 12, y1: ys, x2: 12, y2: ys + largo };
    const [x, y] = punto(t, sup.p0, sup.p1, sup.p2, sup.p3);
    const xx = lado === 1 ? x : 24 - x;
    const dx = (lado === 1 ? -1 : 1) * 0.42 * largo;
    return { x1: xx, y1: y, x2: xx + dx, y2: y + largo * 0.95 };
  });

  return (
    <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ color: colors.primario, display: 'block' }}>
      <path d={`M2 12${sup.d}`} />
      <path d={`M2 12${inf.d}`} />
      <circle cx={12} cy={12} r={3.1} style={{ transformOrigin: '12px 12px', transform: `scale(${Math.max(0, 1 - p * 1.6)})`, opacity: Math.max(0, 1 - p * 1.8) }} />
      {p > 0.02 ? pestanas.map((l, i) => <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />) : null}
    </svg>
  );
}

const styles = StyleSheet.create({
  grupo: { marginBottom: 15 },
  etiqueta: { fontSize: 13, fontWeight: '600', color: colors.textoEtiqueta, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.bordeInput,
    borderRadius: radius.input,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.texto,
    backgroundColor: colors.superficie,
  },
  multilinea: { minHeight: 84, textAlignVertical: 'top' },
  soloLectura: { opacity: 0.55, backgroundColor: colors.fondoClaro, cursor: 'not-allowed', userSelect: 'none' } as never,
  inputError: { borderColor: colors.peligro },
  ver: { position: 'absolute', right: 6, top: 0, bottom: 0, width: 40, alignItems: 'center', justifyContent: 'center', cursor: 'pointer' } as never,
  error: { color: colors.peligro, fontSize: 12, marginTop: 4 },
});
