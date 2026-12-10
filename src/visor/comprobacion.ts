/*
 * Comprobación de la distribución de una habitación del visor 3D: las reglas
 * (holguras, paso de la silla, giro de las puertas) son las mismas en todas.
 */
import {
  HOLGURA,
  HOLGURA_PUNTO,
  PASO_SILLA,
  sueloExterior,
  type HabitacionVisor,
  type Mueble,
  type Rect,
} from './habitaciones/tipos.ts';

const EPSILON = 1e-9;

/** Separación entre dos rectángulos (0 si se tocan, negativa si se solapan en ambos ejes). */
export function separacion(a: Rect, b: Rect): number {
  const dx = Math.max(b.x - (a.x + a.ancho), a.x - (b.x + b.ancho));
  const dz = Math.max(b.z - (a.z + a.fondo), a.z - (b.z + b.fondo));
  // Si están separados en algún eje, la distancia es la mayor de las dos
  return Math.max(dx, dz);
}

/** Si el punto (x, z) cae dentro del rectángulo (sin contar el borde). */
function dentroDe(r: Rect, x: number, z: number): boolean {
  return x > r.x && x < r.x + r.ancho && z > r.z && z < r.z + r.fondo;
}

/** Distancia de un punto de dentro a los bordes del rectángulo que lo contiene. */
function aLosBordes(r: Rect, x: number, z: number): number {
  return Math.min(x - r.x, r.x + r.ancho - x, z - r.z, r.z + r.fondo - z);
}

/**
 * Devuelve la lista de problemas:
 * - muebles a menos de HOLGURA de una pared, del baño, de una zona de paso o de otro mueble;
 * - la silla del escritorio a menos de PASO_SILLA de cualquier mueble que no sea su escritorio;
 * - sanitarios fuera del baño, solapados entre sí o en el barrido de la puerta del baño;
 * - en la terraza, muebles a menos de HOLGURA de la barandilla, del muro, del paso de la
 *   puerta o de otro mueble;
 * - puntos de vista a menos de HOLGURA_PUNTO de un mueble, un sanitario, una pared o, en la
 *   terraza, de la barandilla.
 */
export function comprobarDistribucion(h: HabitacionVisor): string[] {
  const { planta, bano, banoConTabiques, puertas, muebles: lista, sanitarios: enBano, puntosDeVista: puntos } = h;
  const errores: string[] = [];
  const menor = (d: number, minimo: number) => d < minimo - EPSILON;

  // Zonas que no puede pisar ningún mueble: delante de las puertas y del mirador
  const pasos: { nombre: string; zona: Rect }[] = puertas.flatMap((p) => (p.paso ? [{ nombre: p.nombre, zona: p.paso }] : []));
  if (h.exterior.tipo === 'mirador') pasos.push({ nombre: 'Mirador', zona: h.exterior.paso });

  for (const m of lista) {
    const r = m.huella;
    const paredes = {
      oeste: r.x,
      este: planta.ancho - (r.x + r.ancho),
      fachada: r.z,
      entrada: planta.fondo - (r.z + r.fondo),
    };
    for (const [pared, d] of Object.entries(paredes)) {
      if (menor(d, HOLGURA)) errores.push(`${m.id}: a ${d.toFixed(2)} m de la pared ${pared}`);
    }

    const dBano = separacion(r, banoConTabiques);
    if (menor(dBano, HOLGURA)) errores.push(`${m.id}: a ${dBano.toFixed(2)} m del baño`);

    for (const p of pasos) {
      const d = separacion(r, p.zona);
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
    const r = s.huella;
    const fuera =
      r.x < bano.x - EPSILON ||
      r.z < bano.z - EPSILON ||
      r.x + r.ancho > bano.x + bano.ancho + EPSILON ||
      r.z + r.fondo > bano.z + bano.fondo + EPSILON;
    if (fuera) errores.push(`${s.id}: se sale del baño`);
    if (barrido) {
      const d = separacion(r, barrido);
      if (menor(d, HOLGURA)) errores.push(`${s.id}: estorba a la puerta del baño (${d.toFixed(2)} m)`);
    }
  }
  for (let i = 0; i < enBano.length; i++) {
    for (let j = i + 1; j < enBano.length; j++) {
      const d = separacion(enBano[i].huella, enBano[j].huella);
      if (menor(d, HOLGURA)) errores.push(`${enBano[i].id} y ${enBano[j].id}: a ${d.toFixed(2)} m`);
    }
  }

  // Terraza: sus muebles, dentro de la losa y fuera del paso de la puerta
  const e = h.exterior;
  const terraza = e.tipo === 'terraza' ? sueloExterior(e) : null;
  const enTerraza: Mueble[] = e.tipo === 'terraza' ? e.muebles : [];
  if (terraza && e.tipo === 'terraza') {
    for (const m of enTerraza) {
      const r = m.huella;
      const bordes = {
        oeste: r.x - terraza.x,
        este: terraza.x + terraza.ancho - (r.x + r.ancho),
        barandilla: r.z - terraza.z,
        fachada: terraza.z + terraza.fondo - (r.z + r.fondo),
      };
      for (const [borde, d] of Object.entries(bordes)) {
        if (menor(d, HOLGURA)) errores.push(`${m.id}: a ${d.toFixed(2)} m del borde ${borde} de la terraza`);
      }
      const d = separacion(r, e.paso);
      if (menor(d, HOLGURA)) errores.push(`${m.id}: invade el paso de la terraza (${d.toFixed(2)} m)`);
    }
    for (let i = 0; i < enTerraza.length; i++) {
      for (let j = i + 1; j < enTerraza.length; j++) {
        const d = separacion(enTerraza[i].huella, enTerraza[j].huella);
        if (menor(d, HOLGURA)) errores.push(`${enTerraza[i].id} y ${enTerraza[j].id}: a ${d.toFixed(2)} m`);
      }
    }
  }

  for (const p of puntos) {
    const { x, z } = p.posicion;
    const punto: Rect = { x, z, ancho: 0, fondo: 0 };
    const cerca = (d: number, que: string) => {
      if (menor(d, HOLGURA_PUNTO)) errores.push(`punto ${p.id}: a ${d.toFixed(2)} m ${que}`);
    };
    // En la terraza se mide a la barandilla, al muro y a sus muebles
    if (terraza && dentroDe(terraza, x, z)) {
      cerca(aLosBordes(terraza, x, z), 'de la barandilla o del muro');
      for (const m of enTerraza) cerca(separacion(punto, m.huella), `de ${m.id}`);
      continue;
    }
    // Dentro del baño se mide a sus paredes y a los sanitarios; fuera, a la habitación
    const dentroDelBano = dentroDe(bano, x, z);
    const recinto = dentroDelBano ? bano : { x: 0, z: 0, ancho: planta.ancho, fondo: planta.fondo };
    cerca(aLosBordes(recinto, x, z), 'de una pared');
    if (dentroDelBano) {
      for (const s of enBano) cerca(separacion(punto, s.huella), `de ${s.id}`);
    } else {
      cerca(separacion(punto, banoConTabiques), 'del baño');
      for (const m of lista) cerca(separacion(punto, m.huella), `de ${m.id}`);
    }
  }
  return errores;
}
