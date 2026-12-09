import { imagen, titular } from '../componentes/comunes.ts';

/**
 * Portada: el cielo a pantalla completa y la fachada sin fondo, en capas separadas.
 * Ninguna de las dos es diferida, y la fachada se pide con prioridad alta.
 * Con .portada--animada (y sin «reducir movimiento»), el CSS ya la pinta en el
 * estado inicial de la animación; si GSAP no llega, se quita la clase.
 */
export function portada(): string {
  // El ancla #inicio va en un envoltorio y no en la sección: con el pin, la sección se
  // desplaza dentro de su espaciador, y el enlace llevaría al final de la animación
  return `
  <div id="inicio">
  <section class="portada portada--animada" aria-labelledby="portada-titulo">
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
      // Con la animación mide lo que la pantalla de alto, así que de ancho, el 72 % de ese alto
      // (proporción 1600 × 2228). Estática se limita a 38 rem de alto: ahí basta con menos
      { sizes: '72vh', clase: 'portada__fachada', prioridad: 'alta' },
    )}
  </section>
  </div>`;
}

/**
 * Carga GSAP cuando la página ya se ha pintado, y solo si no se pide reducir movimiento.
 * Si la preferencia cambia después, gsap.matchMedia quita o pone la animación.
 */
export function iniciarPortada(): void {
  const seccion = document.querySelector<HTMLElement>('.portada');
  if (!seccion) return;

  let cargada = false;
  const cargar = () => {
    if (cargada) return;
    cargada = true;
    import('../portada/animacion.ts')
      .then(({ animarPortada }) => animarPortada(seccion))
      // Sin GSAP, la portada estática de siempre
      .catch(() => seccion.classList.remove('portada--animada'));
  };

  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducir.matches) {
    reducir.addEventListener('change', cargar, { once: true });
    return;
  }
  // Después del primer pintado: un fotograma y una tarea más
  requestAnimationFrame(() => setTimeout(cargar, 0));
}
