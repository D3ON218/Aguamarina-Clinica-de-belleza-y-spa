/* Aplica el tema guardado antes del primer pintado (evita el destello). Ver lib/prefs.ts. */
try {
  var p = JSON.parse(localStorage.getItem('aguamarina.prefs') || '{}');
  if (p.tema === 'claro') document.documentElement.setAttribute('data-theme', 'light');
  else if (p.tema === 'oscuro') document.documentElement.setAttribute('data-theme', 'dark');
  if (p.idioma) document.documentElement.lang = p.idioma === 'en' ? 'en' : 'es-MX';
} catch (e) {}
