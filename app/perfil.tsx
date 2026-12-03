import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { BotonGoogle } from '@/components/BotonGoogle';
import { EditorFoto } from '@/components/EditorFoto';
import { RutaProtegida } from '@/components/RutaProtegida';
import { Button } from '@/components/ui/Button';
import { Cargando, ErrorCarga, Notice } from '@/components/ui/Feedback';
import { Dialogo } from '@/components/ui/Dialogo';
import { Field } from '@/components/ui/Field';
import { Card, Columnas, PageHeader } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { useAsync } from '@/hooks/useAsync';
import { useSession } from '@/hooks/useSession';
import { ApiError, actualizarPerfil, eliminarMiCuenta, guardarFotoPerfil, guardarMiHistorial, obtenerMiHistorial } from '@/lib/api';
import { elegirImagen } from '@/lib/fotos';
import type { HistorialMedico } from '@/lib/types';
import { formatearTelefono, hayErrores, soloDigitos, validarNombre, validarTelefono, validarTextoObligatorio, type Errores } from '@/lib/validation';

type Aviso = { tipo: 'exito' | 'error'; texto: string } | undefined;
const mensaje = (e: unknown, defecto: string) => (e instanceof ApiError || e instanceof Error ? e.message : defecto);

/** Mi perfil (cliente y administradora): foto, datos personales y, para la clienta, su cuestionario de salud. */
export default function Perfil() {
  return (
    <RutaProtegida>
      <Contenido />
    </RutaProtegida>
  );
}

function Contenido() {
  const { usuario } = useSession();
  if (!usuario) return null;
  return (
    <>
      <PageHeader sobretitulo="Cuenta" titulo="Mi perfil" descripcion={usuario.rol === 'cliente' ? 'Tus datos, tu foto y tu cuestionario de salud.' : 'Tus datos y tu foto.'} />
      <Columnas gap={20}>
        <View style={styles.columna}><TarjetaDatos /><ZonaEliminar /></View>
        {usuario.rol === 'cliente' ? <View style={styles.columna}><TarjetaCuestionario /></View> : null}
      </Columnas>
    </>
  );
}

function TarjetaDatos() {
  const { usuario } = useSession();
  const [nombre, setNombre] = useState(usuario?.nombre ?? '');
  const [apellido, setApellido] = useState(usuario?.apellido ?? '');
  const [telefono, setTelefono] = useState(formatearTelefono(usuario?.telefono ?? ''));
  const [errores, setErrores] = useState<Errores<'nombre' | 'apellido' | 'telefono'>>({});
  const [aviso, setAviso] = useState<Aviso>();
  const [avisoFoto, setAvisoFoto] = useState<Aviso>();
  const [guardando, setGuardando] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [archivo, setArchivo] = useState<File | null>(null);
  if (!usuario) return null;

  const guardar = async () => {
    const e: Errores<'nombre' | 'apellido' | 'telefono'> = { nombre: validarNombre(nombre, 'El nombre'), apellido: validarNombre(apellido, 'El apellido'), telefono: validarTelefono(telefono) };
    setErrores(e);
    if (hayErrores(e)) return;
    setGuardando(true); setAviso(undefined);
    try {
      await actualizarPerfil({ nombre: nombre.trim(), apellido: apellido.trim(), telefono: soloDigitos(telefono) || undefined });
      setTelefono(formatearTelefono(telefono));
      setAviso({ tipo: 'exito', texto: 'Datos actualizados.' });
    } catch (err) { setAviso({ tipo: 'error', texto: mensaje(err, 'No se pudo guardar.') }); } finally { setGuardando(false); }
  };

  const elegirFoto = async () => {
    setAvisoFoto(undefined);
    const f = await elegirImagen();
    if (f) setArchivo(f);
  };
  const guardarFoto = async (foto: string) => {
    await guardarFotoPerfil(foto);
    setArchivo(null);
    setAvisoFoto({ tipo: 'exito', texto: 'Foto actualizada.' });
  };
  const quitarFoto = async () => {
    setAvisoFoto(undefined); setSubiendo(true);
    try { await guardarFotoPerfil(null); setAvisoFoto({ tipo: 'exito', texto: 'Foto eliminada.' }); }
    catch (err) { setAvisoFoto({ tipo: 'error', texto: mensaje(err, 'No se pudo quitar la foto.') }); } finally { setSubiendo(false); }
  };

  return (
    <Card>
      <Text style={styles.titulo}>Información personal</Text>
      <View style={styles.foto}>
        <Avatar usuario={usuario} tam={72} />
        <View style={{ gap: 8, flex: 1 }}>
          <View style={styles.botones}>
            <Button compacto variante="secundario" titulo={usuario.foto ? 'Cambiar foto' : 'Subir foto'} deshabilitado={subiendo} onPress={() => void elegirFoto()} />
            {usuario.foto ? <Button compacto variante="fantasma" titulo="Quitar foto" deshabilitado={subiendo} onPress={() => void quitarFoto()} /> : null}
          </View>
        </View>
      </View>
      {avisoFoto ? <Notice tipo={avisoFoto.tipo}>{avisoFoto.texto}</Notice> : null}
      {archivo ? <EditorFoto archivo={archivo} alCancelar={() => setArchivo(null)} alGuardar={guardarFoto} /> : null}

      <Field etiqueta="Nombre" value={nombre} onChangeText={setNombre} error={errores.nombre} autoComplete="given-name" />
      <Field etiqueta="Apellido" value={apellido} onChangeText={setApellido} error={errores.apellido} autoComplete="family-name" />
      <Field etiqueta="Teléfono (opcional)" keyboardType="phone-pad" value={telefono} onChangeText={(v) => setTelefono(formatearTelefono(v))} error={errores.telefono} autoComplete="tel" placeholder="*** *** ****" />
      <Field etiqueta="Correo electrónico" value={usuario.correo} editable={false} />
      {aviso ? <Notice tipo={aviso.tipo}>{aviso.texto}</Notice> : null}
      <Button bloque compacto titulo="Guardar cambios" cargando={guardando} onPress={() => void guardar()} />
    </Card>
  );
}

