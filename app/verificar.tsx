import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PageShell } from '@/components/PageShell';
import { Cargando, Notice } from '@/components/ui/Feedback';
import { Card } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { ApiError, confirmarCorreo } from '@/lib/api';

/** Destino del enlace del correo de verificación: /verificar?token=… Confirma el correo y avisa el resultado. */
export default function Verificar() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>(token ? 'cargando' : 'error');
  const [mensaje, setMensaje] = useState(token ? '' : 'El enlace no es válido. Pide uno nuevo desde tu cuenta.');
  const hecho = useRef(false); // el token es de un solo uso: en desarrollo React puede montar dos veces

  useEffect(() => {
    if (!token || hecho.current) return;
    hecho.current = true;
    confirmarCorreo(token)
      .then(() => setEstado('listo'))
      .catch((e) => { setMensaje(e instanceof ApiError ? e.message : 'No se pudo verificar tu correo.'); setEstado('error'); });
  }, [token]);

  return (
    <PageShell>
      <View style={styles.centro}>
        <Card style={styles.card}>
          <Text accessibilityRole="header" style={styles.titulo}>Verificación de correo</Text>
          {estado === 'cargando' ? <Cargando filas={1} /> : null}
          {estado === 'listo' ? <Notice tipo="exito">¡Listo! Tu correo quedó verificado.</Notice> : null}
          {estado === 'error' ? <Notice tipo="error">{mensaje}</Notice> : null}
          <Link href="/" style={styles.enlace}>Ir al inicio</Link>
        </Card>
      </View>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  centro: { alignItems: 'center', paddingVertical: 24 },
  card: { padding: 28, width: '100%', maxWidth: 480, gap: 14 },
  titulo: { fontSize: 24, fontWeight: 'bold', color: colors.texto },
  enlace: { color: colors.primario, fontWeight: 'bold', fontSize: 14 },
});
