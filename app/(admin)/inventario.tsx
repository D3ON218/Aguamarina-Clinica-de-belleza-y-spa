import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { Badge, Cargando, Notice, ErrorCarga } from '@/components/ui/Feedback';
import { Dialogo } from '@/components/ui/Dialogo';
import { Card, PageHeader } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { useAsync } from '@/hooks/useAsync';
import { ApiError, obtenerInventario, registrarMovimiento } from '@/lib/api';
import { useDb } from '@/lib/store';
import type { MovimientoInventario } from '@/lib/types';

/**
 * INT-09 · Inventario y alertas de stock (CU-06, ENT-08, SAL-07; RF-M04-02/03, RNB-04).
 *  - Alerta cuando existencia <= mínimo (RNB-04): se resalta en la tabla y en un
 *    aviso superior. En la app móvil además será una notificación push; en web la
 *    alerta es visual (las push requieren service worker y quedan como mejora).
 *  - Ningún movimiento puede dejar el stock en negativo (lo valida la API).
 *  - "Ajuste" fija la existencia al conteo físico indicado.
 *  - Cada producto tiene un lápiz que abre la ventana "Registrar movimiento" de ESE producto.
 */
const TIPOS: MovimientoInventario['tipo'][] = ['entrada', 'salida', 'ajuste'];

