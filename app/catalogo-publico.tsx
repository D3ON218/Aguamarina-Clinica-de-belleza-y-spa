import { CatalogoVista } from '@/components/CatalogoVista';
import { PageShell } from '@/components/PageShell';

/** Catálogo visible sin iniciar sesión (útil como página pública del sitio). */
export default function CatalogoPublico() {
  return (
    <PageShell>
      <CatalogoVista autenticado={false} />
    </PageShell>
  );
}
