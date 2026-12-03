import { Link, Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AccesoGoogle } from '@/components/AccesoGoogle';
import { AuthLayout } from '@/components/AuthLayout';
import { AvisoLegal } from '@/components/AvisoLegal';
import { Button } from '@/components/ui/Button';
import { Casilla } from '@/components/ui/Casilla';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Feedback';
import { Card } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { dataset } from '@/lib/web';
import { useSession } from '@/hooks/useSession';
import { ApiError, iniciarSesion, registrarCuenta } from '@/lib/api';
import {
  hayErrores,
  validarCorreo,
  validarNombre,
  validarPassword,
  validarTelefono,
  validarTextoObligatorio,
  type Errores,
} from '@/lib/validation';

/**
 * INT-02 · Registro de cuenta + cuestionario de salud (CU-01, ENT-02 y ENT-03).
 *
 * Flujo del diseño en DOS pasos y UNA sola operación contra la API:
 *   Paso 1 (datos de cuenta) → se valida y se CONSERVA en memoria, no se envía.
 *   Paso 2 (cuestionario)    → "Crear cuenta" envía cuenta + expediente juntos (ALG-03).
 * "Regresar" vuelve al paso 1 sin perder lo escrito (el estado vive en este
 * componente y no se reinicia al cambiar de paso).
 * RNB-01 / RF-M01-02: el cuestionario es obligatorio; por eso no se admiten campos
 * vacíos y se pide escribir "Ninguna" (un vacío siempre significa "olvidé responder").
 */
type CampoP1 = 'nombre' | 'apellido' | 'correo' | 'telefono' | 'password' | 'confirmar' | 'privacidad';
type CampoP2 = 'alergias' | 'lesiones' | 'cronicos' | 'observaciones';

