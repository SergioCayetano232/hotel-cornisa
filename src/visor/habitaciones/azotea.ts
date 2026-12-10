/*
 * Medidas de la habitación Azotea para el visor 3D, en metros.
 * Se pueden corregir a mano: comprobarDistribucion() avisa si algo se solapa.
 * Ejes y reglas comunes en tipos.ts.
 *
 *   x: de 0 a 6,0 m, de la pared oeste a la pared este.
 *   z: de 0 a 7,5 m, de la fachada (z = 0) a la pared de entrada (z = 7,5).
 *   La terraza queda fuera, con z negativa: de -0,15 (cara exterior del muro) a -3,15.
 */
import { GROSOR_MURO, HOLGURA, conTabiques, type HabitacionVisor, type Rect } from './tipos.ts';

const planta = { ancho: 6.0, fondo: 7.5, alto: 2.8 };

/** Baño de 2,2 × 2,6 m (interior) en la esquina oeste de la pared de entrada. */
const bano: Rect = { x: 0, z: planta.fondo - 2.6, ancho: 2.2, fondo: 2.6 };
const banoConTabiques = conTabiques(bano);

/** Puerta doble de cristal de 1,6 m, centrada sobre la terraza. */
const PUERTA_DESDE = 2.2;
const PUERTA_HASTA = 3.8;
/** Terraza de 4,0 × 3,0 m: de x = 1,0 a x = 5,0. */
const TERRAZA_DESDE = 1.0;
const TERRAZA_HASTA = 5.0;
const TERRAZA_FONDO = 3.0;
/** Cara exterior del muro de la fachada: donde empieza la terraza. */
const FUERA = -GROSOR_MURO;

