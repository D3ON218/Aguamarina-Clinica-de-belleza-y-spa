import { Slot } from 'expo-router';

import { RutaProtegida } from '@/components/RutaProtegida';

/** Zona del cliente: /catalogo, /agendar, /mis-citas. Solo rol "cliente". */
export default function ClienteLayout() {
  return (
    <RutaProtegida rol="cliente">
      <Slot />
    </RutaProtegida>
  );
}
