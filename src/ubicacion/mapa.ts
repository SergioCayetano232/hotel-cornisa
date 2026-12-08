/*
 * Este módulo solo se importa de forma dinámica (ver secciones/ubicacion.ts),
 * así Leaflet y su CSS van en un archivo aparte y no pesan en la carga inicial.
 */
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Sitio } from '../datos/tipos.ts';
import { escapar } from '../componentes/comunes.ts';
import type { SitioCercano } from './distancia.ts';

interface Opciones {
  contenedor: HTMLElement;
  hotel: Sitio;
  /** En el mismo orden que la lista: el índice es el número del marcador menos uno. */
  sitios: SitioCercano[];
  /** Al pasar el ratón o el foco por un marcador (null al salir). */
  alPasar: (indice: number | null) => void;
}

export interface Mapa {
  resaltar(indice: number | null): void;
  centrarEn(indice: number): void;
}

const TESELAS = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATRIBUCION = '© <a href="https://www.openstreetmap.org/copyright">colaboradores de OpenStreetMap</a>';

export function crearMapa(o: Opciones): Mapa {
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // En pantallas táctiles, sin arrastre con un dedo para no atrapar el scroll de la página
  const tactil = window.matchMedia('(pointer: coarse)').matches || L.Browser.mobile;

  o.contenedor.replaceChildren();
  const mapa = L.map(o.contenedor, {
    scrollWheelZoom: false,
    dragging: !tactil,
    zoomAnimation: !reducir,
    fadeAnimation: !reducir,
    markerZoomAnimation: !reducir,
    // Zoom fraccionario para encuadrar mejor; los botones siguen saltando de uno en uno
    zoomSnap: 0.25,
  });

  // La vista se fija antes de añadir capas: sin ella, Leaflet no crea los marcadores.
  // Centro y zoom que dejan ver el hotel y todos los sitios; el centro cae en el barrio
  // de los Austrias. Se usa setView (sin animación), no flyTo.
  const limites = L.latLngBounds([o.hotel.coordenadas, ...o.sitios.map((s) => s.coordenadas)]);
  const zoom = Math.min(17, mapa.getBoundsZoom(limites, false, L.point(48, 48)));
  mapa.setView(limites.getCenter(), zoom, { animate: false });

  mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  L.tileLayer(TESELAS, { maxZoom: 19, attribution: ATRIBUCION, className: 'mapa__teselas' }).addTo(mapa);

  // Hotel: marcador propio, granate
  const hotel = L.marker(o.hotel.coordenadas, {
    icon: L.divIcon({
      className: 'marcador marcador--hotel',
      html: '<span aria-hidden="true">C</span>',
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    }),
    keyboard: true,
    zIndexOffset: 1000,
  })
    .bindTooltip(`${escapar(o.hotel.nombre)} · ubicación de ejemplo`, { direction: 'top', offset: [0, -16] })
    .addTo(mapa);
  hotel.getElement()?.setAttribute('aria-label', `${o.hotel.nombre}, ubicación de ejemplo`);

  // Sitios: marcadores cuadrados numerados como la lista
  const marcadores = o.sitios.map((s, i) => {
    const marcador = L.marker(s.coordenadas, {
      icon: L.divIcon({
        className: 'marcador marcador--sitio',
        html: `<span aria-hidden="true">${i + 1}</span>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      }),
      keyboard: true,
    })
      .bindTooltip(escapar(s.nombre), { direction: 'top', offset: [0, -12] })
      .addTo(mapa);

    marcador.on('mouseover', () => o.alPasar(i));
    marcador.on('mouseout', () => o.alPasar(null));

    const elemento = marcador.getElement();
    if (elemento) {
      elemento.dataset.sitio = String(i);
      elemento.setAttribute('aria-label', `${i + 1}. ${s.nombre}, ${s.minutos} min a pie`);
      elemento.addEventListener('focus', () => o.alPasar(i));
      elemento.addEventListener('blur', () => o.alPasar(null));
    }
    return marcador;
  });

  return {
    resaltar(indice) {
      marcadores.forEach((m, i) => {
        const activo = i === indice;
        m.getElement()?.classList.toggle('marcador--activo', activo);
        m.setZIndexOffset(activo ? 500 : 0);
        if (activo) m.openTooltip();
        else m.closeTooltip();
      });
    },
    centrarEn(indice) {
      const m = marcadores[indice];
      if (m) mapa.setView(m.getLatLng(), mapa.getZoom(), { animate: false });
    },
  };
}
