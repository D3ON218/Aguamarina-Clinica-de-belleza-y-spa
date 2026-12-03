import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Feedback';
import { useSession } from '@/hooks/useSession';
import { useT } from '@/lib/i18n';
import { ApiError, enviarContacto } from '@/lib/api';
import { hayErrores, validarCorreo, type Errores } from '@/lib/validation';

/**
 * Formulario de contacto con validación en pantalla (errores junto a cada campo),
 * campo trampa anti-bots y mensajes de éxito/error accesibles (role=alert).
 * La validación definitiva y el límite de envíos los aplica lib/api.ts (y el servidor real).
 */
export function FormularioContacto() {
  const t = useT();
  const { usuario } = useSession();
  const [escrito, setD] = useState({ nombre: '', correo: '', mensaje: '' });
  // Con sesión iniciada, nombre y correo son los de la cuenta y no se pueden cambiar.
  const d = usuario ? { ...escrito, nombre: `${usuario.nombre} ${usuario.apellido}`.trim(), correo: usuario.correo } : escrito;
  const [trampa, setTrampa] = useState('');
  const [err, setErr] = useState<Errores<'nombre' | 'correo' | 'mensaje'>>({});
  const [estado, setEstado] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async () => {
    setEstado(null);
    const e = {
      nombre: d.nombre.trim() ? undefined : t('ctc.e.nombre'),
      correo: validarCorreo(d.correo) ? t('ctc.e.correo') : undefined,
      mensaje: d.mensaje.trim().length >= 10 ? undefined : t('ctc.e.mensaje'),
    };
    setErr(e);
    if (hayErrores(e)) return;
    setEnviando(true);
    try {
      await enviarContacto({ ...d, trampa });
      setEstado({ tipo: 'exito', texto: t('ctc.ok') });
      setD({ nombre: '', correo: '', mensaje: '' }); // con sesión, nombre y correo siguen siendo los de la cuenta
    } catch (x) {
      setEstado({ tipo: 'error', texto: x instanceof ApiError && x.status === 429 ? t('ctc.e.limite') : x instanceof ApiError ? x.message : 'Error' });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <View>
      <Field etiqueta={t('ctc.nombre')} value={d.nombre} onChangeText={(v) => setD({ ...escrito, nombre: v })} editable={!usuario} error={err.nombre} autoComplete="name" maxLength={80} />
      <Field etiqueta={t('ctc.correo')} value={d.correo} onChangeText={(v) => setD({ ...escrito, correo: v })} editable={!usuario} error={err.correo} keyboardType="email-address" autoCapitalize="none" autoComplete="email" maxLength={120} />
      <Field etiqueta={t('ctc.mensaje')} value={d.mensaje} onChangeText={(v) => setD({ ...escrito, mensaje: v })} error={err.mensaje} multiline maxLength={1000} />
      {/* Trampa para bots: fuera de pantalla, sin foco ni lectura por lectores de pantalla. */}
      <TextInput value={trampa} onChangeText={setTrampa} style={styles.trampa} tabIndex={-1} autoComplete="off" accessibilityElementsHidden importantForAccessibility="no" aria-hidden />
      {estado ? <Notice tipo={estado.tipo}>{estado.texto}</Notice> : null}
      <Button bloque titulo={t('ctc.enviar')} cargando={enviando} onPress={enviar} />
    </View>
  );
}

const styles = StyleSheet.create({ trampa: { position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 } });
