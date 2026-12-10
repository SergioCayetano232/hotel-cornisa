/* Habitaciones con visor 3D, por el id de src/datos/habitaciones.json. */
import { azotea } from './azotea.ts';
import { balcon } from './balcon.ts';
import { mirador } from './mirador.ts';
import type { HabitacionVisor } from './tipos.ts';

const habitaciones: HabitacionVisor[] = [balcon, mirador, azotea];

/** Las medidas de la habitación para el visor, o undefined si no tiene. */
export function habitacionVisor(id: string): HabitacionVisor | undefined {
  return habitaciones.find((h) => h.id === id);
}
