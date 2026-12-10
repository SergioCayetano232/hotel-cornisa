import { imagen, titular } from '../componentes/comunes.ts';

/**
 * Portada: el cielo a pantalla completa, un velo crema detrás del titular y la fachada
 * sin fondo, en capas separadas.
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
      { archivo: 'cielo', alt: 'Cielo azul despejado con unas pocas nubes altas y finas' },
      { sizes: '100vw', clase: 'portada__cielo', prioridad: 'normal' },
    )}
    <div class="portada__velo" aria-hidden="true"></div>
    <div class="contenedor portada__texto">
      ${titular(1, 'portada-titulo', 'Madrid, a la altura de los ', 'tejados', '.', 'titulo-display')}
      <p class="entradilla portada__frase">Balcón, mirador o azotea: elija desde dónde mirar Madrid.</p>
      <a class="boton" href="#reserva">Consultar fechas</a>
    </div>
    ${imagen(
      {
        archivo: 'fachada',
        alt: 'Fachada del hotel: edificio en esquina de color salmón con contraventanas verdes y balcones de forja',
      },
      // Siempre más ancha que la pantalla (--fachada-alto en secciones.css): el ancho de la
      // pantalla más 2 rem o, en pantallas estrechas, el 124 % del alto (1 / 0,58 × 1600 / 2228)
      // más un margen
      { sizes: '(min-aspect-ratio: 1238/1000) calc(100vw + 2rem), calc(124vh + 2.5rem)', clase: 'portada__fachada', prioridad: 'alta' },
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