/** Eliminar cuenta: baja lógica (se deshabilita, no se borra de la base). Pide confirmar y escribir la contraseña. */
function ZonaEliminar() {
  const router = useRouter();
  const { usuario } = useSession();
  const conGoogle = !!usuario?.googleVinculado; // su identidad se confirma con Google (la cuenta de Google puede no tener contraseña propia)
  const [paso, setPaso] = useState<0 | 1 | 2>(0);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [enviando, setEnviando] = useState(false);
  const cerrar = () => { setPaso(0); setPassword(''); setError(undefined); };
  const eliminar = async (credencial?: string) => {
    if (!credencial && !password) return setError('Escribe tu contraseña para confirmar.');
    setEnviando(true); setError(undefined);
    try { await eliminarMiCuenta(password, credencial); router.replace('/'); }
    catch (err) { setError(mensaje(err, 'No se pudo eliminar la cuenta.')); setEnviando(false); }
  };
  return (
    <View style={styles.peligro}>
      <Card>
        <Text style={styles.titulo}>Eliminar cuenta</Text>
        <Button compacto variante="peligro" titulo="Eliminar mi cuenta" onPress={() => setPaso(1)} />
      </Card>
      {paso === 1 ? (
        <Dialogo titulo="¿Eliminar tu cuenta?" alCerrar={cerrar}>
          <Text style={styles.ayuda}>Se deshabilitará tu perfil y se cerrará tu sesión. Para volver a usar el sitio tendrías que comunicarte con la clínica.</Text>
          <View style={[styles.botones, { justifyContent: 'flex-end', marginTop: 8 }]}>
            <Button compacto variante="fantasma" titulo="Cancelar" onPress={cerrar} />
            <Button compacto variante="peligro" titulo="Continuar" onPress={() => setPaso(2)} />
          </View>
        </Dialogo>
      ) : null}
      {paso === 2 ? (
        <Dialogo titulo={conGoogle ? 'Confirma con Google' : 'Confirma con tu contraseña'} alCerrar={cerrar}>
          {conGoogle ? (
            <>
              <Text style={styles.ayuda}>Elige la cuenta de Google con la que entras ({usuario?.correo}) para confirmar que eres tú.</Text>
              <View style={{ marginVertical: 12 }}><BotonGoogle alCredencial={(c) => void eliminar(c)} /></View>
              {error ? <Notice tipo="error">{error}</Notice> : null}
              <View style={[styles.botones, { justifyContent: 'flex-end' }]}>
                <Button compacto variante="fantasma" titulo="Cancelar" deshabilitado={enviando} onPress={cerrar} />
              </View>
            </>
          ) : (
            <>
              <Field etiqueta="Contraseña" alternarVisibilidad value={password} onChangeText={setPassword} error={error} autoComplete="current-password" onSubmitEditing={() => void eliminar()} />
              <View style={[styles.botones, { justifyContent: 'flex-end' }]}>
                <Button compacto variante="fantasma" titulo="Cancelar" deshabilitado={enviando} onPress={cerrar} />
                <Button compacto variante="peligro" titulo="Eliminar cuenta" cargando={enviando} onPress={() => void eliminar()} />
              </View>
            </>
          )}
        </Dialogo>
      ) : null}
    </View>
  );
}

