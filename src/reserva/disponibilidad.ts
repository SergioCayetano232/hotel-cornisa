import type { RangoOcupado } from '../datos/tipos.ts';
import { aClave, deClave, sumarDias, type Clave } from './fechas.ts';

/** Convierte los rangos relativos a hoy en el conjunto de noches ocupadas. */
export function diasOcupados(rangos: RangoOcupado[], hoy: Date): Set<Clave> {
  const ocupados = new Set<Clave>();
  for (const { desde, hasta } of rangos) {
    for (let d = desde; d <= hasta; d++) ocupados.add(aClave(sumarDias(hoy, d)));
  }
  return ocupados;
}

/**
 * Primera noche ocupada después de la llegada, o null si no hay ninguna.
 * Ese día es la salida más tardía posible.
 */
export function primerOcupadoTras(llegada: Clave, ocupados: Set<Clave>): Clave | null {
  let primero: Clave | null = null;
  for (const dia of ocupados) {
    if (dia > llegada && (primero === null || dia < primero)) primero = dia;
  }
  return primero;
}

/**
 * La ocupación va por noches: una estancia ocupa desde la noche de llegada
 * hasta la noche anterior a la salida. El rango es válido si la salida es
 * posterior a la llegada y ninguna de esas noches está ocupada. La noche del
 * día de salida no cuenta: ese día puede llegar otro huésped.
 */
export function esRangoLibre(llegada: Clave, salida: Clave, ocupados: Set<Clave>): boolean {
  if (salida <= llegada) return false;
  for (const noche of ocupados) {
    if (noche >= llegada && noche < salida) return false;
  }
  return true;
}

/**
 * Día cuya noche está ocupada pero la anterior no: alguien llega esa tarde,
 * así que sirve como salida pero no como llegada.
 */
export function esSoloSalida(dia: Clave, ocupados: Set<Clave>): boolean {
  return ocupados.has(dia) && !ocupados.has(aClave(sumarDias(deClave(dia), -1)));
}
