import { escapar, hueco, titular } from '../componentes/comunes.ts';
import { sitios } from '../datos/contenido.ts';

/** El mapa de Leaflet llega en otro paso; de momento, un hueco con su proporción. */
export function ubicacion(): string {
  return `
  <section class="seccion ubicacion" id="ubicacion" aria-labelledby="ubicacion-titulo">
    <div class="contenedor ubicacion__rejilla">
      ${hueco({ etiqueta: 'Mapa', alt: 'Mapa del barrio de los Austrias con la ubicación del hotel' }, 'mapa', 'ubicacion__mapa', false)}
      <div class="ubicacion__texto">
        ${titular(2, 'ubicacion-titulo', 'Todo queda a un ', 'paseo', '.')}
        <p class="entradilla">Barrio de los Austrias, Madrid. Dirección de ejemplo.</p>
        <ul class="sitios">
          ${sitios
            .map(
              (s) =>
                `<li><span>${escapar(s.nombre)}</span><span class="sitios__minutos">${s.minutosAPie} min a pie</span></li>`,
            )
            .join('')}
        </ul>
      </div>
    </div>
  </section>`;
}
