/*
 * Medidas de la habitación Mirador para el visor 3D, en metros.
 * Se pueden corregir a mano: comprobarDistribucion() avisa si algo se solapa.
 * Ejes y reglas comunes en tipos.ts.
 *
 *   x: de 0 a 5,0 m, de la pared oeste a la pared este.
 *   z: de 0 a 6,0 m, de la fachada (z = 0) a la pared de entrada (z = 6,0).
 */
import { HOLGURA, conTabiques, type HabitacionVisor, type Rect } from './tipos.ts';

const planta = { ancho: 5.0, fondo: 6.0, alto: 3.0 };

/** Baño de 1,8 × 2,4 m (interior) en la esquina oeste de la pared de entrada. */
const bano: Rect = { x: 0, z: planta.fondo - 2.4, ancho: 1.8, fondo: 2.4 };
const banoConTabiques = conTabiques(bano);

/** Caja del mirador: 2,4 m de ancho, centrada en la fachada. */
const MIRADOR_DESDE = 1.3;
const MIRADOR_HASTA = 3.7;
const MARCO = 0.05;

export const mirador: HabitacionVisor = {
  id: 'mirador',
  nombre: 'Mirador',
  planta,
  bano,
  banoConTabiques,

  // Sobresale 0,8 m de la fachada; marcos blancos de 5 cm y banco a todo el ancho
  exterior: {
    tipo: 'mirador',
    desde: MIRADOR_DESDE,
    hasta: MIRADOR_HASTA,
    fondo: 0.8,
    marco: MARCO,
    antepecho: 0.45,
    alto: 2.5,
    vidriosFrente: 4,
    banco: { fondo: 0.45, alto: 0.45 },
    // Delante del hueco se deja 0,6 m libres para llegar al banco
    paso: { x: MIRADOR_DESDE + MARCO, z: 0, ancho: MIRADOR_HASTA - MIRADOR_DESDE - 2 * MARCO, fondo: 0.6 },
  },

  puertas: [
    {
      id: 'entrada',
      nombre: 'Puerta de entrada',
      pared: 'entrada',
      desde: 3.95,
      hasta: 4.85,
      alto: 2.1,
      hojas: 1,
      // En la esquina este, con la bisagra junto a esa pared; abre hacia dentro de la habitación
      bisagra: 'hasta',
      paso: { x: 3.95, z: planta.fondo - 0.9, ancho: 0.9, fondo: 0.9 },
    },
    {
      id: 'bano',
      nombre: 'Puerta del baño',
      pared: 'tabique-bano',
      desde: 3.8,
      hasta: 4.5,
      alto: 2.0,
      hojas: 1,
      paso: { x: banoConTabiques.x + banoConTabiques.ancho, z: 3.8, ancho: 0.7, fondo: 0.7 },
      // Abre hacia dentro del baño, con la bisagra en el extremo norte del hueco
      barrido: { x: bano.x + bano.ancho - 0.7, z: 3.8, ancho: 0.7, fondo: 0.7 },
      bisagra: 'desde',
      abierta: 55,
    },
  ],

  muebles: [
    {
      id: 'cama',
      nombre: 'Cama de 1,80 × 2,00 m',
      tipo: 'cama',
      // Cabecero contra la pared este (larga), hacia la entrada: delante queda sitio
      // junto a las butacas, y a los pies, el paso hacia el mirador
      huella: { x: planta.ancho - HOLGURA - 2.0, z: 3.0, ancho: 2.0, fondo: 1.8 },
      alto: 1.1,
      respaldo: 'x+',
    },
    {
      // Las butacas, enfrentadas delante del mirador, con la mesita en medio
      id: 'butaca-oeste',
      nombre: 'Butaca',
      tipo: 'butaca',
      huella: { x: 1.44, z: 0.75, ancho: 0.7, fondo: 0.75 },
      alto: 0.8,
      respaldo: 'x-',
    },
    {
      id: 'mesita',
      nombre: 'Mesita',
      tipo: 'mesita',
      huella: { x: 2.28, z: 0.905, ancho: 0.44, fondo: 0.44 },
      alto: 0.5,
    },
    {
      id: 'butaca-este',
      nombre: 'Butaca',
      tipo: 'butaca',
      huella: { x: 2.86, z: 0.75, ancho: 0.7, fondo: 0.75 },
      alto: 0.8,
      respaldo: 'x+',
    },
    {
      id: 'escritorio',
      nombre: 'Escritorio',
      tipo: 'escritorio',
      // Contra la pared oeste (la otra larga), entre la fachada y el baño
      huella: { x: HOLGURA, z: 1.9, ancho: 0.6, fondo: 1.2 },
      alto: 0.76,
      respaldo: 'x-',
    },
    {
      id: 'silla',
      nombre: 'Silla del escritorio',
      tipo: 'silla',
      huella: { x: 0.82, z: 2.3, ancho: 0.4, fondo: 0.4 },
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
      huella: { x: bano.x, z: 4.35, ancho: 0.7, fondo: 0.37 },
      alto: 0.8,
      respaldo: 'x-',
    },
    {
      id: 'ducha',
      nombre: 'Plato de ducha de 1,40 × 0,80 m',
      tipo: 'ducha',
      huella: { x: bano.x, z: planta.fondo - 0.8, ancho: 1.4, fondo: 0.8 },
      alto: 1.9,
      respaldo: 'z+',
    },
  ],

  puntosDeVista: [
    {
      id: 'entrada',
      nombre: 'Entrada',
      estado: 'Vista desde la entrada',
      // Recién pasada la puerta, mirando hacia el mirador; algo al este para
      // que la hoja entreabierta del baño no tape la vista
      posicion: { x: 3.9, z: 5.4 },
      mira: { x: 2.5, y: 1.2, z: -0.5 },
    },
    {
      id: 'cama',
      nombre: 'Cama',
      estado: 'Vista desde la cama',
      // A los pies de la cama, mirando hacia el mirador
      posicion: { x: 2.45, z: 3.9 },
      mira: { x: 2.5, y: 1.1, z: -0.6 },
    },
    {
      id: 'mirador',
      nombre: 'Mirador',
      estado: 'Vista hacia el mirador',
      // Entre la cama y las butacas, mirando al banco del mirador
      posicion: { x: 3.3, z: 2.5 },
      mira: { x: 2.45, y: 0.9, z: -0.6 },
    },
    {
      id: 'escritorio',
      nombre: 'Escritorio',
      estado: 'Vista junto al escritorio',
      // Entre el escritorio y la fachada, mirando hacia la habitación:
      // el escritorio queda en primer plano, a un lado, delante del baño
      posicion: { x: 0.45, z: 1.3 },
      mira: { x: 4.5, y: 0.8, z: 4.2 },
    },
    {
      id: 'bano',
      nombre: 'Baño',
      estado: 'Vista desde el baño',
      // Dentro, al sur de la hoja entreabierta, mirando al lavabo y al inodoro
      posicion: { x: 1.3, z: 4.85 },
      mira: { x: 0.2, y: 0.7, z: 4.0 },
    },
  ],

  descripcion:
    'Planta de 5,0 por 6,0 metros. En la pared de la fachada, un mirador acristalado de 2,4 metros ' +
    'de ancho con un banco dentro, y delante dos butacas y una mesita. Contra una pared larga, la ' +
    'cama de 1,80 por 2,00 metros. Contra la otra pared larga, un escritorio con su silla. En la ' +
    'pared de enfrente, la puerta de entrada en una esquina y el baño, de 1,8 por 2,4 metros, en la ' +
    'otra, con lavabo, inodoro y plato de ducha.',

  vistaPlano: { x: -0.95, z: -1.15, ancho: 6.4, alto: 7.95 },
};
