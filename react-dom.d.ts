// Solo usamos createPortal (Dialogo); evita agregar @types/react-dom como dependencia.
declare module 'react-dom' {
  import type { ReactNode, ReactPortal } from 'react';
  export function createPortal(children: ReactNode, container: Element): ReactPortal;
}
