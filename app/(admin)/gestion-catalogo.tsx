import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { EditorImagenes } from '@/components/EditorImagenes';
import { Button } from '@/components/ui/Button';
import { Casilla } from '@/components/ui/Casilla';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { Badge, Cargando, Notice, ErrorCarga } from '@/components/ui/Feedback';
import { Dialogo } from '@/components/ui/Dialogo';
import { Card, Columnas, PageHeader } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { useAsync } from '@/hooks/useAsync';
import { ApiError, cambiarActivo, eliminarElemento, guardarElementoCatalogo, obtenerCatalogo } from '@/lib/api';
import { dinero, duracion } from '@/lib/format';
import { useDb } from '@/lib/store';
import type { Producto, Servicio } from '@/lib/types';
import { hayErrores, validarEntero, validarPrecio, type Errores } from '@/lib/validation';

/**
 * INT-07 · Gestión de catálogo (CU-09, ENT-06 "Alta y edición de servicio o
 * producto", RF-M02-02). Un MISMO formulario sirve para servicios y productos: al
 * elegir "Servicio" desaparecen existencia/mínimo/código y aparece "Duración".
 *  - La categoría es texto libre (sin tabla aparte), como pide el diseño.
 *  - Deshabilitar NO borra: es baja lógica con un interruptor en la lista.
 *  - En EDICIÓN no se modifica la existencia (solo con movimientos, en Inventario),
 *    para que el kárdex siempre cuadre.
 */
type Tipo = 'servicio' | 'producto';
type Campo = 'nombre' | 'precio' | 'categoria' | 'duracion' | 'stock' | 'codigo';
interface Form {
  id?: string;
  tipo: Tipo;
  nombre: string;
  descripcion: string;
  categoria: string;
  precio: string;
  duracion: string;
  stock: string;
  minimo: string;
  codigo: string;
  operativo: boolean;
  /** Servicio: hasta 6 fotos. Producto: una sola. */
  imagenes: string[];
}
const vacio = (tipo: Tipo): Form => ({ tipo, nombre: '', descripcion: '', categoria: '', precio: '', duracion: '60', stock: '0', minimo: '3', codigo: '', operativo: false, imagenes: [] });

