import type { Coordenadas, Sitio } from '../datos/tipos.ts';

const RADIO_TIERRA_M = 6_371_000;

/** Las calles no van en línea recta: se alarga la distancia un 30 %. */
const FACTOR_CALLES = 1.3;

/** Paso tranquilo: 4,8 km/h. */
const METROS_POR_MINUTO = 80;

const radianes = (grados: number) => (grados * Math.PI) / 180;

/** Distancia en línea recta (fórmula del haversine), en metros. */
export function distanciaMetros([lat1, lon1]: Coordenadas, [lat2, lon2]: Coordenadas): number {
  const dLat = radianes(lat2 - lat1);
  const dLon = radianes(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radianes(lat1)) * Math.cos(radianes(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * RADIO_TIERRA_M * Math.asin(Math.sqrt(a));
}

/** Minutos a pie estimados, redondeados hacia arriba y como mínimo 1. */
export function minutosAPie(desde: Coordenadas, hasta: Coordenadas): number {
  return Math.max(1, Math.ceil((distanciaMetros(desde, hasta) * FACTOR_CALLES) / METROS_POR_MINUTO));
}

export interface SitioCercano extends Sitio {
  minutos: number;
}

/** Sitios con sus minutos desde el origen, del más cercano al más lejano. */
export function ordenarPorCercania(origen: Coordenadas, sitios: Sitio[]): SitioCercano[] {
  return sitios
    .map((s) => ({ ...s, minutos: minutosAPie(origen, s.coordenadas) }))
    .sort((a, b) => a.minutos - b.minutos || a.nombre.localeCompare(b.nombre, 'es'));
}
