/*
 * Tipos y reglas comunes a todas las habitaciones del visor 3D, en metros.
 *
 * Ejes (vista en planta), iguales en todas las habitaciones:
 *   x: de 0 a ancho, de la pared oeste a la pared este. Paredes largas: oeste y este.
 *   z: de 0 a fondo, de la fachada (z = 0) a la pared de entrada (z = fondo).
 *   y: altura desde el suelo.
 * Todas las medidas son interiores: los muros crecen hacia fuera.
 * El baño va siempre en la esquina oeste de la pared de entrada, con un tabique
 * al norte y otro al este; su puerta está en el tabique este.
 */

/** Rectángulo en planta: (x, z) es la esquina de menor coordenada. */
export interface Rect {
  x: number;
  z: number;
  /** Medida en x. */
  ancho: number;
  /** Medida en z. */
  fondo: number;
}

export type Lado = 'x-' | 'x+' | 'z-' | 'z+';

export type TipoMueble =
  | 'cama'
  | 'banco'
  | 'butaca'
  | 'mesita'
  | 'escritorio'
  | 'silla'
  | 'sofa'
  | 'mesa-baja'
  | 'armario'
  | 'tumbona'
  | 'lavabo'
  | 'inodoro'
  | 'ducha'
  | 'banera';

export interface Mueble {
  id: string;
  nombre: string;
  tipo: TipoMueble;
  huella: Rect;
  alto: number;
  /** Lado donde está el cabecero o el respaldo (en los sanitarios, la pared a la que van fijados). */
  respaldo?: Lado;
}

export type Pared = 'fachada' | 'entrada' | 'tabique-bano';

export interface Puerta {
  id: string;
  nombre: string;
  pared: Pared;
  /** Posición a lo largo de la pared: x en fachada y entrada, z en el tabique del baño. */
  desde: number;
  hasta: number;
  alto: number;
  hojas: 1 | 2;
  /** En las de una hoja, el extremo del hueco donde va la bisagra. Las de dos hojas, en ambos. */
  bisagra?: 'desde' | 'hasta';
  /** Zona libre delante de la puerta, dentro de la habitación. */
  paso: Rect | null;
  /** Zona que barre la hoja si abre hacia el otro lado (el baño). */
  barrido?: Rect;
  /** Ángulo de la hoja entreabierta, en grados (0 = cerrada). */
  abierta?: number;
}

/** Hueco en un muro, con o sin puerta: tramo a lo largo de la pared y altura del dintel. */
export interface Hueco {
  desde: number;
  hasta: number;
  alto: number;
}

/** Balcón exterior: losa delante de la puerta de la fachada, con barandilla de forja. */
export interface Balcon {
  tipo: 'balcon';
  /** Tramo de fachada que ocupa, en x. */
  desde: number;
  hasta: number;
  fondo: number;
  grosorLosa: number;
  altoBarandilla: number;
  /** Separación máxima entre barrotes. */
  separacionBarrotes: number;
}

/**
 * Terraza privada: losa de piedra delante de la puerta de la fachada, con la misma
 * barandilla de forja que el balcón y sus propios muebles.
 */
export interface Terraza extends Omit<Balcon, 'tipo'> {
  tipo: 'terraza';
  /** Zona libre delante de la puerta, por fuera: la que se pisa al salir. */
  paso: Rect;
  /** Muebles de la terraza, en las mismas coordenadas que la habitación (z negativa). */
  muebles: Mueble[];
}

/**
 * Mirador: caja acristalada que sobresale de la fachada, abierta a la habitación
 * por un hueco en el muro, con un banco dentro a lo ancho.
 */
