import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { hidratarPrefs } from '@/lib/prefs';
import { hidratar } from '@/lib/store';

import type { ErrorBoundaryProps } from 'expo-router';

import { PantallaError } from '@/components/PaginaError';

/** Error 500: cualquier fallo inesperado al dibujar una pantalla cae aquí (en lugar de dejar la página en blanco). */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <PantallaError codigo={500} error={error} onReintentar={retry} />;
}

/**
 * Layout raíz. Responsabilidades:
 *  1. Recuperar del navegador la sesión guardada (localStorage) una sola vez, ya en el
 *     navegador (en el servidor de exportación estática no existe localStorage).
 *  2. Declarar un Stack sin cabecera nativa: la cabecera la dibuja SiteHeader.
 *
 * Los grupos (cliente) y (admin) son carpetas "invisibles" en la URL
 * (/agendar, /agenda…) cuyo _layout.tsx aplica la protección por rol.
 */
export default function RootLayout() {
  useEffect(() => {
    hidratar();
    hidratarPrefs();
    // Quita la pantalla de carga de app/+html.tsx con un fundido.
    const splash = document.getElementById('am-splash');
    splash?.classList.add('out');
    const id = setTimeout(() => splash?.remove(), 600);
    return () => clearTimeout(id);
  }, []);

  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, animation: 'none' }} />
    </>
  );
}
