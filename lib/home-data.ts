import type { ImagenKey } from './types';

/**
 * Contenido de la home que NO viene de la base de datos: diapositivas del carrusel,
 * enlaces sociales y testimonios.
 * */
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
  facebook: 'https://www.facebook.com/aguamarinaclinicadebellezaspa/',
  // Se asume lada de México (+52); confirmar que el número recibe WhatsApp.
  whatsapp: 'https://wa.me/523511003704',
  telefono: 'tel:+523511003704',
  telefonoTexto: '351 100 3704',
};
