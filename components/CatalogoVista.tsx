import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ApartarProducto } from '@/components/ApartarProducto';
import { GaleriaFotos } from '@/components/GaleriaFotos';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Badge, Cargando, Vacio, ErrorCarga } from '@/components/ui/Feedback';
import { Card, PageHeader } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { useAsync } from '@/hooks/useAsync';
import { useLayout } from '@/hooks/useLayout';
import { useSession } from '@/hooks/useSession';
import { obtenerCatalogo } from '@/lib/api';
import { dinero, duracion } from '@/lib/format';
import type { Producto, Servicio } from '@/lib/types';
import { useDb } from '@/lib/store';

/**
 * SAL-01 · Catálogo interactivo (INT-03, CU-03, RF-M02-01/03).
 * Misma vista para visitantes (/catalogo-publico) y clientes (/catalogo); cambia
 * solo el botón de acción: invitar a iniciar sesión vs. "Agendar".
 * Se vuelve a pedir a la API cada vez que cambia el store (p. ej. tras una venta
 * que agota un producto) → "La lista se pide al servidor cada vez que se abre".
 */
/** Fotos de un servicio (hasta 6) o producto (1). `imagen` suelta es la foto única de un producto. */
const fotosDe = (el: Servicio | Producto): string[] => ('imagenes' in el && el.imagenes?.length ? el.imagenes : el.imagen ? [el.imagen] : []);

export function CatalogoVista({ autenticado }: { autenticado: boolean }) {
  const db = useDb();
  const { esMovil, esEscritorio } = useLayout();
  const [pestana, setPestana] = useState<'servicios' | 'productos'>('servicios');
  const [categoria, setCategoria] = useState<string>('Todas');
  const [apartando, setApartando] = useState<Producto>();
  const { usuario } = useSession();
  const esClienta = usuario?.rol === 'cliente';

  const { datos, cargando, error, recargar } = useAsync(() => obtenerCatalogo(), [db.revision]);

  const lista = datos ? (pestana === 'servicios' ? datos.servicios : datos.productos) : [];
  const categorias = ['Todas', ...Array.from(new Set(lista.map((x) => x.categoria)))];
  const filtrada = lista.filter((x) => categoria === 'Todas' || x.categoria === categoria);
  const columnas = esEscritorio ? 3 : esMovil ? 1 : 2;

  return (
    <>
      <PageHeader
        sobretitulo="Agua Marina · Clínica de belleza & Spa"
        titulo="Catálogo"
        descripcion="Servicios, tratamientos y productos disponibles, con precios vigentes."
      />

      <View style={styles.filtros}>
        <Chip texto="Servicios" activo={pestana === 'servicios'} onPress={() => { setPestana('servicios'); setCategoria('Todas'); }} />
        <Chip texto="Productos" activo={pestana === 'productos'} onPress={() => { setPestana('productos'); setCategoria('Todas'); }} />
      </View>
      <View style={[styles.filtros, { marginBottom: 20 }]}>
        {categorias.map((c) => (
          <Chip key={c} texto={c} activo={categoria === c} onPress={() => setCategoria(c)} />
        ))}
      </View>

      {cargando && !datos ? <Cargando /> : null}
      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} /> : null}
      {datos && !filtrada.length ? <Vacio titulo="Sin elementos" detalle="No hay elementos en esta categoría por ahora." /> : null}

      <View style={styles.grid}>
        {filtrada.map((el) => {
          const esProducto = 'stock' in el;
          const agotado = esProducto && (el as { agotado: boolean }).agotado;
          return (
            <Card key={el.id} style={[styles.item, { width: `${100 / columnas - 2}%` as never }]}>
              <GaleriaFotos fotos={fotosDe(el)} alt={el.nombre} />
              <View style={{ gap: 6, flex: 1 }}>
                <Text style={styles.categoria}>{el.categoria.toUpperCase()}</Text>
                <Text style={styles.nombre}>{el.nombre}</Text>
                <Text style={styles.desc}>{el.descripcion}</Text>
              </View>
              <View style={styles.pie}>
                <View style={{ gap: 4 }}>
                  <Text style={styles.precio}>{dinero(el.precio)}</Text>
                  {'duracionMin' in el ? <Text style={styles.meta}>Duración: {duracion(el.duracionMin)}</Text> : null}
                  {agotado ? <Badge tipo="error" texto="Agotado" /> : esProducto ? <Badge tipo="exito" texto="Disponible" /> : null}
                </View>
                {!esProducto ? (
                  <Link href={autenticado ? { pathname: '/agendar', params: { servicio: el.id } } : '/login'} asChild>
                    <Button compacto titulo={autenticado ? 'Agendar' : 'Inicia sesión para agendar'} />
                  </Link>
                ) : !agotado && esClienta ? (
                  <Button compacto titulo="Apartar" onPress={() => setApartando(el as Producto)} />
                ) : !agotado && !usuario ? (
                  <Link href="/login" asChild>
                    <Button compacto titulo="Inicia sesión para apartar" />
                  </Link>
                ) : null}
              </View>
            </Card>
          );
        })}
      </View>
      {apartando ? <ApartarProducto producto={apartando} alCerrar={() => setApartando(undefined)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  filtros: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  item: { padding: 0, overflow: 'hidden', gap: 12, minWidth: 240, flexGrow: 1 },
  categoria: { color: colors.primario, fontSize: 11, fontWeight: 'bold', letterSpacing: 1, paddingHorizontal: 16 },
  nombre: { fontSize: 17, fontWeight: 'bold', color: colors.texto, paddingHorizontal: 16 },
  desc: { fontSize: 13, color: colors.textoSecundario, lineHeight: 19, paddingHorizontal: 16 },
  pie: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', padding: 16, paddingTop: 0, gap: 8, flexWrap: 'wrap' },
  precio: { fontSize: 22, fontWeight: 'bold', color: colors.texto },
  meta: { fontSize: 12, color: colors.textoSecundario },
});
