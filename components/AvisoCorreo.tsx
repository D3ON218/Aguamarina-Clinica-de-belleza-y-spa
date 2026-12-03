import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/theme';
import { useSession } from '@/hooks/useSession';
import { ApiError, reenviarVerificacion } from '@/lib/api';

/**
 * Franja para clientas cuyo correo aún no está verificado: ofrece reenviar el enlace. No bloquea nada (por ahora).
 * Las cuentas de Google llegan ya verificadas, así que no lo ven.
 */
export function AvisoCorreo() {
  const { usuario, rol } = useSession();
  const [estado, setEstado] = useState<'inicio' | 'enviando' | 'enviado'>('inicio');
  const [error, setError] = useState<string>();

  if (rol !== 'cliente' || !usuario || usuario.correoVerificado !== false) return null;

  const reenviar = async () => {
    setEstado('enviando');
    setError(undefined);
    try {
      await reenviarVerificacion();
      setEstado('enviado');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo enviar el correo.');
      setEstado('inicio');
    }
  };

  return (
    <View accessibilityRole="alert" style={styles.franja}>
      <Text style={styles.texto}>
        {estado === 'enviado' ? `Te enviamos un enlace a ${usuario.correo}. Revisa también la carpeta de spam.` : `Verifica tu correo (${usuario.correo}) para recibir tus tickets y avisos.`}
      </Text>
      {error ? <Text style={[styles.texto, { color: colors.peligro }]}>{error}</Text> : null}
      {estado === 'enviado' ? null : <Button compacto variante="secundario" titulo="Enviar enlace" cargando={estado === 'enviando'} onPress={reenviar} />}
    </View>
  );
}

const styles = StyleSheet.create({
  franja: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: colors.avisoFondo, paddingVertical: 8, paddingHorizontal: 16 },
  texto: { color: colors.aviso, fontSize: 13, fontWeight: '500', textAlign: 'center' },
});