export default function Inventario() {
  const db = useDb();
  const { datos, cargando, error, recargar } = useAsync(() => obtenerInventario(), [db.revision]);
  const [idProducto, setIdProducto] = useState<string>(''); // producto cuya ventana de movimiento está abierta ('' = cerrada)
  const [tipo, setTipo] = useState<MovimientoInventario['tipo']>('entrada');
  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [msg, setMsg] = useState<{ tipo: 'exito' | 'error' | 'aviso'; texto: string }>();
  const [aviso, setAviso] = useState<{ tipo: 'exito' | 'error' | 'aviso'; texto: string }>();
  const [enviando, setEnviando] = useState(false);

  const enAlerta = (datos?.productos ?? []).filter((p) => p.enAlerta);
  const venta = (datos?.productos ?? []).filter((p) => !p.operativo);
  const operativos = (datos?.productos ?? []).filter((p) => p.operativo);
  const nombreDe = (id: string) => datos?.productos.find((p) => p.id === id)?.nombre ?? id;

  const abrir = (id: string) => {
    setMsg(undefined);
    setAviso(undefined);
    setTipo('entrada');
    setCantidad('');
    setMotivo('');
    setIdProducto(id);
  };
  const cerrar = () => setIdProducto('');

  const guardar = async () => {
    setMsg(undefined);
    const n = Number(cantidad);
    if (!cantidad.trim() || !Number.isInteger(n) || n < 0) return setMsg({ tipo: 'error', texto: 'La cantidad debe ser un número entero válido.' });
    setEnviando(true);
    try {
      const r = await registrarMovimiento(idProducto, tipo, n, motivo);
      setAviso(
        r.enAlerta
          ? { tipo: 'aviso', texto: `Movimiento guardado. "${r.producto.nombre}" está en o bajo su stock mínimo.` }
          : { tipo: 'exito', texto: `Movimiento guardado en "${r.producto.nombre}".` },
      );
      cerrar();
      recargar();
    } catch (e) {
      setMsg({ tipo: 'error', texto: e instanceof ApiError ? e.message : 'No se pudo guardar.' });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <PageHeader sobretitulo="Administración" titulo="Inventario" descripcion="Existencias, alertas de stock mínimo y movimientos." />
      {enAlerta.length ? (
        <Notice tipo="aviso">
          Stock mínimo alcanzado en: {enAlerta.map((p) => `${p.nombre} (${p.stock})`).join(' · ')}
        </Notice>
      ) : null}
      {aviso ? <Notice tipo={aviso.tipo}>{aviso.texto}</Notice> : null}
      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} /> : null}
      {cargando && !datos ? <Cargando /> : null}

      <View style={{ alignSelf: 'stretch', gap: 24 }}>
          {[{ titulo: 'Productos a la venta', lista: venta }, { titulo: 'Insumos operativos (uso interno, no se venden)', lista: operativos }].map((g) => (
            <View key={g.titulo} style={{ gap: 12 }}>
              <Text style={styles.titulo}>{g.titulo} · {g.lista.length}</Text>
              {!g.lista.length && datos ? <Text style={styles.sub}>No hay elementos en esta sección.</Text> : null}
              {g.lista.map((p) => (
                <Card key={p.id} style={[styles.fila, p.enAlerta && { borderWidth: 1, borderColor: colors.aviso }]}>
                  <View style={{ flex: 1, minWidth: 200 }}>
                    <Text style={styles.nombre}>{p.nombre}</Text>
                    <Text style={styles.sub}>Mínimo: {p.stockMinimo}{p.codigoBarras ? ` · ${p.codigoBarras}` : ''}{!p.activo ? ' · deshabilitado' : ''}</Text>
                  </View>
                  <Text style={[styles.stock, p.enAlerta && { color: colors.aviso }]}>{p.stock}</Text>
                  {p.stock <= 0 ? <Badge tipo="error" texto="Agotado" /> : p.enAlerta ? <Badge tipo="aviso" texto="Stock mínimo" /> : <Badge tipo="exito" texto="OK" />}
                  <Pressable accessibilityRole="button" accessibilityLabel={`Registrar movimiento de ${p.nombre}`} onPress={() => abrir(p.id)} style={styles.lapiz}>
                    <View style={{ width: 20, height: 20, color: colors.texto } as never}>
                      <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 4H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-1" />
                        <path d="M18.4 2.6a1.9 1.9 0 0 1 2.7 2.7l-8.4 8.4a2 2 0 0 1-.9.5l-2.7.8a.5.5 0 0 1-.6-.6l.8-2.7a2 2 0 0 1 .5-.9z" />
                        <path d="m17 4 3 3" />
                      </svg>
                    </View>
                  </Pressable>
                </Card>
              ))}
            </View>
          ))}

          <Text style={styles.titulo}>Últimos movimientos</Text>
          <Card>
            {(datos?.movimientos ?? []).map((m) => (
              <View key={m.id} style={styles.mov}>
                <Text style={styles.sub}>{new Date(m.fecha).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })}</Text>
                <Text style={[styles.nombre, { flex: 1 }]}>{nombreDe(m.idProducto)}</Text>
                <Text style={styles.sub}>{m.tipo} {m.cantidad} · {m.motivo}</Text>
              </View>
            ))}
          </Card>
      </View>

      {idProducto ? (
        <Dialogo titulo={`Registrar movimiento · ${nombreDe(idProducto)}`} alCerrar={cerrar} conX ancho={420}>
          <Text style={styles.etiqueta}>Tipo</Text>
          <View style={styles.chips}>
            {TIPOS.map((t) => <Chip key={t} texto={t === 'ajuste' ? 'ajuste (conteo)' : t} activo={tipo === t} onPress={() => setTipo(t)} />)}
          </View>
          <Field etiqueta={tipo === 'ajuste' ? 'Existencia real contada' : 'Cantidad'} keyboardType="numeric" value={cantidad} onChangeText={setCantidad} />
          <Field etiqueta="Motivo" placeholder="Ej. Compra a proveedor, merma…" value={motivo} onChangeText={setMotivo} />
          {msg ? <Notice tipo={msg.tipo}>{msg.texto}</Notice> : null}
          <Button bloque titulo="Guardar movimiento" cargando={enviando} onPress={guardar} />
        </Dialogo>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: 16 },
  nombre: { fontSize: 14, fontWeight: 'bold', color: colors.texto },
  sub: { fontSize: 12, color: colors.textoSecundario },
  stock: { fontSize: 26, fontWeight: 'bold', color: colors.texto, minWidth: 40, textAlign: 'right' },
  titulo: { fontSize: 18, fontWeight: 'bold', color: colors.texto, marginBottom: 8 },
  etiqueta: { fontSize: 13, fontWeight: '600', color: colors.textoEtiqueta, marginBottom: 6 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 12 },
  lapiz: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.borde },
  mov: { flexDirection: 'row', gap: 12, paddingVertical: 6, flexWrap: 'wrap' },
});
