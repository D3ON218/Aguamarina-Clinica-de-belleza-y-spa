import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PageShell } from '@/components/PageShell';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Feedback';
import { Field } from '@/components/ui/Field';
import { Card } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { ApiError, restablecerPassword } from '@/lib/api';
import { validarPassword } from '@/lib/validation';

/** Destino del enlace del correo de recuperación: /restablecer?token=… Pide la contraseña nueva dos veces. */
export default function Restablecer() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [errores, setErrores] = useState<{ password?: string; confirmar?: string }>({});
  const [error, setError] = useState<string>();
  const [listo, setListo] = useState(false);
  const [cargando, setCargando] = useState(false);

  const guardar = async () => {
    const e = { password: validarPassword(password), confirmar: password === confirmar ? undefined : 'Las contraseñas no coinciden.' };
    setErrores(e);
    setError(undefined);
    if (e.password || e.confirmar || !token) return;
    setCargando(true);
    try {
      await restablecerPassword(token, password);
      setListo(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cambiar la contraseña. Inténtalo de nuevo.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <PageShell>
      <Card style={styles.card}>
        <Text accessibilityRole="header" style={styles.titulo}>Elige tu contraseña nueva</Text>
        {!token ? (
          <>
            <Notice tipo="error">El enlace no es válido. Pide uno nuevo.</Notice>
            <Link href="/recuperar" style={styles.enlace}>Pedir otro enlace</Link>
          </>
        ) : listo ? (
          <>
            <Notice tipo="exito">¡Listo! Ya cambiaste tu contraseña. Ahora puedes iniciar sesión.</Notice>
            <Link href="/login" style={styles.enlace}>Iniciar sesión</Link>
          </>
        ) : (
          <>
            {error ? <Notice tipo="error">{error}</Notice> : null}
            <Field etiqueta="Contraseña nueva" alternarVisibilidad value={password} onChangeText={setPassword} error={errores.password} autoComplete="new-password" />
            <Field etiqueta="Confirmar contraseña" alternarVisibilidad value={confirmar} onChangeText={setConfirmar} error={errores.confirmar} autoComplete="new-password" onSubmitEditing={guardar} />
            <Button bloque cargando={cargando} titulo="Guardar contraseña" onPress={guardar} />
            {error ? <Link href="/recuperar" style={styles.enlace}>Pedir otro enlace</Link> : null}
          </>
        )}
      </Card>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  card: { padding: 28, width: '100%', maxWidth: 480, alignSelf: 'center', gap: 14, marginTop: 24 },
  titulo: { fontSize: 24, fontWeight: 'bold', color: colors.texto },
  enlace: { color: colors.primario, fontWeight: 'bold', fontSize: 14, textAlign: 'center' },
});
