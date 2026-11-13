import type { ImagenKey } from './types';

/**
 * Contenido de la home que NO viene de la base de datos: diapositivas del carrusel,
 * enlaces sociales y testimonios.
 *
 * ⚠️ TESTIMONIOS: son TEXTOS DE EJEMPLO para ver el diseño. No son reseñas reales.
 * Reemplázalos por opiniones auténticas (con permiso de la clienta) antes de publicar;
 * mientras `__DEV__` sea true la página muestra un aviso (ver components/Testimonios.tsx).
 */
export interface Diapositiva {
  id: string;
  titulo: string;
  detalle: string;
  precio?: number;
  antes?: number;
  desde?: boolean;
  imagen: ImagenKey;
  /** idServicio para preseleccionar en /agendar. */
  servicio?: string;
}

export const DIAPOSITIVAS: Diapositiva[] = [
  { id: 'limpieza', titulo: 'Limpieza facial profunda', detalle: 'Vapor, extracción e hidratación para una piel que respira.', precio: 650, imagen: 'limpieza', servicio: 'srv-limpieza' },
  { id: 'lifting', titulo: 'Facial lifting con mascarilla de oro', detalle: 'Luminosidad y firmeza visible, sin procedimientos invasivos.', precio: 1100, imagen: 'lifting', servicio: 'srv-lifting' },
  { id: 'papa', titulo: 'Promoción Papá', detalle: 'Limpieza, masaje antiestrés y exfoliación. 2 h 30 min.', precio: 840, antes: 1050, imagen: 'papa', servicio: 'srv-papa' },
  { id: 'promos', titulo: 'Promociones especiales', detalle: 'Morpheus, Hifu, escleroterapia, botox y más.', precio: 790, desde: true, imagen: 'promociones' },
  { id: 'organika', titulo: 'Organika Ritual Contour', detalle: 'Gel reafirmante corporal, aroma menta. 220 g.', precio: 480, imagen: 'organika' },
];

export const SOCIAL = {
  instagram: 'https://www.instagram.com/aguamarina.zam',
  // Se asume lada de México (+52); confirmar que el número recibe WhatsApp.
  whatsapp: 'https://wa.me/523511003704',
  telefono: 'tel:+523511003704',
  telefonoTexto: '351 100 3704',
};

export const TESTIMONIOS = [
  { id: 't1', nombre: 'Mariana R.', servicio: 'Limpieza facial profunda', texto: 'Salí con la piel descansada y suave. Agendé desde el celular en un minuto y no tuve que llamar.' },
  { id: 't2', nombre: 'Luis A.', servicio: 'Promoción Papá', texto: 'Se lo regalé a mi papá y quedó encantado. Muy buen trato y todo puntual.' },
  { id: 't3', nombre: 'Daniela V.', servicio: 'Facial lifting', texto: 'Me explicaron cada paso y el resultado se nota. Ya reservé mi siguiente cita.' },
];
