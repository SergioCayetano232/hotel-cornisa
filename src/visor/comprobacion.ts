/*
 * Comprobación de la distribución de una habitación del visor 3D: las reglas
 * (holguras, paso de la silla, giro de las puertas) son las mismas en todas.
 */
import { HOLGURA, HOLGURA_PUNTO, PASO_SILLA, type HabitacionVisor, type Rect } from './habitaciones/tipos.ts';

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
