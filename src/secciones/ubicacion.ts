import { escapar, titular } from '../componentes/comunes.ts';
import { hotel, sitios } from '../datos/contenido.ts';
import { ordenarPorCercania } from '../ubicacion/distancia.ts';
import type { Mapa } from '../ubicacion/mapa.ts';

/** Del más cercano al más lejano; el número de la lista es el del marcador. */
const cercanos = ordenarPorCercania(hotel.coordenadas, sitios);

export function ubicacion(): string {
  return `
  <section class="seccion ubicacion" id="ubicacion" aria-labelledby="ubicacion-titulo">
    <div class="contenedor ubicacion__rejilla">
      <div class="ubicacion__mapa hueco hueco--mapa" id="mapa" role="region"
        aria-label="Mapa del barrio de los Austrias con el hotel y ${cercanos.length} sitios de interés">
        <span class="hueco__etiqueta" aria-hidden="true">Mapa</span>
      </div>
      <div class="ubicacion__texto">
        ${titular(2, 'ubicacion-titulo', 'Todo queda a un ', 'paseo', '.')}
        <p class="entradilla">Barrio de los Austrias, Madrid. Dirección de ejemplo.</p>
        <ol class="sitios">
          ${cercanos
            .map(
              (s, i) => `
          <li>
            <button class="sitio" type="button" data-sitio="${i}">
              <span class="sitio__numero" aria-hidden="true">${i + 1}</span>
              <span class="sitio__nombre">${escapar(s.nombre)}</span>
              <span class="sitios__minutos">${s.minutos} min a pie</span>
            </button>
          </li>`,
            )
            .join('')}
        </ol>
        <p class="ubicacion__nota">Minutos estimados desde el hotel, a paso tranquilo.</p>
      </div>
    </div>
  </section>`;
}

export function iniciarUbicacion(): void {
  const contenedor = document.querySelector<HTMLElement>('#mapa');
  const botones = Array.from(document.querySelectorAll<HTMLButtonElement>('.sitios .sitio'));
  if (!contenedor) return;

  let mapa: Mapa | null = null;

  // Resalta a la vez el sitio de la lista y su marcador
  const resaltar = (indice: number | null) => {
    botones.forEach((b, i) => b.classList.toggle('sitio--activo', i === indice));
    mapa?.resaltar(indice);
  };

  botones.forEach((boton, i) => {
    boton.addEventListener('mouseenter', () => resaltar(i));
    boton.addEventListener('mouseleave', () => resaltar(null));
    boton.addEventListener('focus', () => resaltar(i));
    boton.addEventListener('blur', () => resaltar(null));
    boton.addEventListener('click', () => mapa?.centrarEn(i));
  });

  let cargando = false;
  const cargar = () => {
    if (cargando) return;
    cargando = true;
    import('../ubicacion/mapa.ts')
      .then(({ crearMapa }) => {
        mapa = crearMapa({ contenedor, hotel, sitios: cercanos, alPasar: resaltar });
      })
      .catch(() => {
        contenedor.innerHTML = '<p class="ubicacion__error">No se ha podido cargar el mapa.</p>';
      });
  };

  // Leaflet se descarga solo cuando el mapa está a punto de verse
  if (!('IntersectionObserver' in window)) return cargar();
  const observador = new IntersectionObserver(
    (entradas) => {
      if (entradas.some((e) => e.isIntersecting)) {
        observador.disconnect();
        cargar();
      }
    },
    { rootMargin: '400px 0px' },
  );
  observador.observe(contenedor);
}
