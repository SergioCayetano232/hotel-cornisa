/** Fecha local sin hora, en formato «AAAA-MM-DD». Se ordena bien como texto. */
export type Clave = string;

const DIA_MS = 86_400_000;

export function inicioDelDia(fecha: Date): Date {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
}

export function sumarDias(fecha: Date, dias: number): Date {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias);
}

export function inicioDeMes(fecha: Date): Date {
  return new Date(fecha.getFullYear(), fecha.getMonth(), 1);
}

/** Primer día del mes que está `meses` meses antes o después. */
export function sumarMeses(fecha: Date, meses: number): Date {
  return new Date(fecha.getFullYear(), fecha.getMonth() + meses, 1);
}

export function diasDelMes(fecha: Date): number {
  return new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0).getDate();
}

/** Meses de diferencia entre dos fechas (b − a), sin contar los días. */
export function mesesEntre(a: Date, b: Date): number {
  return (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
}

/** Día de la semana con el lunes como 0. */
export function diaSemana(fecha: Date): number {
  return (fecha.getDay() + 6) % 7;
}

export function aClave(fecha: Date): Clave {
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${m}-${d}`;
}

export function deClave(clave: Clave): Date {
  const [a, m, d] = clave.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function nochesEntre(llegada: Clave, salida: Clave): number {
  return Math.round((deClave(salida).getTime() - deClave(llegada).getTime()) / DIA_MS);
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const formatoLargo = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const formatoMedio = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
const formatoMes = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });

/** «martes, 16 de marzo de 2027» */
export function fechaLarga(clave: Clave): string {
  return formatoLargo.format(deClave(clave));
}

/** «16 de marzo de 2027» */
export function fechaMedia(clave: Clave): string {
  return formatoMedio.format(deClave(clave));
}

/** «Marzo de 2027» */
export function nombreMes(fecha: Date): string {
  return capitalizar(formatoMes.format(fecha));
}
