import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AvisoLegal } from '@/components/AvisoLegal';
import { BotonGoogle, googleDisponible } from '@/components/BotonGoogle';
import { Button } from '@/components/ui/Button';
import { Casilla } from '@/components/ui/Casilla';
import { Dialogo } from '@/components/ui/Dialogo';
import { Notice } from '@/components/ui/Feedback';
import { Field } from '@/components/ui/Field';
import { colors } from '@/constants/theme';
import { ApiError, iniciarSesionGoogle, type GoogleNueva } from '@/lib/api';
import { formatearTelefono, soloDigitos, validarTelefono } from '@/lib/validation';

/**
 * "Continuar con Google" para el login y el registro. Cuenta conocida → entra. Correo nuevo → antes de crear la cuenta se
 * confirma el nombre, se pide el teléfono (opcional) y se acepta el aviso de privacidad.
 */
export function AccesoGoogle({ recordar = false, alError, separador = 'arriba' }: { recordar?: boolean; alError: (m: string) => void; separador?: 'arriba' | 'abajo' }) {
  const router = useRouter();
  const [credencial, setCredencial] = useState<string>();
  const [nueva, setNueva] = useState<GoogleNueva>();
  const [ocupado, setOcupado] = useState(false);

  const entrar = (u: { rol: string }) => router.replace(u.rol === 'admin' ? '/agenda' : '/catalogo');

  const alCredencial = async (c: string) => {
    setOcupado(true);
    try {
      const r = await iniciarSesionGoogle(c, undefined, recordar);
      if ('usuario' in r) return entrar(r.usuario);
      setCredencial(c);
      setNueva(r);
    } catch (e) {
      alError(e instanceof ApiError ? e.message : 'No se pudo iniciar sesión con Google.');
    } finally {
      setOcupado(false);
    }
  };

  if (!googleDisponible) return null;
  const linea = <View style={styles.separador}><View style={styles.regla} /><Text style={styles.o}>o</Text><View style={styles.regla} /></View>;
  return (
    <View style={{ marginVertical: 14, gap: 10 }}>
      {separador === 'abajo' ? null : linea}
      <BotonGoogle alCredencial={alCredencial} />
      {ocupado ? <Text style={styles.nota}>Verificando con Google…</Text> : null}
      {separador === 'abajo' ? linea : null}
      {nueva && credencial ? <DialogoNueva datos={nueva} credencial={credencial} recordar={recordar} alCerrar={() => setNueva(undefined)} alEntrar={entrar} /> : null}
    </View>
  );
}

function DialogoNueva({ datos, credencial, recordar, alCerrar, alEntrar }: { datos: GoogleNueva; credencial: string; recordar: boolean; alCerrar: () => void; alEntrar: (u: { rol: string }) => void }) {
  const [nombre, setNombre] = useState(datos.nombre);
  const [apellido, setApellido] = useState(datos.apellido);
  const [telefono, setTelefono] = useState('');
  const [acepto, setAcepto] = useState(false);
  const [leyendo, setLeyendo] = useState(false);
  const [error, setError] = useState<string>();
  const [cargando, setCargando] = useState(false);

  const crear = async () => {
    const falta = !nombre.trim() ? 'Escribe tu nombre.' : !apellido.trim() ? 'Escribe tu apellido.' : validarTelefono(telefono) ?? (!acepto ? 'Acepta el aviso de privacidad para crear tu cuenta.' : undefined);
    if (falta) return setError(falta);
    setCargando(true);
    setError(undefined);
    try {
      const r = await iniciarSesionGoogle(credencial, { nombre: nombre.trim(), apellido: apellido.trim(), telefono: soloDigitos(telefono) || undefined }, recordar);
      if ('usuario' in r) alEntrar(r.usuario);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo crear tu cuenta.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <Dialogo titulo="Termina de crear tu cuenta" alCerrar={alCerrar} ancho={460}>
      <View style={{ marginTop: 4 }}>
        <Field etiqueta="Nombre" value={nombre} onChangeText={setNombre} autoComplete="given-name" />
        <Field etiqueta="Apellido" value={apellido} onChangeText={setApellido} autoComplete="family-name" />
        <Field etiqueta="Teléfono (opcional)" keyboardType="phone-pad" value={telefono} onChangeText={(v) => setTelefono(formatearTelefono(v))} placeholder="351 225 2112" />
        <Casilla texto="Acepto el aviso de privacidad." valor={acepto} onChange={setAcepto} />
        <Text accessibilityRole="button" onPress={() => setLeyendo(true)} style={styles.enlace}>Leer el aviso de privacidad</Text>
        {leyendo ? <AvisoLegal tipo="privacidad" alCerrar={() => setLeyendo(false)} /> : null}
        {error ? <View style={{ marginTop: 10 }}><Notice tipo="error">{error}</Notice></View> : null}
        <View style={styles.botones}>
          <Button compacto titulo="Crear mi cuenta" cargando={cargando} onPress={crear} />
          <Button compacto variante="fantasma" titulo="Cancelar" onPress={alCerrar} />
        </View>
      </View>
    </Dialogo>
  );
}

const styles = StyleSheet.create({
  separador: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  regla: { flex: 1, height: 1, backgroundColor: colors.borde },
  o: { fontSize: 12, color: colors.textoTenue },
  nota: { fontSize: 13, color: colors.textoSecundario, textAlign: 'center' },
  enlace: { marginLeft: 32, marginTop: 4, color: colors.acentoFuerte, fontSize: 13, fontWeight: '600', textDecorationLine: 'underline', alignSelf: 'flex-start' } as never,
  botones: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
});