type CampoH = 'alergias' | 'lesiones' | 'cronicos' | 'observaciones';

/** Carga el cuestionario guardado y, cuando llega, monta el formulario ya relleno. */
function TarjetaCuestionario() {
  const { datos, cargando, error, recargar } = useAsync(() => obtenerMiHistorial(), []);
  return (
    <Card>
      <Text style={styles.titulo}>Cuestionario de salud</Text>
      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} /> : cargando && datos === null ? <Cargando filas={3} /> : <FormularioCuestionario inicial={datos} />}
    </Card>
  );
}

function FormularioCuestionario({ inicial }: { inicial: HistorialMedico | null }) {
  const [h, setH] = useState<Record<CampoH, string>>({
    alergias: inicial?.alergias ?? '', lesiones: inicial?.lesionesODolores ?? '', cronicos: inicial?.padecimientosCronicos ?? '', observaciones: inicial?.observacionesAdicionales ?? '',
  });
  const [lleno, setLleno] = useState(inicial !== null);
  const [errores, setErrores] = useState<Errores<CampoH>>({});
  const [aviso, setAviso] = useState<Aviso>();
  const [guardando, setGuardando] = useState(false);

  const guardar = async () => {
    const e: Errores<CampoH> = {
      alergias: validarTextoObligatorio(h.alergias, 'Alergias'),
      lesiones: validarTextoObligatorio(h.lesiones, 'Lesiones o dolores'),
      cronicos: validarTextoObligatorio(h.cronicos, 'Padecimientos crónicos'),
      observaciones: h.observaciones.trim().length > 500 ? 'Máximo 500 caracteres.' : undefined,
    };
    setErrores(e);
    if (hayErrores(e)) return;
    setGuardando(true); setAviso(undefined);
    try {
      await guardarMiHistorial({ alergias: h.alergias.trim(), lesionesODolores: h.lesiones.trim(), padecimientosCronicos: h.cronicos.trim(), observacionesAdicionales: h.observaciones.trim() || undefined });
      setLleno(true);
      setAviso({ tipo: 'exito', texto: 'Cuestionario actualizado.' });
    } catch (err) { setAviso({ tipo: 'error', texto: mensaje(err, 'No se pudo guardar.') }); } finally { setGuardando(false); }
  };

  return (
    <>
      {!lleno ? <Notice tipo="aviso">Aún no llenas tu cuestionario. Lo necesitas para poder agendar.</Notice> : null}
      <Field etiqueta="Alergias" placeholder="Medicamentos, cremas, aromas…" multiline value={h.alergias} onChangeText={(v) => setH({ ...h, alergias: v })} error={errores.alergias} />
      <Field etiqueta="Lesiones o dolores" multiline value={h.lesiones} onChangeText={(v) => setH({ ...h, lesiones: v })} error={errores.lesiones} />
      <Field etiqueta="Padecimientos crónicos" multiline value={h.cronicos} onChangeText={(v) => setH({ ...h, cronicos: v })} error={errores.cronicos} />
      <Field etiqueta="Observaciones adicionales (opcional)" multiline value={h.observaciones} onChangeText={(v) => setH({ ...h, observaciones: v })} error={errores.observaciones} />
      {aviso ? <Notice tipo={aviso.tipo}>{aviso.texto}</Notice> : null}
      <Button bloque compacto titulo={lleno ? 'Actualizar cuestionario' : 'Guardar cuestionario'} cargando={guardando} onPress={() => void guardar()} />
    </>
  );
}

const styles = StyleSheet.create({
  columna: { flexGrow: 1, flexBasis: 360, maxWidth: 560, width: '100%' },
  titulo: { fontSize: 16, fontWeight: 'bold', color: colors.texto, marginBottom: 12 },
  ayuda: { fontSize: 12, color: colors.textoTenue, marginBottom: 10 },
  foto: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 14 },
  peligro: { marginTop: 20, maxWidth: 560, width: '100%' },
  botones: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
