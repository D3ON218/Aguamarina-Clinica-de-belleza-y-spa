import { Link, Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PageShell } from '@/components/PageShell';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Feedback';
import { Card, Columnas } from '@/components/ui/Layout';
import { colors, fonts } from '@/constants/theme';
import { useLayout } from '@/hooks/useLayout';
import { useSession } from '@/hooks/useSession';
import { ApiError, iniciarSesion } from '@/lib/api';
import { CUENTA_DEMO_ADMIN, CUENTA_DEMO_CLIENTE } from '@/lib/seed';
import type { Rol } from '@/lib/types';
import { validarCorreo } from '@/lib/validation';

/**
 * INT-01 · Inicio de sesión (CU-10, ENT-01). Réplica web de app/(tabs)/index.tsx
 * de la app móvil: mismo texto, mismo orden (selector de rol → correo → contraseña
 * → recordarme/olvidé → botón → crear cuenta) y mismos colores. En escritorio el
 * "hero" va a la izquierda y la tarjeta a la derecha; en móvil se apilan.
 */
export default function Login() {
  const router = useRouter();
  const { esEscritorio } = useLayout();
  const { listo, usuario } = useSession();

  const [rol, setRol] = useState<Rol>('cliente');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [errorCorreo, setErrorCorreo] = useState<string>();
  const [errorGeneral, setErrorGeneral] = useState<string>();
  const [cargando, setCargando] = useState(false);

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
      const u = await iniciarSesion(correo, password, rol);
      router.replace(u.rol === 'admin' ? '/agenda' : '/catalogo');
    } catch (err) {
      setErrorGeneral(err instanceof ApiError ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setCargando(false);
    }
  };

  const usarDemo = () => {
    const c = rol === 'admin' ? CUENTA_DEMO_ADMIN : CUENTA_DEMO_CLIENTE;
    setCorreo(c.correo);
    setPassword(c.password);
  };

  return (
    <PageShell oscuro>
      <Columnas gap={40}>
        <View style={[styles.hero, esEscritorio && { flex: 1, paddingTop: 60 }]}>
          <Text style={styles.logoText}>AGUA MARINA SPA</Text>
          <Text style={styles.heroTitle}>Todo lo que necesitas, en un solo lugar.</Text>
          <Text style={styles.heroTexto}>
            Consulta servicios y productos, agenda tu cita en minutos y conserva tu historial en un solo lugar.
          </Text>
        </View>

        <Card style={[styles.card, esEscritorio ? { flex: 1, maxWidth: 480 } : { alignSelf: 'stretch' }]}>
          <Text style={styles.subtitle}>BIENVENIDO DE NUEVO</Text>
          <Text accessibilityRole="header" style={styles.title}>
            Inicia sesión
          </Text>
          <Text style={styles.description}>Explora productos únicos y servicios de confianza.</Text>

          <View style={styles.roleContainer}>
            <OpcionRol titulo="Cliente" sub="Comprar y reservar" activo={rol === 'cliente'} onPress={() => setRol('cliente')} />
            <OpcionRol titulo="Administrador" sub="Gestionar negocio" activo={rol === 'admin'} onPress={() => setRol('admin')} />
          </View>

          {errorGeneral ? <Notice tipo="error">{errorGeneral}</Notice> : null}

          <Field
            etiqueta="Correo electrónico"
            placeholder="hola@ejemplo.com"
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
            <Text style={styles.checkboxText}>☑ Recordarme</Text>
            {/* Recuperación de contraseña: fuera del MVP (no hay RF). Se deja el enlace como en la app. */}
            <Text style={styles.linkText}>¿Olvidaste tu contraseña?</Text>
          </View>

          <Button
            bloque
            cargando={cargando}
            titulo={`Ingresar como ${rol === 'admin' ? 'administrador' : 'cliente'} →`}
            onPress={enviar}
          />

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>¿Aún no tienes una cuenta? </Text>
            <Link href="/registro" style={styles.signUpText}>
              Crear cuenta
            </Link>
          </View>

          {/* Solo mientras no exista backend: acceso rápido para revisar la demo. */}
          <View style={styles.demo}>
            <Text style={styles.demoTexto}>Modo demostración (sin servidor): usa datos de ejemplo.</Text>
            <Button compacto variante="secundario" titulo="Rellenar cuenta demo" onPress={usarDemo} />
          </View>
        </Card>
      </Columnas>
    </PageShell>
  );
}

function OpcionRol({ titulo, sub, activo, onPress }: { titulo: string; sub: string; activo: boolean; onPress: () => void }) {
  return (
    <View style={{ flex: 1 }}>
      <Text
        accessibilityRole="button"
        accessibilityState={{ selected: activo }}
        onPress={onPress}
        style={[styles.roleOption, activo && styles.roleActive]}>
        <Text style={styles.roleTitle}>{titulo + '\n'}</Text>
        <Text style={styles.roleSub}>{sub}</Text>
      </Text>
    </View>
  );
}

// Valores copiados de constants/Styles/login.styles.ts de la app móvil.
const styles = StyleSheet.create({
  hero: { marginBottom: 20 },
  logoText: { color: '#aaa', fontSize: 14, fontWeight: 'bold', letterSpacing: 1 },
  heroTitle: { color: '#fff', fontSize: 40, fontWeight: 'bold', marginTop: 5, fontFamily: fonts.titulo },
  heroTexto: { color: '#bbb', fontSize: 16, marginTop: 12, maxWidth: 460, lineHeight: 24 },
  card: { padding: 24 },
  subtitle: { color: colors.primario, fontSize: 12, fontWeight: 'bold', letterSpacing: 1 },
  title: { fontSize: 28, fontWeight: 'bold', color: colors.texto, marginTop: 4 },
  description: { color: colors.textoSecundario, fontSize: 14, marginBottom: 20 },
  roleContainer: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  roleOption: { borderWidth: 1, borderColor: colors.borde, borderRadius: 12, padding: 12, cursor: 'pointer' } as never,
  roleActive: { borderColor: colors.primario, backgroundColor: colors.primarioSuave },
  roleTitle: { fontWeight: 'bold', fontSize: 14, color: colors.texto },
  roleSub: { fontSize: 11, color: colors.textoSecundario },
  rowOptions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10 },
  checkboxText: { fontSize: 12, color: colors.textoSecundario },
  linkText: { fontSize: 12, color: colors.primario, fontWeight: '500' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  footerText: { color: colors.textoSecundario, fontSize: 13 },
  signUpText: { color: colors.primario, fontWeight: 'bold', fontSize: 13 },
  demo: { marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.borde, gap: 8, alignItems: 'flex-start' },
  demoTexto: { fontSize: 12, color: colors.textoTenue },
});
