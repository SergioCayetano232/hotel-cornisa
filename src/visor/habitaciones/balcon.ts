/*
 * Medidas de la habitación Balcón para el visor 3D, en metros.
 * Se pueden corregir a mano: comprobarDistribucion() avisa si algo se solapa.
 * Ejes y reglas comunes en tipos.ts.
 *
 *   x: de 0 a 4,0 m, de la pared oeste a la pared este.
 *   z: de 0 a 5,5 m, de la fachada (z = 0) a la pared de entrada (z = 5,5).
 */
import { HOLGURA, conTabiques, type HabitacionVisor, type Rect } from './tipos.ts';

const planta = { ancho: 4.0, fondo: 5.5, alto: 3.0 };

/** Baño de 1,6 × 2,2 m (interior) en la esquina oeste de la pared de entrada. */
const bano: Rect = { x: 0, z: planta.fondo - 2.2, ancho: 1.6, fondo: 2.2 };
const banoConTabiques = conTabiques(bano);

export const balcon: HabitacionVisor = {
  id: 'balcon',
  nombre: 'Balcón',
  planta,
  bano,
  banoConTabiques,

  // Losa exterior de 0,6 m de fondo delante de la puerta, con barandilla de forja
  exterior: {
    tipo: 'balcon',
    desde: 1.0,
    hasta: 3.0,
    fondo: 0.6,
    grosorLosa: 0.15,
    altoBarandilla: 1.0,
    separacionBarrotes: 0.1,
  },

  puertas: [
    {
      id: 'balcon',
      nombre: 'Puerta doble del balcón',
      pared: 'fachada',
      desde: 1.3,
      hasta: 2.7,
      alto: 2.4,
      hojas: 2,
      // Cada hoja mide 0,7 m y abre hacia dentro
      paso: { x: 1.3, z: 0, ancho: 1.4, fondo: 0.7 },
    },
    {
      id: 'entrada',
      nombre: 'Puerta de entrada',
      pared: 'entrada',
      desde: 2.95,
      hasta: 3.85,
      alto: 2.1,
      hojas: 1,
      // Bisagra junto a la pared este; abre hacia dentro de la habitación
      bisagra: 'hasta',
      paso: { x: 2.95, z: planta.fondo - 0.9, ancho: 0.9, fondo: 0.9 },
    },
    {
      id: 'bano',
      nombre: 'Puerta del baño',
      pared: 'tabique-bano',
      desde: 3.75,
      hasta: 4.45,
      alto: 2.0,
      hojas: 1,
      // Delante, en la habitación, se deja libre el paso para entrar
      paso: { x: banoConTabiques.x + banoConTabiques.ancho, z: 3.75, ancho: 0.7, fondo: 0.7 },
      // Abre hacia dentro del baño, con la bisagra en el extremo norte del hueco
      barrido: { x: bano.x + bano.ancho - 0.7, z: 3.75, ancho: 0.7, fondo: 0.7 },
      bisagra: 'desde',
      abierta: 55,
    },
  ],

  muebles: [
    {
      id: 'cama',
      nombre: 'Cama de 1,60 × 2,00 m',
      tipo: 'cama',
      // Cabecero contra la pared este (larga), a mitad de la habitación
      huella: { x: planta.ancho - HOLGURA - 2.0, z: 1.75, ancho: 2.0, fondo: 1.6 },
      alto: 1.1,
      respaldo: 'x+',
    },
    {
      id: 'banco',
      nombre: 'Banco a los pies de la cama',
      tipo: 'banco',
      huella: { x: 1.35, z: 2.0, ancho: 0.4, fondo: 1.1 },
      alto: 0.45,
    },
    {
      // Las butacas y la mesita, delante de la puerta del balcón, desplazadas al este
      // para dejar paso junto a la silla del escritorio
      id: 'butaca-oeste',
      nombre: 'Butaca',
      tipo: 'butaca',
      huella: { x: 1.84, z: 0.8, ancho: 0.7, fondo: 0.75 },
      alto: 0.8,
      respaldo: 'x-',
    },
    {
      id: 'mesita',
      nombre: 'Mesita',
      tipo: 'mesita',
      huella: { x: 2.64, z: 0.955, ancho: 0.44, fondo: 0.44 },
      alto: 0.5,
    },
    {
      id: 'butaca-este',
      nombre: 'Butaca',
      tipo: 'butaca',
      huella: { x: 3.18, z: 0.8, ancho: 0.7, fondo: 0.75 },
      alto: 0.8,
      respaldo: 'x+',
    },
    {
      id: 'escritorio',
      nombre: 'Escritorio',
      tipo: 'escritorio',
      // Contra la pared oeste (la otra larga), cerca de la fachada: lejos del baño, que lo taparía
      huella: { x: HOLGURA, z: 0.4, ancho: 0.6, fondo: 1.2 },
      alto: 0.76,
      respaldo: 'x-',
    },
    {
      id: 'silla',
      nombre: 'Silla del escritorio',
      tipo: 'silla',
      huella: { x: 0.82, z: 0.8, ancho: 0.4, fondo: 0.4 },
      alto: 0.85,
      respaldo: 'x+',
    },
  ],

  sanitarios: [
    {
      id: 'lavabo',
      nombre: 'Lavabo',
      tipo: 'lavabo',
      huella: { x: 0.15, z: bano.z, ancho: 0.6, fondo: 0.45 },
      alto: 0.85,
      respaldo: 'z-',
    },
    {
      id: 'inodoro',
      nombre: 'Inodoro',
      tipo: 'inodoro',
      huella: { x: bano.x, z: 3.95, ancho: 0.7, fondo: 0.37 },
      alto: 0.8,
      respaldo: 'x-',
    },
    {
      id: 'ducha',
      nombre: 'Plato de ducha de 1,20 × 0,80 m',
      tipo: 'ducha',
      huella: { x: bano.x, z: planta.fondo - 0.8, ancho: 1.2, fondo: 0.8 },
      alto: 1.9,
      respaldo: 'z+',
    },
  ],

  puntosDeVista: [
    {
      id: 'entrada',
      nombre: 'Entrada',
      estado: 'Vista desde la entrada',
      // Recién pasada la puerta, mirando hacia el balcón
      posicion: { x: 3.4, z: 4.9 },
      mira: { x: 1.8, y: 1.2, z: 0.4 },
    },
    {
      id: 'cama',
      nombre: 'Cama',
      estado: 'Vista desde la cama',
      // De pie junto a la cama, mirando al escritorio y a la fachada
      posicion: { x: 3.3, z: 3.75 },
      mira: { x: 0.6, y: 1.0, z: 0.6 },
    },
    {
      id: 'butacas',
      nombre: 'Butacas',
      estado: 'Vista junto a las butacas',
      // En el paso entre la silla del escritorio y las butacas
      posicion: { x: 1.53, z: 1.45 },
      mira: { x: 3.1, y: 0.5, z: 1.1 },
    },
    {
      id: 'balcon',
      nombre: 'Balcón',
      estado: 'Vista desde el balcón',
      // Junto a la puerta del balcón, de espaldas a la calle, mirando hacia la entrada
      posicion: { x: 2.0, z: 0.4 },
      mira: { x: 2.3, y: 0.9, z: 5.5 },
    },
    {
      id: 'bano',
      nombre: 'Baño',
      estado: 'Vista desde el baño',
      // Dentro, al oeste de la punta de la hoja entreabierta, mirando al inodoro con el
      // lavabo a la derecha: así la hoja queda fuera del encuadre, a un lado de la cámara
      posicion: { x: 1.05, z: 4.4 },
      mira: { x: 0.1, y: 0.7, z: 3.95 },
    },
  ],

  descripcion:
    'Planta de 4,0 por 5,5 metros. En la pared de la fachada, la puerta doble del balcón, ' +
    'con dos butacas y una mesita delante. En el centro, la cama de 1,60 por 2,00 metros con el ' +
    'cabecero contra una pared larga y un banco a los pies. Contra la otra pared larga, un ' +
    'escritorio con su silla. En la pared de enfrente, la puerta de entrada en una esquina y el ' +
    'baño, de 1,6 por 2,2 metros, en la otra, con lavabo, inodoro y plato de ducha.',

  vistaPlano: { x: -0.95, z: -1.0, ancho: 5.4, alto: 7.3 },
};