export default function Registro() {
  const router = useRouter();
  const { listo, usuario } = useSession();

  const [paso, setPaso] = useState<1 | 2>(1);
  const [d, setD] = useState({ nombre: '', apellido: '', correo: '', telefono: '', password: '', confirmar: '', privacidad: false });
  const [h, setH] = useState({ alergias: '', lesiones: '', cronicos: '', observaciones: '' });
  const [err1, setErr1] = useState<Errores<CampoP1>>({});
  const [err2, setErr2] = useState<Errores<CampoP2>>({});
  const [errorGeneral, setErrorGeneral] = useState<string>();
  const [cargando, setCargando] = useState(false);
  const [leyendo, setLeyendo] = useState(false);

  if (listo && usuario) return <Redirect href={usuario.rol === 'admin' ? '/agenda' : '/catalogo'} />;

  const continuar = () => {
    const e: Errores<CampoP1> = {
      nombre: validarNombre(d.nombre, 'El nombre'),
      apellido: validarNombre(d.apellido, 'Los apellidos'),
      correo: validarCorreo(d.correo),
      telefono: validarTelefono(d.telefono),
      password: validarPassword(d.password),
      confirmar: d.confirmar !== d.password ? 'Las contraseñas no coinciden.' : undefined,
      privacidad: d.privacidad ? undefined : 'Debes aceptar el aviso de privacidad para continuar.',
    };
    setErr1(e);
    if (!hayErrores(e)) setPaso(2);
  };

  const crear = async () => {
    setErrorGeneral(undefined);
    const e: Errores<CampoP2> = {
      alergias: validarTextoObligatorio(h.alergias, 'Alergias'),
      lesiones: validarTextoObligatorio(h.lesiones, 'Lesiones o dolores'),
      cronicos: validarTextoObligatorio(h.cronicos, 'Padecimientos crónicos'),
      observaciones: h.observaciones.length > 500 ? 'Máximo 500 caracteres.' : undefined,
    };
    setErr2(e);
    if (hayErrores(e)) return;

    setCargando(true);
    try {
      await registrarCuenta({
        nombre: d.nombre,
        apellido: d.apellido,
        correo: d.correo,
        telefono: d.telefono,
        password: d.password,
        historial: {
          alergias: h.alergias.trim(),
          lesionesODolores: h.lesiones.trim(),
          padecimientosCronicos: h.cronicos.trim(),
          observacionesAdicionales: h.observaciones.trim() || undefined,
        },
      });
      // El diseño devuelve a INT-01; aquí se inicia sesión directamente (menos pasos para la clienta, RNF-05).
      await iniciarSesion(d.correo, d.password);
      router.replace('/catalogo');
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // Correo duplicado: se regresa al paso 1 donde está el campo afectado.
        setErr1({ correo: err.message });
        setPaso(1);
      } else {
        setErrorGeneral(err instanceof ApiError ? err.message : 'No se pudo crear la cuenta.');
      }
    } finally {
      setCargando(false);
    }
  };

  return (
    <AuthLayout titulo="Tu próxima cita está a un clic." texto="Crea tu cuenta, llena tu cuestionario de salud una sola vez y reserva cuando quieras.">
      <Card style={styles.card}>
        <View {...dataset({ anim: 'rise' })} style={{ '--d': '0.18s' } as never}>
        <Text style={styles.subtitle}>{paso === 1 ? 'PASO 1 DE 2' : 'PASO 2 DE 2'}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {paso === 1 ? 'Crear cuenta' : 'Cuestionario de salud'}
        </Text>
        <Text style={styles.description}>
          {paso === 1
            ? 'Con tu cuenta podrás agendar y consultar tus citas.'
            : 'Tu historial solo lo verá la administradora. Si algo no aplica, escribe "Ninguna".'}
        </Text>

        {errorGeneral ? <Notice tipo="error">{errorGeneral}</Notice> : null}

        {paso === 1 ? (
          <>
            <AccesoGoogle alError={setErrorGeneral} separador="abajo" />
            <Field etiqueta="Nombre(s)" value={d.nombre} onChangeText={(v) => setD({ ...d, nombre: v })} error={err1.nombre} autoComplete="given-name" />
            <Field etiqueta="Apellidos" value={d.apellido} onChangeText={(v) => setD({ ...d, apellido: v })} error={err1.apellido} autoComplete="family-name" />
            <Field etiqueta="Correo electrónico" placeholder="johanna@gmail.com" keyboardType="email-address" autoCapitalize="none" value={d.correo} onChangeText={(v) => setD({ ...d, correo: v })} error={err1.correo} autoComplete="email" />
            <Field etiqueta="Teléfono (opcional)" keyboardType="phone-pad" value={d.telefono} onChangeText={(v) => setD({ ...d, telefono: v })} error={err1.telefono} autoComplete="tel" />
            <Field etiqueta="Contraseña" alternarVisibilidad value={d.password} onChangeText={(v) => setD({ ...d, password: v })} error={err1.password} autoComplete="new-password" />
            <Field etiqueta="Confirmar contraseña" alternarVisibilidad value={d.confirmar} onChangeText={(v) => setD({ ...d, confirmar: v })} error={err1.confirmar} autoComplete="new-password" />

            <View style={{ marginBottom: 15 }}>
              <Casilla texto="Acepto el aviso de privacidad." valor={d.privacidad} onChange={(v) => setD({ ...d, privacidad: v })} />
              <Pressable accessibilityRole="button" onPress={() => setLeyendo(true)} style={{ marginLeft: 32, alignSelf: 'flex-start' }}><Text style={{ color: colors.acentoFuerte, fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' }}>Leer el aviso de privacidad</Text></Pressable>
              {leyendo ? <AvisoLegal tipo="privacidad" alCerrar={() => setLeyendo(false)} /> : null}
              {err1.privacidad ? <Text style={styles.error}>{err1.privacidad}</Text> : null}
            </View>

            <Button bloque titulo="Continuar →" onPress={continuar} />
          </>
        ) : (
          <>
            <Field etiqueta="Alergias" placeholder="Medicamentos, cremas, aromas…" multiline value={h.alergias} onChangeText={(v) => setH({ ...h, alergias: v })} error={err2.alergias} />
            <Field etiqueta="Lesiones o dolores" placeholder="Zonas con dolor o lesiones recientes" multiline value={h.lesiones} onChangeText={(v) => setH({ ...h, lesiones: v })} error={err2.lesiones} />
            <Field etiqueta="Padecimientos crónicos" placeholder="Diabetes, hipertensión, etc." multiline value={h.cronicos} onChangeText={(v) => setH({ ...h, cronicos: v })} error={err2.cronicos} />
            <Field etiqueta="Observaciones (opcional)" placeholder="Algo más que debamos saber" multiline value={h.observaciones} onChangeText={(v) => setH({ ...h, observaciones: v })} error={err2.observaciones} />
            <Button bloque cargando={cargando} titulo="Crear cuenta" onPress={crear} />
            <View style={{ height: 10 }} />
            <Button bloque variante="secundario" titulo="Regresar" onPress={() => setPaso(1)} />
          </>
        )}

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>¿Ya tienes cuenta? </Text>
          <Link href="/login" style={styles.signUpText}>
            Inicia sesión
          </Link>
        </View>
        </View>
      </Card>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 520, padding: 28 },
  subtitle: { color: colors.primario, fontSize: 12, fontWeight: 'bold', letterSpacing: 1 },
  title: { fontSize: 28, fontWeight: 'bold', color: colors.texto, marginTop: 4 },
  description: { color: colors.textoSecundario, fontSize: 14, marginBottom: 20 },
  error: { color: colors.peligro, fontSize: 12, marginTop: 4 },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  footerText: { color: colors.textoSecundario, fontSize: 13 },
  signUpText: { color: colors.primario, fontWeight: 'bold', fontSize: 13 },
});
