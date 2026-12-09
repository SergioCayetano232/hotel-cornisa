import { imagen, titular } from '../componentes/comunes.ts';

/**
 * Portada estática: el cielo a pantalla completa y la fachada sin fondo apoyada abajo.
 * La animación llega en otro paso: por eso el cielo y la fachada son capas separadas.
 * Ninguna de las dos es diferida, y la fachada se pide con prioridad alta.
 */
export function portada(): string {
  return `
  <section class="portada" id="inicio" aria-labelledby="portada-titulo">
    ${imagen(
      { archivo: 'cielo', alt: 'Cielo de tarde con nubes iluminadas por el sol' },
      { sizes: '100vw', clase: 'portada__cielo', prioridad: 'normal' },
    )}
    <div class="contenedor portada__texto">
      <p class="antetitulo">Hotel boutique · Madrid</p>
      ${titular(1, 'portada-titulo', 'Madrid, a la altura de los ', 'tejados', '.', 'titulo-display')}
    </div>
    ${imagen(
      {
        archivo: 'fachada',
        alt: 'Fachada del hotel: edificio en esquina de color salmón con contraventanas verdes y balcones de forja',
      },
      // Su alto se limita en CSS (hasta 38 rem, unos 27 rem de ancho)
      { sizes: '(min-width: 40rem) 27rem, 70vw', clase: 'portada__fachada', prioridad: 'alta' },
    )}
  </section>`;
}
