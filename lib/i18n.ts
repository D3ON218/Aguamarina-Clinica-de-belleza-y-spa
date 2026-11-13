import { usePrefs, type Idioma } from './prefs';

/**
 * Textos traducibles (español / inglés) de la HOME, cabecera, pie y formulario de
 * contacto: es lo que ve un visitante nuevo. Las pantallas internas (cuenta,
 * agenda, administración) están en español porque las usan la clientela local y la
 * administradora; para traducirlas basta agregar sus claves aquí y usar `t('clave')`.
 * Español es el idioma base: si falta una clave en inglés se muestra la española.
 */
const es = {
  'nav.inicio': 'Inicio', 'nav.catalogo': 'Catálogo', 'nav.agendar': 'Agendar cita', 'nav.citas': 'Mis citas',
  'nav.agenda': 'Agenda', 'nav.venta': 'Venta', 'nav.inventario': 'Inventario', 'nav.reportes': 'Reportes',
  'nav.entrar': 'Iniciar sesión', 'nav.crear': 'Crear cuenta', 'nav.salir': 'Salir', 'nav.menu': 'Menú',
  'tema.claro': 'Tema claro', 'tema.oscuro': 'Tema oscuro', 'tema.sistema': 'Tema del sistema',
  'hero.h1': 'Cuidado que se nota. Citas sin llamadas.',
  'hero.sub': 'Tratamientos faciales, corporales y estéticos en Zamora de Hidalgo. Elige tu servicio, mira los horarios libres y confirma en minutos.',
  'hero.cta': 'Agendar mi cita', 'hero.cta2': 'Ver catálogo', 'hero.cuenta': 'Ir a mi cuenta',
  'hero.nota': 'Sin pagos en línea: pagas en la clínica.',
  'car.pausar': 'Pausar carrusel', 'car.reanudar': 'Reanudar carrusel', 'car.ant': 'Anterior', 'car.sig': 'Siguiente',
  'car.reservar': 'Reservar', 'car.desde': 'desde', 'car.antes': 'antes',
  'srv.titulo': 'Tratamientos que más se piden', 'srv.sub': 'Precios vigentes y duración de cada sesión.', 'srv.todos': 'Ver todo el catálogo',
  'promo.titulo': 'Promoción Papá', 'promo.texto': 'Limpieza facial profunda, masaje antiestrés y exfoliación con estimulación capilar de alta frecuencia. Dos horas y media para él.', 'promo.cta': 'Reservar la promoción', 'promo.regalo': 'Contamos con certificado de regalo.',
  'pasos.titulo': 'Reservar toma cuatro pasos', 'pasos.1': 'Elige tu servicio', 'pasos.1d': 'Uno o varios; ves duración y precio al momento.',
  'pasos.2': 'Escoge el día', 'pasos.2d': 'Calendario de los próximos días.', 'pasos.3': 'Selecciona la hora', 'pasos.3d': 'Solo aparecen horarios realmente libres.', 'pasos.4': 'Confirma', 'pasos.4d': 'Tu cita queda registrada y la ves en Mis citas.',
  'test.titulo': 'Lo que dicen quienes nos visitan', 'test.ejemplo': 'Testimonios de ejemplo: reemplázalos por reseñas reales antes de publicar.',
  'cta.titulo': 'Tu próxima cita está a un clic.', 'cta.sub': 'Crea tu cuenta, llena tu cuestionario de salud una sola vez y reserva cuando quieras.', 'cta.btn': 'Crear cuenta y agendar',
  'ctc.titulo': 'Escríbenos', 'ctc.sub': 'Resolvemos dudas sobre tratamientos, precios y horarios. Respondemos en horario de atención.',
  'ctc.nombre': 'Nombre', 'ctc.correo': 'Correo electrónico', 'ctc.mensaje': 'Mensaje', 'ctc.enviar': 'Enviar mensaje', 'ctc.ok': 'Mensaje enviado. Te responderemos pronto.',
  'ctc.e.nombre': 'Escribe tu nombre.', 'ctc.e.correo': 'Escribe un correo válido (ej. hola@ejemplo.com).', 'ctc.e.mensaje': 'Cuéntanos tu duda (mínimo 10 caracteres).', 'ctc.e.limite': 'Enviaste varios mensajes seguidos. Intenta de nuevo en un minuto.',
  'pie.zona': 'Zamora de Hidalgo, Michoacán', 'pie.tel': 'Llamar', 'pie.derechos': 'Todos los derechos reservados.', 'pie.hecho': 'Sitio desarrollado por BridgeCode Solutions',
  'arriba': 'Volver arriba',
} as const;

