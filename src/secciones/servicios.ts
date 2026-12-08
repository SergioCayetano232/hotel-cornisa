import { escapar, hueco, titular } from '../componentes/comunes.ts';
import { servicios } from '../datos/contenido.ts';

export function seccionServicios(): string {
  return `
  <section class="seccion servicios" id="servicios" aria-labelledby="servicios-titulo">
    <div class="contenedor">
      ${titular(2, 'servicios-titulo', 'Lo necesario, bien ', 'hecho', '.')}
      <ul class="servicios__lista">
        ${servicios
          .map(
            (s) => `
          <li class="servicio">
            ${hueco(s.foto, '1-1')}
            <h3>${escapar(s.nombre)}</h3>
            <p>${escapar(s.texto)}</p>
          </li>`,
          )
          .join('')}
      </ul>
    </div>
  </section>`;
}
