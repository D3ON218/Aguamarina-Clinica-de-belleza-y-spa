import { useLocalSearchParams } from 'expo-router';

import { PaginaError, codigoValido } from '@/components/PaginaError';

/**
 * Página genérica de error: /error?codigo=503 (también 401, 403, 429, 500 y 0 = sin conexión).
 * Sirve para enlazar desde cualquier flujo, por ejemplo desde un fallo de red crítico.
 */
export default function Error() {
  const { codigo } = useLocalSearchParams<{ codigo?: string }>();
  return <PaginaError codigo={codigoValido(Number(codigo ?? 500))} />;
}