export default function GestionCatalogo() {
  const db = useDb();
  const { datos, cargando, error, recargar } = useAsync(() => obtenerCatalogo(true), [db.revision]);
  const [pestana, setPestana] = useState<Tipo>('servicio');
  const [form, setForm] = useState<Form | null>(null);
  const [mensaje, setMensaje] = useState<string>();

  const [porEliminar, setPorEliminar] = useState<(Servicio | Producto) | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState<string>();

  const eliminar = async () => {
    if (!porEliminar) return;
    setEliminando(true);
    setErrorEliminar(undefined);
    try {
      await eliminarElemento(pestana, porEliminar.id);
      if (form?.id === porEliminar.id) setForm(null);
      setMensaje(`«${porEliminar.nombre}» se eliminó definitivamente.`);
      setPorEliminar(null);
      recargar();
    } catch (e) {
      setErrorEliminar(e instanceof ApiError ? e.message : 'No se pudo eliminar.');
    } finally {
      setEliminando(false);
    }
  };

  const lista = (pestana === 'servicio' ? datos?.servicios : datos?.productos) ?? [];

  const alternar = async (id: string, activo: boolean) => {
    await cambiarActivo(pestana, id, !activo);
    recargar();
  };

  const editar = (el: Servicio | Producto) =>
    setForm({
      id: el.id,
      tipo: pestana,
      nombre: el.nombre,
      descripcion: el.descripcion,
      categoria: el.categoria,
      precio: String(el.precio),
      duracion: 'duracionMin' in el ? String(el.duracionMin) : '60',
      stock: 'stock' in el ? String(el.stock) : '0',
      minimo: 'stockMinimo' in el ? String(el.stockMinimo) : '3',
      codigo: 'codigoBarras' in el ? el.codigoBarras ?? '' : '',
      operativo: 'operativo' in el ? !!el.operativo : false,
      imagenes: 'duracionMin' in el ? el.imagenes ?? (el.imagen ? [el.imagen] : []) : el.imagen ? [el.imagen] : [],
    });

  return (
    <>
      <PageHeader
        sobretitulo="Administración"
        titulo="Gestión de catálogo"
        descripcion="Agrega, edita o deshabilita servicios y productos."
        acciones={<Button compacto titulo={`+ Nuevo ${pestana}`} onPress={() => { setMensaje(undefined); setForm(vacio(pestana)); }} />}
      />
      {mensaje ? <Notice tipo="exito">{mensaje}</Notice> : null}
      <Columnas gap={20}>
        <View style={{ flex: 2, alignSelf: 'stretch', gap: 12 }}>
          <View style={styles.chips}>
            <Chip texto="Servicios" activo={pestana === 'servicio'} onPress={() => { setPestana('servicio'); setForm(null); }} />
            <Chip texto="Productos" activo={pestana === 'producto'} onPress={() => { setPestana('producto'); setForm(null); }} />
          </View>
          {cargando && !datos ? <Cargando /> : null}
          {error ? <ErrorCarga mensaje={error} onReintentar={recargar} /> : null}
          {lista.map((el) => (
            <Card key={el.id} style={[styles.fila, !el.activo && { opacity: 0.55 }]}>
              <View style={{ flex: 1, gap: 2, minWidth: 200 }}>
                <Text style={styles.nombre}>{el.nombre}</Text>
                <Text style={styles.sub}>
                  {el.categoria} · {'operativo' in el && el.operativo ? 'Operativo (no se vende)' : dinero(el.precio)}
                  {'duracionMin' in el ? ` · ${duracion(el.duracionMin)}` : ` · stock ${'stock' in el ? el.stock : ''}`}
                </Text>
                {!el.activo ? <Badge tipo="aviso" texto="Deshabilitado" /> : null}
              </View>
              <View style={styles.chips}>
                <Button compacto variante="secundario" titulo="Editar" onPress={() => { setMensaje(undefined); editar(el); }} />
                <Button compacto variante="fantasma" titulo={el.activo ? 'Deshabilitar' : 'Habilitar'} onPress={() => alternar(el.id, el.activo)} />
                <Button compacto variante="peligro" titulo="Eliminar" onPress={() => { setErrorEliminar(undefined); setPorEliminar(el); }} />
              </View>
            </Card>
          ))}
        </View>
        {porEliminar ? (
          <Dialogo titulo={`¿Eliminar ${pestana === 'servicio' ? 'este servicio' : 'este producto'}?`} alCerrar={() => setPorEliminar(null)} ancho={440}>
            <Text style={styles.sub}>«{porEliminar.nombre}» se eliminará de forma permanente: dejará de mostrarse en el panel y en todo el sitio, y esta acción no se puede deshacer.</Text>
            <Text style={[styles.sub, { marginTop: 8 }]}>Las citas, ventas y movimientos que ya lo usaron conservan su registro. Si solo quieres que no se ofrezca por ahora, usa «Deshabilitar».</Text>
            {errorEliminar ? <View style={{ marginTop: 8 }}><Notice tipo="error">{errorEliminar}</Notice></View> : null}
            <View style={[styles.chips, { marginTop: 14, justifyContent: 'flex-end' }]}>
              <Button compacto variante="secundario" titulo="Cancelar" onPress={() => setPorEliminar(null)} />
              <Button compacto variante="peligro" titulo="Eliminar definitivamente" cargando={eliminando} onPress={eliminar} />
            </View>
          </Dialogo>
        ) : null}
        {form ? (
          <View style={{ flex: 1, alignSelf: 'stretch', minWidth: 280 }}>
            <Formulario
              categorias={{ servicio: categoriasDe(datos?.servicios), producto: categoriasDe(datos?.productos) }}
              key={form.id ?? 'nuevo'}
              inicial={form}
              onCancelar={() => setForm(null)}
              onGuardado={(t) => {
                setForm(null);
                setMensaje(t);
                recargar();
              }}
            />
          </View>
        ) : null}
      </Columnas>
    </>
  );
}

