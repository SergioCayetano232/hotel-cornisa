/*
 * Medidas de la habitación Balcón para el visor 3D, en metros.
 * Se pueden corregir a mano: comprobarDistribucion() avisa si algo se solapa.
 *
 * Ejes (vista en planta):
 *   x: de 0 a ancho (4,0 m), de la pared oeste a la pared este. Paredes largas: oeste y este.
 *   z: de 0 a fondo (5,5 m), de la fachada (z = 0) a la pared de entrada (z = 5,5).
 *   y: altura desde el suelo.
 * Todas las medidas son interiores: los muros crecen hacia fuera.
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
  | 'lavabo'
  | 'inodoro'
  | 'ducha';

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

/** Holgura mínima entre muebles, paredes y zonas de paso. */
export const HOLGURA = 0.1;
/** Paso libre mínimo entre la silla del escritorio y cualquier otro mueble. */
export const PASO_SILLA = 0.6;
export const GROSOR_MURO = 0.15;
export const GROSOR_TABIQUE = 0.08;

export const planta = { ancho: 4.0, fondo: 5.5, alto: 3.0 };

/** Baño de 1,6 × 2,2 m (interior) en la esquina oeste de la pared de entrada. */
export const bano: Rect = { x: 0, z: planta.fondo - 2.2, ancho: 1.6, fondo: 2.2 };

/** El baño con sus tabiques (norte y este): lo que ocupa en la habitación. */
export const banoConTabiques: Rect = {
  x: bano.x,
  z: bano.z - GROSOR_TABIQUE,
  ancho: bano.ancho + GROSOR_TABIQUE,
  fondo: bano.fondo + GROSOR_TABIQUE,
};

/** Balcón exterior: losa de 0,6 m de fondo delante de la puerta, con barandilla de forja. */
export const balcon = {
  /** Tramo de fachada que ocupa, en x. */
  desde: 1.0,
  hasta: 3.0,
  fondo: 0.6,
  grosorLosa: 0.15,
  altoBarandilla: 1.0,
  /** Separación máxima entre barrotes. */
  separacionBarrotes: 0.1,
};

export const puertas: Puerta[] = [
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
];

export const muebles: Mueble[] = [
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
];

/** Sanitarios del baño, fijados a sus paredes (por eso no llevan holgura con ellas). */
export const sanitarios: Mueble[] = [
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
];

/* ---------- Puntos de vista (modo Recorrer) ---------- */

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

export const ALTURA_OJOS = 1.6;
/** Distancia mínima de un punto de vista a muebles y paredes. */
export const HOLGURA_PUNTO = 0.3;

export const puntosDeVista: PuntoDeVista[] = [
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
    // Dentro, al sur de la hoja entreabierta, mirando al lavabo y al inodoro
    posicion: { x: 1.2, z: 4.4 },
    mira: { x: 0.1, y: 0.7, z: 3.7 },
  },
];

/* ---------- Comprobación ---------- */

const EPSILON = 1e-9;

/** Separación entre dos rectángulos (0 si se tocan, negativa si se solapan en ambos ejes). */
export function separacion(a: Rect, b: Rect): number {
  const dx = Math.max(b.x - (a.x + a.ancho), a.x - (b.x + b.ancho));
  const dz = Math.max(b.z - (a.z + a.fondo), a.z - (b.z + b.fondo));
  // Si están separados en algún eje, la distancia es la mayor de las dos
  return Math.max(dx, dz);
}

/**
 * Devuelve la lista de problemas:
 * - muebles a menos de HOLGURA de una pared, del baño, de una zona de paso o de otro mueble;
 * - la silla del escritorio a menos de PASO_SILLA de cualquier mueble que no sea su escritorio;
 * - sanitarios fuera del baño, solapados entre sí o en el barrido de la puerta del baño;
 * - puntos de vista a menos de HOLGURA_PUNTO de un mueble, un sanitario o una pared.
 */
