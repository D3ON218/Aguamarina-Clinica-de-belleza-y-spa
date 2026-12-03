import { Link, Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AccesoGoogle } from '@/components/AccesoGoogle';
import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Casilla } from '@/components/ui/Casilla';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Feedback';
import { Card } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { useSession } from '@/hooks/useSession';
import { ApiError, iniciarSesion } from '@/lib/api';
import { validarCorreo } from '@/lib/validation';
import { dataset } from '@/lib/web';

/**
 * INT-01 · Inicio de sesión (CU-10, ENT-01). Un solo formulario para clientas y administradora: el
 * rol sale de la cuenta, no de un selector. Escritorio: hero a la izquierda (marca arriba, mensaje
 * abajo, sobre un fondo de agua difuminado con olas) y la tarjeta a la derecha centrada a lo alto.
 * Móvil: se apilan. Los colores son del tema, así que funciona en claro y oscuro.
 */
export default function Login() {
  const router = useRouter();
  const { listo, usuario } = useSession();

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [errorCorreo, setErrorCorreo] = useState<string>();
  const [errorGeneral, setErrorGeneral] = useState<string>();
  const [cargando, setCargando] = useState(false);
  const [recordar, setRecordar] = useState(false);

  // Si ya hay sesión, no tiene sentido mostrar el login.
  if (listo && usuario) return <Redirect href={usuario.rol === 'admin' ? '/agenda' : '/catalogo'} />;

  const enviar = async () => {
    setErrorGeneral(undefined);
    const e = validarCorreo(correo);
    setErrorCorreo(e);
    if (e) return;
    if (!password) return setErrorGeneral('Escribe tu contraseña.');
    setCargando(true);
    try {
      const u = await iniciarSesion(correo, password, recordar);
      router.replace(u.rol === 'admin' ? '/agenda' : '/catalogo');
    } catch (err) {
      setErrorGeneral(err instanceof ApiError ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setCargando(false);
    }
  };

  const retraso = (s: number) => ({ '--d': `${s}s` }) as never;

  return (
    <AuthLayout titulo="Todo lo que necesitas, en un solo lugar." texto="Consulta servicios y productos, agenda tu cita en minutos y conserva tu historial en un solo lugar.">
          <Card style={styles.card}>
            <View {...dataset({ anim: 'rise' })} style={retraso(0.18)}>
              <Text style={styles.subtitle}>BIENVENIDO DE NUEVO</Text>
              <Text accessibilityRole="header" style={styles.title}>Inicia sesión</Text>
              <Text style={styles.description}>Explora productos únicos y servicios de confianza.</Text>

              {errorGeneral ? <Notice tipo="error">{errorGeneral}</Notice> : null}

              <Field
                etiqueta="Correo electrónico"
                placeholder="johanna@gmail.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                value={correo}
                onChangeText={setCorreo}
                error={errorCorreo}
              />
              <Field
                etiqueta="Contraseña"
                placeholder="•••••••••"
                alternarVisibilidad
                autoComplete="current-password"
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={enviar}
              />

              <View style={styles.rowOptions}>
                <Casilla texto="Mantener sesión iniciada" valor={recordar} onChange={setRecordar} />
                <Link href="/recuperar" style={styles.linkText}>¿Olvidaste tu contraseña?</Link>
              </View>

              <Button bloque cargando={cargando} titulo="Ingresar →" onPress={enviar} />

              <AccesoGoogle recordar={recordar} alError={setErrorGeneral} />

              <View style={styles.footerRow}>
                <Text style={styles.footerText}>¿Aún no tienes una cuenta? </Text>
                <Link href="/registro" style={styles.signUpText}>Crear cuenta</Link>
              </View>
            </View>
          </Card>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  card: { padding: 28, width: '100%', maxWidth: 480 },
  subtitle: { color: colors.primario, fontSize: 12, fontWeight: 'bold', letterSpacing: 1 },
  title: { fontSize: 28, fontWeight: 'bold', color: colors.texto, marginTop: 4 },
  description: { color: colors.textoSecundario, fontSize: 14, marginBottom: 20 },
  rowOptions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 4, marginBottom: 16 },
  linkText: { fontSize: 13, color: colors.primario, fontWeight: '500' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  footerText: { color: colors.textoSecundario, fontSize: 13 },
  signUpText: { color: colors.primario, fontWeight: 'bold', fontSize: 13 },
});
