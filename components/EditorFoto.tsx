import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Dialogo } from '@/components/ui/Dialogo';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/theme';

const VISTA = 280; // lado del recuadro en pantalla (px)
const DENSIDAD = 2; // el lienzo se dibuja al doble para que no se vea borroso
const SALIDA = 256; // lado de la foto guardada (px)

interface Ajuste { giro: number; angulo: number; zoom: number; x: number; y: number }

/** Dibuja la foto con el ajuste elegido en un lienzo cuadrado de `lado` px. Al cubrir siempre el cuadro, la foto nunca queda con huecos al girar 90°. */
function dibujar(ctx: CanvasRenderingContext2D, img: HTMLImageElement, lado: number, a: Ajuste) {
  const k = lado / VISTA;
  const vertical = a.giro % 2 !== 0;
  const base = VISTA / Math.min(vertical ? img.height : img.width, vertical ? img.width : img.height);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, lado, lado);
  ctx.save();
  ctx.translate(lado / 2 + a.x * k, lado / 2 + a.y * k);
  ctx.rotate(((a.giro * 90 + a.angulo) * Math.PI) / 180);
  ctx.scale(base * a.zoom * k, base * a.zoom * k);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  ctx.restore();
}

/** Recortar y girar: arrastra para encuadrar, deslizadores de zoom y ángulo, y giro de 90°. Entrega un JPEG cuadrado de 256 px. */
export function EditorFoto({ archivo, alCancelar, alGuardar }: { archivo: File; alCancelar: () => void; alGuardar: (fotoDataUri: string) => Promise<void> }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const arrastre = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState<string>();
  const [guardando, setGuardando] = useState(false);
  const [a, setA] = useState<Ajuste>({ giro: 0, angulo: 0, zoom: 1, x: 0, y: 0 });

  useEffect(() => {
    const url = URL.createObjectURL(archivo);
    const im = new window.Image();
    im.onload = () => setImg(im);
    im.onerror = () => setError('No se pudo leer la imagen.');
    im.src = url;
    return () => URL.revokeObjectURL(url);
  }, [archivo]);

  useEffect(() => {
    const ctx = lienzo.current?.getContext('2d');
    if (ctx && img) dibujar(ctx, img, VISTA * DENSIDAD, a);
  }, [img, a]);

  const guardar = async () => {
    if (!img) return;
    const salida = document.createElement('canvas');
    salida.width = salida.height = SALIDA;
    const ctx = salida.getContext('2d');
    if (!ctx) return;
    dibujar(ctx, img, SALIDA, a);
    setGuardando(true); setError(undefined);
    try { await alGuardar(salida.toDataURL('image/jpeg', 0.85)); } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar la foto.'); setGuardando(false); }
  };

  return (
    <Dialogo titulo="Recortar y girar foto" alCerrar={alCancelar}>
      <div style={{ position: 'relative', width: VISTA, height: VISTA, margin: '4px auto 14px', overflow: 'hidden', borderRadius: 8, background: '#000', touchAction: 'none' }}>
        <canvas
          ref={lienzo}
          width={VISTA * DENSIDAD}
          height={VISTA * DENSIDAD}
          style={{ width: VISTA, height: VISTA, display: 'block', cursor: 'grab' }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); arrastre.current = { px: e.clientX, py: e.clientY, x: a.x, y: a.y }; }}
          onPointerMove={(e) => { const d = arrastre.current; if (d) setA((p) => ({ ...p, x: d.x + e.clientX - d.px, y: d.y + e.clientY - d.py })); }}
          onPointerUp={() => { arrastre.current = null; }}
          onPointerCancel={() => { arrastre.current = null; }}
        />
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: '0 0 0 400px rgba(0,0,0,0.55)', border: '2px solid rgba(255,255,255,0.9)', pointerEvents: 'none' }} />
      </div>

      <View style={styles.fila}>
        <Text style={styles.etiqueta}>Zoom</Text>
        <input aria-label="Zoom" type="range" min={1} max={4} step={0.01} value={a.zoom} onChange={(e) => setA((p) => ({ ...p, zoom: Number(e.target.value) }))} style={{ flex: 1, accentColor: colors.primario } as never} />
      </View>
      <View style={styles.fila}>
        <Text style={styles.etiqueta}>Ángulo</Text>
        <input aria-label="Ángulo" type="range" min={-45} max={45} step={1} value={a.angulo} onChange={(e) => setA((p) => ({ ...p, angulo: Number(e.target.value) }))} style={{ flex: 1, accentColor: colors.primario } as never} />
        <Text style={styles.valor}>{a.angulo}°</Text>
      </View>
      <View style={[styles.fila, { gap: 8, flexWrap: 'wrap' }]}>
        <Button compacto variante="secundario" titulo="↺ Girar 90°" onPress={() => setA((p) => ({ ...p, giro: (p.giro + 3) % 4 }))} />
        <Button compacto variante="secundario" titulo="↻ Girar 90°" onPress={() => setA((p) => ({ ...p, giro: (p.giro + 1) % 4 }))} />
        <Button compacto variante="fantasma" titulo="Restablecer" onPress={() => setA({ giro: 0, angulo: 0, zoom: 1, x: 0, y: 0 })} />
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={[styles.fila, { gap: 8, justifyContent: 'flex-end', marginTop: 8 }]}>
        <Button compacto variante="fantasma" titulo="Cancelar" deshabilitado={guardando} onPress={alCancelar} />
        <Button compacto titulo="Guardar foto" cargando={guardando} deshabilitado={!img} onPress={() => void guardar()} />
      </View>
    </Dialogo>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  etiqueta: { width: 52, fontSize: 13, fontWeight: '600', color: colors.textoEtiqueta },
  valor: { width: 36, fontSize: 12, color: colors.textoTenue, textAlign: 'right' },
  error: { color: colors.peligro, fontSize: 12 },
});
