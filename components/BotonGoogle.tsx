import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';

/** ID de cliente de Google (público, no es un secreto). Sin él, el botón no se muestra. */
export const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? '';

interface Gsi {
  accounts: { id: { initialize: (o: object) => void; renderButton: (el: HTMLElement, o: object) => void } };
}
let cargaScript: Promise<Gsi> | undefined;
/** Carga una sola vez el script oficial de Google Identity Services. */
function cargarGsi(): Promise<Gsi> {
  cargaScript ??= new Promise((ok, mal) => {
    const w = window as unknown as { google?: Gsi };
    if (w.google?.accounts?.id) return ok(w.google);
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => (w.google?.accounts?.id ? ok(w.google) : mal(new Error('Google no respondió.')));
    s.onerror = () => { cargaScript = undefined; mal(new Error('No se pudo cargar el script de Google.')); };
    document.head.appendChild(s);
  });
  return cargaScript;
}

export const googleDisponible = !!GOOGLE_CLIENT_ID;

/**
 * Botón oficial "Continuar con Google". Al elegir una cuenta, Google devuelve un token de identidad que se entrega a `alCredencial`;
 * la API es quien lo valida. Solo aparece si hay un ID de cliente configurado.
 */
export function BotonGoogle({ alCredencial, texto = 'continue_with' }: { alCredencial: (credencial: string) => void; texto?: 'continue_with' | 'signin_with' | 'signup_with' }) {
  const caja = useRef<HTMLDivElement>(null);
  const [fallo, setFallo] = useState(false);
  const callback = useRef(alCredencial);
  useEffect(() => { callback.current = alCredencial; });

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let vivo = true;
    cargarGsi().then((g) => {
      if (!vivo || !caja.current) return;
      g.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: (r: { credential?: string }) => { if (r.credential) callback.current(r.credential); }, ux_mode: 'popup', use_fedcm_for_prompt: true });
      const oscuro = document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
      g.accounts.id.renderButton(caja.current, { type: 'standard', theme: oscuro ? 'filled_black' : 'outline', size: 'large', text: texto, shape: 'pill', logo_alignment: 'center', locale: 'es', width: 320 });
    }).catch(() => vivo && setFallo(true));
    return () => { vivo = false; };
  }, [texto]);

  if (!GOOGLE_CLIENT_ID) return null;
  return (
    <View style={styles.fila}>
      <div ref={caja} style={{ minHeight: 44, display: 'flex', justifyContent: 'center', colorScheme: 'light' }} />
      {fallo ? <Text style={styles.nota}>No se pudo cargar el acceso con Google. Revisa tu conexión.</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { alignItems: 'center', gap: 6 },
  nota: { fontSize: 12, color: colors.textoSecundario, textAlign: 'center' },
});
