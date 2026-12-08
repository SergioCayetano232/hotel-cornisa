import { euros, personas } from '../componentes/comunes.ts';
import type { Habitacion } from '../datos/tipos.ts';
import { fechaLarga, fechaMedia, nochesEntre, type Clave } from './fechas.ts';

export const EMAIL_HOTEL = 'hola@hotelcornisa.example';

export interface Contacto {
  nombre: string;
  email: string;
  telefono: string;
}

export type ErroresContacto = Partial<Record<keyof Contacto, string>>;

export interface Solicitud {
  habitacion: Habitacion;
  llegada: Clave;
  salida: Clave;
  huespedes: number;
  contacto: Contacto;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFONO = /^\+?\d{9,15}$/;

/** Devuelve un mensaje por cada campo que no es válido. Vacío si todo está bien. */
export function validarContacto(c: Contacto): ErroresContacto {
  const errores: ErroresContacto = {};
  const nombre = c.nombre.trim();
  const email = c.email.trim();
  const telefono = c.telefono.replace(/[\s().-]/g, '');

  if (nombre.length < 2) errores.nombre = 'Escriba su nombre.';

  if (!email) errores.email = 'Escriba su email.';
  else if (!EMAIL.test(email)) errores.email = 'Escriba un email válido, por ejemplo nombre@dominio.es.';

  if (!telefono) errores.telefono = 'Escriba su teléfono.';
  else if (!TELEFONO.test(telefono)) errores.telefono = 'Escriba un teléfono de 9 a 15 cifras.';

  return errores;
}

export function noches(s: Pick<Solicitud, 'llegada' | 'salida'>): number {
  return nochesEntre(s.llegada, s.salida);
}

export function total(s: Pick<Solicitud, 'llegada' | 'salida' | 'habitacion'>): number {
  return noches(s) * s.habitacion.precioNoche;
}

export function asunto(s: Solicitud): string {
  return `Solicitud de reserva: ${s.habitacion.nombre}, del ${fechaMedia(s.llegada)} al ${fechaMedia(s.salida)}`;
}

export function mensaje(s: Solicitud): string {
  const c = s.contacto;
  return [
    'Hola:',
    '',
    'Quiero solicitar una reserva en el Hotel Cornisa.',
    '',
    `Habitación: ${s.habitacion.nombre}`,
    `Llegada: ${fechaLarga(s.llegada)}`,
    `Salida: ${fechaLarga(s.salida)}`,
    `Noches: ${noches(s)}`,
    `Huéspedes: ${personas(s.huespedes)}`,
    `Precio por noche: ${euros(s.habitacion.precioNoche)}`,
    `Total: ${euros(total(s))}`,
    '',
    `Nombre: ${c.nombre.trim()}`,
    `Email: ${c.email.trim()}`,
    `Teléfono: ${c.telefono.trim()}`,
    '',
    'Gracias.',
  ].join('\n');
}

export function enlaceMailto(s: Solicitud): string {
  const cuerpo = mensaje(s).replace(/\n/g, '\r\n');
  return `mailto:${EMAIL_HOTEL}?subject=${encodeURIComponent(asunto(s))}&body=${encodeURIComponent(cuerpo)}`;
}
