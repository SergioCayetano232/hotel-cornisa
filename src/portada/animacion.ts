import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { buscar } from '../componentes/comunes.ts';

gsap.registerPlugin(ScrollTrigger);

/**
 * Cuántas veces más deprisa que el scroll sube la fachada. El recorrido del pin sale de
 * aquí y de lo que sube: en móvil sube más deprisa, así que el recorrido es más corto.
 */
const VELOCIDAD = { movil: 2, escritorio: 1.6 };

/** El cielo sube a esta fracción de lo que sube la fachada. */
const PARALAJE_CIELO = 0.25;

/**
 * La fachada sube sobre el cielo al hacer scroll, con la portada fija (pin), hasta llenar la pantalla.
 * El estado inicial (la fachada asomando bajo el titular) ya lo pinta el CSS de
 * .portada--animada, así que crear la animación no mueve nada en pantalla.
 * Solo anima transform y opacity, ligado al scroll y sin curva: la curva la pone el scroll.
 */
export function animarPortada(seccion: HTMLElement): void {
  const cielo = buscar<HTMLElement>(seccion, '.portada__cielo');
  const texto = buscar<HTMLElement>(seccion, '.portada__texto');
  const fachada = buscar<HTMLElement>(seccion, '.portada__fachada');

  // El pin añade su recorrido debajo de la portada. Si la página ya estaba más abajo
  // (se entró con #reserva, o se bajó antes de que llegara GSAP), se compensa para que
  // lo que se está viendo no salte. ScrollTrigger aplaza su primer refresh hasta el
  // evento load, así que se mide en ese refresh y no al crear la animación
  // La sección va dentro del envoltorio de #inicio: lo siguiente es la presentación
  const siguiente = seccion.parentElement?.nextElementSibling;
  const enDocumento = (el: Element) => el.getBoundingClientRect().top + window.scrollY;
  const antes = siguiente ? enDocumento(siguiente) : 0;
  const compensar = () => {
    ScrollTrigger.removeEventListener('refresh', compensar);
    if (!siguiente || window.scrollY < antes) return;
    const desfase = enDocumento(siguiente) - antes;
    if (desfase !== 0) window.scrollBy(0, desfase);
  };
  ScrollTrigger.addEventListener('refresh', compensar);

  const mm = gsap.matchMedia();
  mm.add(
    {
      movil: '(max-width: 55.99rem)',
      mover: '(prefers-reduced-motion: no-preference)',
    },
    (contexto) => {
      const { movil, mover } = contexto.conditions ?? {};
      if (!mover) return;

      // Lo que sube la fachada: de asomar bajo el titular hasta que su parte opaca
      // (desde la cornisa, --cornisa en secciones.css) empieza en lo alto de la pantalla
      const subida = () => {
        const cornisa = parseFloat(getComputedStyle(seccion).getPropertyValue('--cornisa'));
        return fachada.offsetTop + cornisa * fachada.offsetHeight;
      };

      gsap
        .timeline({
          // Duración 1 = todo el recorrido (la de GSAP por defecto es 0,5)
          defaults: { ease: 'none', duration: 1 },
          scrollTrigger: {
            trigger: seccion,
            start: 'top top',
            end: () => `+=${Math.round(subida() / (movil ? VELOCIDAD.movil : VELOCIDAD.escritorio))}`,
            pin: true,
            scrub: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        })
        .to(fachada, { y: () => -subida() }, 0)
        .to(cielo, { y: () => -subida() * PARALAJE_CIELO }, 0)
        // El titular se va en la primera mitad, antes de que la fachada llegue a él
        .to(texto, { opacity: 0, yPercent: -15, duration: 0.5 }, 0);

      seccion.dataset.animacion = 'activa';
      return () => {
        delete seccion.dataset.animacion;
      };
    },
  );

  // Las fuentes cambian el alto del titular, y con él dónde asoma la fachada
  void document.fonts.ready.then(() => ScrollTrigger.refresh());
}
