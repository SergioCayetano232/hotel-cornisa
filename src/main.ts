import './estilos/fuentes.css';
import './estilos/tokens.css';
import './estilos/base.css';
import './estilos/secciones.css';
import './estilos/reserva.css';
import './estilos/visor.css';

import { cabecera, iniciarCabecera } from './secciones/cabecera.ts';
import { portada, iniciarPortada } from './secciones/portada.ts';
import { presentacion } from './secciones/presentacion.ts';
import { seccionHabitaciones, iniciarHabitaciones } from './secciones/habitaciones.ts';
import { reserva, iniciarReserva } from './secciones/reserva.ts';
import { seccionServicios } from './secciones/servicios.ts';
import { ubicacion, iniciarUbicacion } from './secciones/ubicacion.ts';
import { seccionPreguntas } from './secciones/preguntas.ts';
import { pie } from './secciones/pie.ts';

const app = document.querySelector<HTMLDivElement>('#app');

if (app) {
  app.innerHTML = `
    ${cabecera()}
    <main id="contenido" tabindex="-1">
      ${portada()}
      ${presentacion()}
      ${seccionHabitaciones()}
      ${reserva()}
      ${seccionServicios()}
      ${ubicacion()}
      ${seccionPreguntas()}
    </main>
    ${pie()}
  `;

  iniciarCabecera();
  iniciarPortada();
  iniciarHabitaciones();
  iniciarReserva();
  iniciarUbicacion();
}
