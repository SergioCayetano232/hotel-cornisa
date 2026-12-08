import { hueco, titular } from '../componentes/comunes.ts';

/**
 * Portada estática. La animación de la fachada sobre el cielo llega en otro paso:
 * por eso el cielo y la fachada son capas separadas.
 */
export function portada(): string {
  return `
  <section class="portada" id="inicio" aria-labelledby="portada-titulo">
    ${hueco({ etiqueta: 'cielo', alt: 'Cielo de Madrid al atardecer' }, 'libre', 'portada__cielo')}
    <div class="contenedor portada__texto">
      <p class="antetitulo">Hotel boutique · Madrid</p>
      ${titular(1, 'portada-titulo', 'Madrid, a la altura de los ', 'tejados', '.', 'titulo-display')}
    </div>
    ${hueco({ etiqueta: 'fachada', alt: 'Fachada del Hotel Cornisa, un edificio de cinco plantas con balcones de forja' }, 'libre', 'portada__fachada')}
  </section>`;
}
