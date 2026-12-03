import type { ClaveI18n } from '@/lib/i18n';

export interface Enlace { clave: ClaveI18n; href: string }

/** Opciones del "Panel de administración" (solo rol admin). */
export const PANEL_ADMIN: Enlace[] = [{ clave: 'nav.agenda', href: '/agenda' }, { clave: 'adm.catalogo', href: '/gestion-catalogo' }, { clave: 'nav.venta', href: '/venta' }, { clave: 'adm.apartados', href: '/apartados' }, { clave: 'nav.inventario', href: '/inventario' }, { clave: 'nav.promos', href: '/promociones' }, { clave: 'adm.resenas', href: '/resenas' }, { clave: 'nav.reportes', href: '/reportes' }, { clave: 'nav.ajustes', href: '/ajustes' }];
