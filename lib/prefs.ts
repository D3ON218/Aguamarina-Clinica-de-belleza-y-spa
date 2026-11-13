import { useSyncExternalStore } from 'react';

/**
 * Preferencias de la persona: tema (claro/oscuro/sistema) e idioma (es/en).
 * Mismo patrón que lib/store.ts (external store). Se guardan en localStorage y se
 * reflejan en <html data-theme / lang>; public/theme-init.js hace lo mismo antes de
 * pintar para que no haya destello.
 */
export type Tema = 'sistema' | 'claro' | 'oscuro';
export type Idioma = 'es' | 'en';
interface Prefs { tema: Tema; idioma: Idioma }

const CLAVE = 'aguamarina.prefs';
let prefs: Prefs = { tema: 'sistema', idioma: 'es' };
const oyentes = new Set<() => void>();

function aplicar() {
  if (typeof document === 'undefined') return;
  const r = document.documentElement;
  if (prefs.tema === 'sistema') r.removeAttribute('data-theme');
  else r.setAttribute('data-theme', prefs.tema === 'oscuro' ? 'dark' : 'light');
  r.lang = prefs.idioma === 'en' ? 'en' : 'es-MX';
}

export function hidratarPrefs() {
  try {
    const crudo = JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Partial<Prefs>;
    prefs = {
      tema: crudo.tema === 'claro' || crudo.tema === 'oscuro' ? crudo.tema : 'sistema',
      idioma: crudo.idioma === 'en' ? 'en' : 'es',
    };
  } catch {
    /* valores por defecto */
  }
  aplicar();
  oyentes.forEach((o) => o());
}

function guardar(parcial: Partial<Prefs>) {
  prefs = { ...prefs, ...parcial };
  try { localStorage.setItem(CLAVE, JSON.stringify(prefs)); } catch { /* modo privado */ }
  aplicar();
  oyentes.forEach((o) => o());
}

export const setTema = (tema: Tema) => guardar({ tema });
export const setIdioma = (idioma: Idioma) => guardar({ idioma });

const subscribe = (o: () => void) => { oyentes.add(o); return () => { oyentes.delete(o); }; };
export const usePrefs = () => useSyncExternalStore(subscribe, () => prefs, () => prefs);
