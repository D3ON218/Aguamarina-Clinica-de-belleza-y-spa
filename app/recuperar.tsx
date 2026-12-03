import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PageShell } from '@/components/PageShell';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Feedback';
import { Field } from '@/components/ui/Field';
import { Card } from '@/components/ui/Layout';
import { colors } from '@/constants/theme';
import { ApiError, solicitarRecuperacion } from '@/lib/api';
import { validarCorreo } from '@/lib/validation';

/** "¿Olvidaste tu contraseña?": pide el correo y manda un enlace (la respuesta es la misma exista o no la cuenta). */
export default function Recuperar() {
  const [correo, setCorreo] = useState('');
  const [error, setError] = useState<string>();
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);

  const enviar = async () => {
    const e = validarCorreo(correo);
    setError(e);
    if (e) return;
    setCargando(true);
    try {
      await solicitarRecuperacion(correo.trim());
      setEnviado(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo enviar el correo. Inténtalo de nuevo.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <PageShell>
      <Card style={styles.card}>
        <Text accessibilityRole="header" style={styles.titulo}>Recupera tu contraseña</Text>
        {enviado ? (
          <>
            <Notice tipo="exito">Si hay una cuenta con ese correo, te enviamos un enlace para elegir una contraseña nueva. Revisa también la carpeta de spam. El enlace dura 1 hora.</Notice>
            <Link href="/login" style={styles.enlace}>Volver a iniciar sesión</Link>
          </>
        ) : (
          <>
            <Text style={styles.texto}>Escribe el correo de tu cuenta y te mandaremos un enlace para elegir una contraseña nueva.</Text>
            <Field etiqueta="Correo electrónico" placeholder="johanna@gmail.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={correo} onChangeText={setCorreo} error={error} onSubmitEditing={enviar} />
            <Button bloque cargando={cargando} titulo="Enviar enlace" onPress={enviar} />
            <Link href="/login" style={styles.enlace}>Volver a iniciar sesión</Link>
          </>
        )}
      </Card>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  card: { padding: 28, width: '100%', maxWidth: 480, alignSelf: 'center', gap: 14, marginTop: 24 },
  titulo: { fontSize: 24, fontWeight: 'bold', color: colors.texto },
  texto: { fontSize: 14, color: colors.textoSecundario, lineHeight: 21 },
  enlace: { color: colors.primario, fontWeight: 'bold', fontSize: 14, textAlign: 'center' },
});
