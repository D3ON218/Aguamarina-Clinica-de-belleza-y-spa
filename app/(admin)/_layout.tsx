import { Slot } from 'expo-router';

import { RutaProtegida } from '@/components/RutaProtegida';

/** Zona de la administradora: /agenda, /gestion-catalogo, /venta, /inventario, /reportes. Solo rol "admin" (RBAC, RNB-05). */
export default function AdminLayout() {
  return (
    <RutaProtegida rol="admin">
      <Slot />
    </RutaProtegida>
  );
}