export interface Mirador {
  tipo: 'mirador';
  /** Tramo de fachada que ocupa la caja por fuera, en x. */
  desde: number;
  hasta: number;
  /** Lo que sobresale por fuera de la fachada. */
  fondo: number;
  /** Grosor de los marcos blancos. */
  marco: number;
  /** Altura del antepecho macizo bajo los vidrios. */
  antepecho: number;
  /** Altura del techo de la caja (y del dintel del hueco). */
  alto: number;
  /** Número de vidrios del frente. */
  vidriosFrente: number;
  /** Banco fijo contra el frente, a todo el ancho interior. */
  banco: { fondo: number; alto: number };
  /** Zona libre delante del hueco, dentro de la habitación, para llegar al banco. */
  paso: Rect;
}

export interface PuntoDeVista {
  id: string;
  /** Texto del botón. */
  nombre: string;
  /** Línea de estado: dónde está la cámara. */
  estado: string;
  /** Dónde está la persona, en planta; los ojos van a ALTURA_OJOS. */
  posicion: { x: number; z: number };
  /** Hacia dónde mira. */
  mira: { x: number; y: number; z: number };
}

export interface HabitacionVisor {
  /** El mismo id que en src/datos/habitaciones.json. */
  id: string;
  nombre: string;
  planta: { ancho: number; fondo: number; alto: number };
  /** Baño (interior). */
  bano: Rect;
  /** El baño con sus tabiques (norte y este): lo que ocupa en la habitación. */
  banoConTabiques: Rect;
  /** Lo que sobresale de la fachada. */
  exterior: Balcon | Mirador | Terraza;
  puertas: Puerta[];
  muebles: Mueble[];
  /** Sanitarios del baño, fijados a sus paredes (por eso no llevan holgura con ellas). */
  sanitarios: Mueble[];
  puntosDeVista: PuntoDeVista[];
  /** Descripción en texto de la distribución, para lectores de pantalla. */
  descripcion: string;
  /** Recuadro visible del plano: la planta con sus muros, lo exterior y las cotas. */
  vistaPlano: { x: number; z: number; ancho: number; alto: number };
}

/** Holgura mínima entre muebles, paredes y zonas de paso. */
export const HOLGURA = 0.1;
/** Paso libre mínimo entre la silla del escritorio y cualquier otro mueble. */
export const PASO_SILLA = 0.6;
export const GROSOR_MURO = 0.15;
export const GROSOR_TABIQUE = 0.08;

export const ALTURA_OJOS = 1.6;
/** Distancia mínima de un punto de vista a muebles y paredes. */
export const HOLGURA_PUNTO = 0.3;

/** El baño con sus tabiques norte y este. */
export function conTabiques(bano: Rect): Rect {
  return {
    x: bano.x,
    z: bano.z - GROSOR_TABIQUE,
    ancho: bano.ancho + GROSOR_TABIQUE,
    fondo: bano.fondo + GROSOR_TABIQUE,
  };
}

/** Suelo de la terraza o del balcón, por fuera del muro de la fachada. */
export function sueloExterior(e: Balcon | Terraza): Rect {
  return { x: e.desde, z: -GROSOR_MURO - e.fondo, ancho: e.hasta - e.desde, fondo: e.fondo };
}

/** Huecos de una pared: sus puertas y, en la fachada, el del mirador. */
export function huecosDe(h: HabitacionVisor, pared: Pared): Hueco[] {
  const huecos: Hueco[] = h.puertas.filter((p) => p.pared === pared);
  const e = h.exterior;
  if (pared === 'fachada' && e.tipo === 'mirador') huecos.push(interiorMirador(e));
  return huecos;
}

/** Interior de la caja del mirador en x (sin los marcos laterales): el hueco del muro. */
export function interiorMirador(m: Mirador): Hueco {
  return { desde: m.desde + m.marco, hasta: m.hasta - m.marco, alto: m.alto };
}

/** Huella del banco del mirador: contra el frente, a todo el ancho interior. */
export function huellaBancoMirador(m: Mirador): Rect {
  const { desde, hasta } = interiorMirador(m);
  const frente = -GROSOR_MURO - m.fondo + m.marco;
  return { x: desde, z: frente, ancho: hasta - desde, fondo: m.banco.fondo };
}