export function comprobarDistribucion(
  lista: Mueble[] = muebles,
  enBano: Mueble[] = sanitarios,
  puntos: PuntoDeVista[] = puntosDeVista,
): string[] {
  const errores: string[] = [];
  const menor = (d: number, minimo: number) => d < minimo - EPSILON;

  for (const m of lista) {
    const h = m.huella;
    const paredes = {
      oeste: h.x,
      este: planta.ancho - (h.x + h.ancho),
      fachada: h.z,
      entrada: planta.fondo - (h.z + h.fondo),
    };
    for (const [pared, d] of Object.entries(paredes)) {
      if (menor(d, HOLGURA)) errores.push(`${m.id}: a ${d.toFixed(2)} m de la pared ${pared}`);
    }

    const dBano = separacion(h, banoConTabiques);
    if (menor(dBano, HOLGURA)) errores.push(`${m.id}: a ${dBano.toFixed(2)} m del baño`);

    for (const p of puertas) {
      if (!p.paso) continue;
      const d = separacion(h, p.paso);
      if (menor(d, HOLGURA)) errores.push(`${m.id}: invade el paso de la ${p.nombre.toLowerCase()} (${d.toFixed(2)} m)`);
    }
  }

  for (let i = 0; i < lista.length; i++) {
    for (let j = i + 1; j < lista.length; j++) {
      const a = lista[i];
      const b = lista[j];
      const d = separacion(a.huella, b.huella);
      const conSilla = (a.tipo === 'silla') !== (b.tipo === 'silla');
      const otro = a.tipo === 'silla' ? b : a;
      if (conSilla && otro.tipo !== 'escritorio') {
        if (menor(d, PASO_SILLA)) errores.push(`${a.id} y ${b.id}: solo ${d.toFixed(2)} m de paso (mínimo ${PASO_SILLA} m)`);
      } else if (menor(d, HOLGURA)) {
        errores.push(`${a.id} y ${b.id}: a ${d.toFixed(2)} m`);
      }
    }
  }

  const barrido = puertas.find((p) => p.barrido)?.barrido;
  for (const s of enBano) {
    const h = s.huella;
    const fuera =
      h.x < bano.x - EPSILON ||
      h.z < bano.z - EPSILON ||
      h.x + h.ancho > bano.x + bano.ancho + EPSILON ||
      h.z + h.fondo > bano.z + bano.fondo + EPSILON;
    if (fuera) errores.push(`${s.id}: se sale del baño`);
    if (barrido) {
      const d = separacion(h, barrido);
      if (menor(d, HOLGURA)) errores.push(`${s.id}: estorba a la puerta del baño (${d.toFixed(2)} m)`);
    }
  }
  for (let i = 0; i < enBano.length; i++) {
    for (let j = i + 1; j < enBano.length; j++) {
      const d = separacion(enBano[i].huella, enBano[j].huella);
      if (menor(d, HOLGURA)) errores.push(`${enBano[i].id} y ${enBano[j].id}: a ${d.toFixed(2)} m`);
    }
  }

  for (const p of puntos) {
    const { x, z } = p.posicion;
    const punto: Rect = { x, z, ancho: 0, fondo: 0 };
    const cerca = (d: number, que: string) => {
      if (menor(d, HOLGURA_PUNTO)) errores.push(`punto ${p.id}: a ${d.toFixed(2)} m ${que}`);
    };
    // Dentro del baño se mide a sus paredes y a los sanitarios; fuera, a la habitación
    const dentroDelBano = x > bano.x && x < bano.x + bano.ancho && z > bano.z && z < bano.z + bano.fondo;
    const recinto = dentroDelBano ? bano : { x: 0, z: 0, ancho: planta.ancho, fondo: planta.fondo };
    cerca(Math.min(x - recinto.x, recinto.x + recinto.ancho - x, z - recinto.z, recinto.z + recinto.fondo - z), 'de una pared');
    if (dentroDelBano) {
      for (const s of enBano) cerca(separacion(punto, s.huella), `de ${s.id}`);
    } else {
      cerca(separacion(punto, banoConTabiques), 'del baño');
      for (const m of lista) cerca(separacion(punto, m.huella), `de ${m.id}`);
    }
  }
  return errores;
}
