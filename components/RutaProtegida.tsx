import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';

import { PageShell } from '@/components/PageShell';
import { PaginaError } from '@/components/PaginaError';
import { Cargando } from '@/components/ui/Feedback';
import { useSession } from '@/hooks/useSession';
import type { Rol } from '@/lib/types';

/**
 * Guardia de acceso por rol en el CLIENTE (ALG-02, lado pantalla).
 *  - Sin sesión  → /login.
 *  - Rol distinto → página 403 (sin permiso). Sin `rol`, basta con tener sesión (p. ej. Mi perfil).
 * Es solo comodidad de UX: la autoridad real son las comprobaciones de
 * `exigirSesion` en lib/api.ts (y, a futuro, el middleware del servidor).
 */
export function RutaProtegida({ rol, children }: { rol?: Rol; children: ReactNode }) {
  const { listo, usuario } = useSession();

  if (!listo) {
    return (
      <PageShell>
        <Cargando />
      </PageShell>
    );
  }
  if (!usuario) return <Redirect href="/login" />;
  // Sesión válida pero rol equivocado → 403 (antes se redirigía en silencio y no se explicaba nada).
  if (rol && usuario.rol !== rol) return <PaginaError codigo={403} />;
  return <PageShell>{children}</PageShell>;
}