export const azotea: HabitacionVisor = {
  id: 'azotea',
  nombre: 'Azotea',
  planta,
  bano,
  banoConTabiques,

  // Terraza privada con suelo de piedra y la barandilla de forja del balcón
  exterior: {
    tipo: 'terraza',
    desde: TERRAZA_DESDE,
    hasta: TERRAZA_HASTA,
    fondo: TERRAZA_FONDO,
    grosorLosa: 0.15,
    altoBarandilla: 1.0,
    separacionBarrotes: 0.1,
    // Al salir por la puerta se dejan 0,8 m libres
    paso: { x: PUERTA_DESDE, z: FUERA - 0.8, ancho: PUERTA_HASTA - PUERTA_DESDE, fondo: 0.8 },
    // Las tumbonas, en la mitad este, con el respaldo hacia la fachada y la mesa en medio;
    // la mitad oeste queda libre para asomarse a la barandilla
    muebles: [
      {
        id: 'tumbona-oeste',
        nombre: 'Tumbona',
        tipo: 'tumbona',
        huella: { x: 2.7, z: FUERA - TERRAZA_FONDO + HOLGURA, ancho: 0.62, fondo: 1.9 },
        alto: 0.8,
        respaldo: 'z+',
      },
      {
        id: 'mesa-terraza',
        nombre: 'Mesa pequeña',
        tipo: 'mesita',
        huella: { x: 3.53, z: -1.75, ancho: 0.44, fondo: 0.44 },
        alto: 0.5,
      },
      {
        id: 'tumbona-este',
        nombre: 'Tumbona',
        tipo: 'tumbona',
        huella: { x: 4.18, z: FUERA - TERRAZA_FONDO + HOLGURA, ancho: 0.62, fondo: 1.9 },
        alto: 0.8,
        respaldo: 'z+',
      },
    ],
  },

  puertas: [
    {
      id: 'terraza',
      nombre: 'Puerta doble de la terraza',
      pared: 'fachada',
      desde: PUERTA_DESDE,
      hasta: PUERTA_HASTA,
      alto: 2.4,
      hojas: 2,
      // Cada hoja mide 0,8 m y abre hacia dentro
      paso: { x: PUERTA_DESDE, z: 0, ancho: PUERTA_HASTA - PUERTA_DESDE, fondo: 0.8 },
    },
    {
      id: 'entrada',
      nombre: 'Puerta de entrada',
      pared: 'entrada',
      desde: 4.95,
      hasta: 5.85,
      alto: 2.1,
      hojas: 1,
      // En la esquina este, con la bisagra junto a esa pared; abre hacia dentro de la habitación
      bisagra: 'hasta',
      paso: { x: 4.95, z: planta.fondo - 0.9, ancho: 0.9, fondo: 0.9 },
    },
    {
      id: 'bano',
      nombre: 'Puerta del baño',
      pared: 'tabique-bano',
      desde: 5.2,
      hasta: 5.9,
      alto: 2.0,
      hojas: 1,
      paso: { x: banoConTabiques.x + banoConTabiques.ancho, z: 5.2, ancho: 0.7, fondo: 0.7 },
      // Abre hacia dentro del baño, con la bisagra en el extremo norte del hueco
      barrido: { x: bano.x + bano.ancho - 0.7, z: 5.2, ancho: 0.7, fondo: 0.7 },
      bisagra: 'desde',
      abierta: 55,
    },
  ],

  muebles: [
    {
      id: 'cama',
      nombre: 'Cama de 2,00 × 2,00 m',
      tipo: 'cama',
      // Cabecero contra la pared este (larga), a mitad de la habitación
      huella: { x: planta.ancho - HOLGURA - 2.0, z: 2.5, ancho: 2.0, fondo: 2.0 },
      alto: 1.1,
      respaldo: 'x+',
    },
    {
      id: 'sofa',
      nombre: 'Sofá cama',
      tipo: 'sofa',
      // Contra la pared oeste (la otra larga), junto a la fachada, mirando a la cama
      huella: { x: HOLGURA, z: 0.7, ancho: 0.95, fondo: 2.0 },
      alto: 0.85,
      respaldo: 'x-',
    },
    {
      id: 'mesa-baja',
      nombre: 'Mesa baja',
      tipo: 'mesa-baja',
      huella: { x: 1.3, z: 1.2, ancho: 0.6, fondo: 1.0 },
      alto: 0.42,
    },
    {
      id: 'armario',
      nombre: 'Armario',
      tipo: 'armario',
      // También contra la pared oeste, entre el sofá y el baño
      huella: { x: HOLGURA, z: 3.2, ancho: 0.6, fondo: 1.2 },
      alto: 2.2,
      respaldo: 'x-',
    },
    {
      id: 'escritorio',
      nombre: 'Escritorio',
      tipo: 'escritorio',
      // Contra la fachada, al este de la puerta: con la luz de la terraza
      huella: { x: 4.3, z: HOLGURA, ancho: 1.2, fondo: 0.6 },
      alto: 0.76,
      respaldo: 'z-',
    },
    {
      id: 'silla',
      nombre: 'Silla del escritorio',
      tipo: 'silla',
      huella: { x: 4.7, z: 0.82, ancho: 0.4, fondo: 0.4 },
      alto: 0.85,
      respaldo: 'z+',
    },
  ],

  sanitarios: [
    {
      id: 'lavabo',
      nombre: 'Lavabo',
      tipo: 'lavabo',
      huella: { x: 0.3, z: bano.z, ancho: 0.6, fondo: 0.45 },
      alto: 0.85,
      respaldo: 'z-',
    },
    {
      id: 'inodoro',
      nombre: 'Inodoro',
      tipo: 'inodoro',
      huella: { x: bano.x, z: 5.6, ancho: 0.7, fondo: 0.37 },
      alto: 0.8,
      respaldo: 'x-',
    },
    {
      id: 'banera',
      nombre: 'Bañera de 1,70 × 0,75 m',
      tipo: 'banera',
      huella: { x: bano.x, z: planta.fondo - 0.75, ancho: 1.7, fondo: 0.75 },
      alto: 0.55,
      respaldo: 'z+',
    },
  ],

  puntosDeVista: [
    {
      id: 'entrada',
      nombre: 'Entrada',
      estado: 'Vista desde la entrada',
      // Recién pasada la puerta, mirando en diagonal hacia el sofá y la terraza
      posicion: { x: 4.8, z: 6.1 },
      mira: { x: 1.6, y: 1.1, z: 0.4 },
    },
    {
      id: 'cama',
      nombre: 'Cama',
      estado: 'Vista desde la cama',
      // A los pies de la cama, mirando hacia la puerta de la terraza
      posicion: { x: 3.45, z: 4.1 },
      mira: { x: 3.0, y: 1.0, z: -2.5 },
    },
    {
      id: 'sofa',
      nombre: 'Sofá',
      estado: 'Vista hacia el sofá',
      // Entre la cama y la mesa baja, mirando al sofá con la terraza a la derecha
      posicion: { x: 2.5, z: 3.0 },
      mira: { x: 0.8, y: 0.6, z: 1.0 },
    },
    {
      id: 'terraza',
      nombre: 'Terraza',
      estado: 'Vista desde la terraza',
      // En la esquina libre de la terraza, de cara a la fachada: las tumbonas
      // a la derecha y, por la puerta de cristal, la habitación detrás
      posicion: { x: 1.5, z: -2.75 },
      mira: { x: 4.2, y: 0.8, z: 0.0 },
    },
    {
      id: 'bano',
      nombre: 'Baño',
      estado: 'Vista desde el baño',
      // Dentro, al oeste de la hoja entreabierta, mirando a la bañera con el inodoro a la derecha
      posicion: { x: 1.3, z: 5.5 },
      mira: { x: 0.4, y: 0.5, z: 7.2 },
    },
  ],

  descripcion:
    'Planta de 6,0 por 7,5 metros. En la pared de la fachada, una puerta doble de cristal que da a ' +
    'una terraza privada de 4,0 por 3,0 metros, con barandilla de forja, dos tumbonas y una mesa ' +
    'pequeña. Contra una pared larga, el sofá cama con una mesa baja delante y un armario. Contra la ' +
    'otra pared larga, la cama de 2,00 por 2,00 metros, y junto a la fachada, un escritorio con su ' +
    'silla. En la pared de enfrente, la puerta de entrada en una esquina y el baño, de 2,2 por 2,6 ' +
    'metros, en la otra, con lavabo, inodoro y bañera.',

  vistaPlano: { x: -0.95, z: -3.4, ancho: 7.4, alto: 11.7 },
};
