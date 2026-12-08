import type { Pregunta, Servicio, Sitio } from './tipos.ts';

export const servicios: Servicio[] = [
  {
    nombre: 'Desayuno',
    texto: 'Hasta las once. Pan del obrador de la esquina y fruta de temporada.',
    foto: { archivo: 'fotos/servicio-desayuno.jpg', etiqueta: 'desayuno', alt: 'Mesa de desayuno con pan, café y fruta' },
  },
  {
    nombre: 'Terraza',
    texto: 'En la azotea, abierta a todos los huéspedes. Al atardecer se llena.',
    foto: { archivo: 'fotos/servicio-terraza.jpg', etiqueta: 'terraza', alt: 'Terraza en la azotea con vistas a las cúpulas' },
  },
  {
    nombre: 'Biblioteca',
    texto: 'Libros sobre Madrid y un sillón junto a la ventana. Puede llevárselos a la habitación.',
    foto: { archivo: 'fotos/servicio-biblioteca.jpg', etiqueta: 'biblioteca', alt: 'Estantería de libros y sillón de lectura' },
  },
  {
    nombre: 'Recepción',
    texto: 'Atendida de ocho a medianoche. Le reservamos mesa, entradas o un taxi.',
    foto: { archivo: 'fotos/servicio-recepcion.jpg', etiqueta: 'recepción', alt: 'Mostrador de recepción de madera con llaves antiguas' },
  },
];

/** Minutos a pie inventados, desde un punto de ejemplo del barrio de los Austrias. */
export const sitios: Sitio[] = [
  { nombre: 'Teatro Real', minutosAPie: 5 },
  { nombre: 'Palacio Real', minutosAPie: 6 },
  { nombre: 'Plaza Mayor', minutosAPie: 8 },
  { nombre: 'Mercado de San Miguel', minutosAPie: 9 },
  { nombre: 'Puerta del Sol', minutosAPie: 11 },
  { nombre: 'Templo de Debod', minutosAPie: 14 },
];

export const preguntas: Pregunta[] = [
  {
    pregunta: '¿A qué hora son la entrada y la salida?',
    respuesta: 'La entrada es desde las 15:00. La salida, hasta las 12:00. Si llega antes, le guardamos el equipaje.',
  },
  {
    pregunta: '¿Cómo se confirma una reserva?',
    respuesta: 'Usted elige las fechas y nos envía la solicitud por WhatsApp o por email. Le respondemos con la disponibilidad. En esta web no se paga nada.',
  },
  {
    pregunta: '¿Puedo cancelar?',
    respuesta: 'Sí, sin coste hasta 48 horas antes de la llegada.',
  },
  {
    pregunta: '¿Está incluido el desayuno?',
    respuesta: 'Sí, en todas las habitaciones. Se sirve de 8:00 a 11:00.',
  },
  {
    pregunta: '¿Admiten mascotas?',
    respuesta: 'Perros pequeños, en las habitaciones Balcón. Avísenos al hacer la solicitud.',
  },
  {
    pregunta: '¿Hay aparcamiento?',
    respuesta: 'El hotel no tiene. Hay un aparcamiento público a cuatro minutos a pie.',
  },
];