type Clave = keyof typeof es;
const en: Partial<Record<Clave, string>> = {
  'nav.inicio': 'Home', 'nav.catalogo': 'Catalog', 'nav.agendar': 'Book', 'nav.citas': 'My bookings',
  'nav.agenda': 'Schedule', 'nav.venta': 'Sales', 'nav.inventario': 'Inventory', 'nav.reportes': 'Reports',
  'nav.entrar': 'Sign in', 'nav.crear': 'Create account', 'nav.salir': 'Sign out', 'nav.menu': 'Menu',
  'tema.claro': 'Light theme', 'tema.oscuro': 'Dark theme', 'tema.sistema': 'System theme',
  'hero.h1': 'Care you can see. Booking without phone calls.',
  'hero.sub': 'Facial, body and aesthetic treatments in Zamora de Hidalgo. Pick a service, see the free time slots and confirm in minutes.',
  'hero.cta': 'Book my appointment', 'hero.cta2': 'See catalog', 'hero.cuenta': 'Go to my account',
  'hero.nota': 'No online payments: you pay at the clinic.',
  'car.pausar': 'Pause carousel', 'car.reanudar': 'Resume carousel', 'car.ant': 'Previous', 'car.sig': 'Next',
  'car.reservar': 'Book', 'car.desde': 'from', 'car.antes': 'was',
  'srv.titulo': 'Our most requested treatments', 'srv.sub': 'Current prices and session length.', 'srv.todos': 'See the full catalog',
  'promo.titulo': "Father's Day special", 'promo.texto': 'Deep facial cleansing, anti-stress massage and exfoliation with high-frequency scalp stimulation. Two and a half hours just for him.', 'promo.cta': 'Book this special', 'promo.regalo': 'Gift certificates available.',
  'pasos.titulo': 'Booking takes four steps', 'pasos.1': 'Choose your service', 'pasos.1d': 'One or several; see length and price instantly.',
  'pasos.2': 'Pick a day', 'pasos.2d': 'Calendar of the coming days.', 'pasos.3': 'Select a time', 'pasos.3d': 'Only truly free slots are shown.', 'pasos.4': 'Confirm', 'pasos.4d': 'Your booking is saved and listed under My bookings.',
  'test.titulo': 'What our guests say', 'test.ejemplo': 'Sample testimonials: replace with real reviews before publishing.',
  'cta.titulo': 'Your next appointment is one click away.', 'cta.sub': 'Create an account, fill in your health questionnaire once and book whenever you like.', 'cta.btn': 'Create account and book',
  'ctc.titulo': 'Write to us', 'ctc.sub': 'We answer questions about treatments, prices and hours during opening hours.',
  'ctc.nombre': 'Name', 'ctc.correo': 'Email', 'ctc.mensaje': 'Message', 'ctc.enviar': 'Send message', 'ctc.ok': 'Message sent. We will get back to you soon.',
  'ctc.e.nombre': 'Enter your name.', 'ctc.e.correo': 'Enter a valid email (e.g. hello@example.com).', 'ctc.e.mensaje': 'Tell us your question (at least 10 characters).', 'ctc.e.limite': 'You sent several messages in a row. Try again in a minute.',
  'pie.zona': 'Zamora de Hidalgo, Michoacán, Mexico', 'pie.tel': 'Call', 'pie.derechos': 'All rights reserved.', 'pie.hecho': 'Site built by BridgeCode Solutions',
  'arriba': 'Back to top',
};

const dic: Record<Idioma, Partial<Record<Clave, string>>> = { es, en };
export type ClaveI18n = Clave;

/** Hook: `const t = useT(); t('hero.h1')`. Re-renderiza al cambiar de idioma. */
export function useT() {
  const { idioma } = usePrefs();
  return (k: Clave) => dic[idioma][k] ?? es[k];
}