/** Categorías ya usadas (sin repetir, en orden alfabético): alimentan el selector del formulario. */
const categoriasDe = (els?: (Servicio | Producto)[]) =>
  [...new Set((els ?? []).map((e) => e.categoria.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));

function Formulario({ inicial, categorias, onCancelar, onGuardado }: { inicial: Form; categorias: Record<Tipo, string[]>; onCancelar: () => void; onGuardado: (msg: string) => void }) {
  const [f, setF] = useState<Form>(inicial);
  const [nueva, setNueva] = useState(false);
  const [err, setErr] = useState<Errores<Campo>>({});
  const [errorApi, setErrorApi] = useState<string>();
  const [cargando, setCargando] = useState(false);
  const esServicio = f.tipo === 'servicio';
  const editando = !!f.id;
  const set = (k: keyof Form) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const guardar = async () => {
    setErrorApi(undefined);
    const e: Errores<Campo> = {
      nombre: f.nombre.trim() ? (f.nombre.length > 100 ? 'Máximo 100 caracteres.' : undefined) : 'El nombre es obligatorio.',
      categoria: f.categoria.trim() ? undefined : 'La categoría es obligatoria.',
      precio: !esServicio && f.operativo ? undefined : validarPrecio(f.precio),
      duracion: esServicio ? validarEntero(f.duracion, 'La duración', 1) : undefined,
      stock: !esServicio && !editando ? validarEntero(f.stock, 'La existencia inicial') : undefined,
    };
    setErr(e);
    if (hayErrores(e)) return;
    setCargando(true);
    try {
      const base = { id: f.id, nombre: f.nombre, descripcion: f.descripcion, categoria: f.categoria, precio: !esServicio && f.operativo ? 0 : Number(f.precio) };
      await guardarElementoCatalogo(
        esServicio
          ? { tipo: 'servicio', ...base, duracionMin: Number(f.duracion), imagenes: f.imagenes }
          : { tipo: 'producto', ...base, stock: Number(f.stock), stockMinimo: f.operativo ? 1 : 3, codigoBarras: f.codigo, operativo: f.operativo, imagen: f.imagenes[0] ?? null },
      );
      onGuardado(`${esServicio ? 'Servicio' : 'Producto'} guardado correctamente.`);
    } catch (ex) {
      if (ex instanceof ApiError && ex.detalle?.campo === 'codigoBarras') setErr({ codigo: ex.message });
      else setErrorApi(ex instanceof ApiError ? ex.message : 'No se pudo guardar.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <Card>
      <Text style={styles.titulo}>{editando ? 'Editar' : 'Nuevo'} {esServicio ? 'servicio' : 'producto'}</Text>
      {!editando ? (
        <View style={[styles.chips, { marginBottom: 12 }]}>
          <Chip texto="Servicio" activo={esServicio} onPress={() => setF({ ...f, tipo: 'servicio' })} />
          <Chip texto="Producto" activo={!esServicio} onPress={() => setF({ ...f, tipo: 'producto' })} />
        </View>
      ) : null}
      {errorApi ? <Notice tipo="error">{errorApi}</Notice> : null}
      <Field etiqueta="Nombre" value={f.nombre} onChangeText={set('nombre')} error={err.nombre} maxLength={100} />
      <Field etiqueta="Descripción" multiline value={f.descripcion} onChangeText={set('descripcion')} />
      <Text style={styles.etiquetaFotos}>Categoría</Text>
      <View style={[styles.chips, { marginBottom: 8 }]}>
        {categorias[f.tipo].map((c) => (
          <Chip key={c} texto={c} activo={!nueva && f.categoria === c} onPress={() => { setNueva(false); setF((p) => ({ ...p, categoria: c })); }} />
        ))}
        <Chip texto="+ Nueva categoría" activo={nueva} onPress={() => { setNueva(true); setF((p) => ({ ...p, categoria: categorias[p.tipo].includes(p.categoria) ? '' : p.categoria })); }} />
      </View>
      {nueva || categorias[f.tipo].length === 0 ? (
        <Field etiqueta="Nombre de la nueva categoría" value={f.categoria} onChangeText={set('categoria')} error={err.categoria} maxLength={60} />
      ) : err.categoria ? (
        <Notice tipo="error">{err.categoria}</Notice>
      ) : null}
      {!esServicio ? (
        <Casilla texto="Operativo: se inventaría pero no se vende (guantes, jabón…)" valor={f.operativo} onChange={(v) => setF((p) => ({ ...p, operativo: v, precio: v ? '0' : p.precio === '0' ? '' : p.precio }))} />
      ) : null}
      {!esServicio && f.operativo ? (
        <Notice tipo="info">Sin precio: no aparece en la venta ni en el catálogo público.</Notice>
      ) : (
        <Field etiqueta="Precio (MXN)" keyboardType="decimal-pad" value={f.precio} onChangeText={set('precio')} error={err.precio} />
      )}
      {esServicio ? (
        <Field etiqueta="Duración (minutos)" keyboardType="numeric" value={f.duracion} onChangeText={set('duracion')} error={err.duracion} />
      ) : (
        <>
          {!editando ? <Field etiqueta="Existencia inicial" keyboardType="numeric" value={f.stock} onChangeText={set('stock')} error={err.stock} /> : null}
          <Field etiqueta="Código de barras (opcional)" value={f.codigo} onChangeText={set('codigo')} error={err.codigo} maxLength={50} />
        </>
      )}
      <Text style={styles.etiquetaFotos}>{esServicio ? `Fotos del servicio (${f.imagenes.length}/6)` : 'Foto del producto'}</Text>
      <EditorImagenes max={esServicio ? 6 : 1} valor={f.imagenes} onChange={(v) => setF((p) => ({ ...p, imagenes: v }))} onError={setErrorApi} />
      <Button bloque titulo="Guardar" cargando={cargando} onPress={guardar} />
      <View style={{ height: 8 }} />
      <Button bloque variante="secundario" titulo="Cancelar" onPress={onCancelar} />
    </Card>
  );
}

const styles = StyleSheet.create({
  etiquetaFotos: { fontSize: 13, fontWeight: '600', color: colors.textoEtiqueta, marginBottom: 6 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', padding: 16 },
  nombre: { fontSize: 15, fontWeight: 'bold', color: colors.texto },
  sub: { fontSize: 12, color: colors.textoSecundario },
  titulo: { fontSize: 18, fontWeight: 'bold', color: colors.texto, marginBottom: 12 },
});
