import { escapar, foto, titular } from '../componentes/comunes.ts';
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
            ${foto(s.foto, { proporcion: '1-1', sizes: '(min-width: 80rem) 19rem, (min-width: 56rem) 23vw, (min-width: 36rem) 46vw, calc(100vw - 2.5rem)' })}
            <h3>${escapar(s.nombre)}</h3>
            <p>${escapar(s.texto)}</p>
          </li>`,
          )
          .join('')}
      </ul>
    </div>
  </section>`;
}
