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

/**
 * El hotel es inventado: su marcador está sobre la calle del Sacramento
 * (un punto de la línea de la calle en OpenStreetMap), no sobre un edificio.
 */
export const hotel: Sitio = {
  nombre: 'Hotel Cornisa',
  coordenadas: [40.414594, -3.711189],
};

/**
 * Sitios de interés con sus coordenadas reales (OpenStreetMap).
 * Los minutos a pie se calculan desde el hotel (src/ubicacion/distancia.ts).
 */
export const sitios: Sitio[] = [
  { nombre: 'Teatro Real', coordenadas: [40.41822, -3.710579] },
  { nombre: 'Palacio Real', coordenadas: [40.41674, -3.713622] },
  { nombre: 'Catedral de la Almudena', coordenadas: [40.415711, -3.714589] },
  { nombre: 'Plaza de la Villa', coordenadas: [40.415222, -3.7104] },
  { nombre: 'Mercado de San Miguel', coordenadas: [40.415374, -3.709015] },
  { nombre: 'Plaza Mayor', coordenadas: [40.415395, -3.706997] },
  { nombre: 'Puerta del Sol', coordenadas: [40.416863, -3.703876] },
  { nombre: 'Mercado de la Cebada', coordenadas: [40.411094, -3.709825] },
];

export const preguntas: Pregunta[] = [
  {
    pregunta: '¿A qué hora son la entrada y la salida?',
    respuesta: 'La entrada es desde las 15:00. La salida, hasta las 12:00. Si llega antes, le guardamos el equipaje.',
  },
  {
    pregunta: '¿Cómo se confirma una reserva?',
    respuesta: 'Usted elige las fechas y nos envía la solicitud por email. Le respondemos con la disponibilidad. En esta web no se paga nada.',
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
