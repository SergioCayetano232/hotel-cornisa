import { escapar, euros, foto, personas, titularSencillo } from '../componentes/comunes.ts';
import { habitaciones } from '../datos/habitaciones.ts';
import type { Habitacion } from '../datos/tipos.ts';
import { abrirVisor } from '../visor/dialogo.ts';
import { habitacionVisor } from '../visor/habitaciones/index.ts';
import { planoSVG } from '../visor/plano.ts';

function pestana(h: Habitacion, i: number): string {
  const activa = i === 0;
  return `
    <button class="pestana" type="button" role="tab" id="pestana-${h.id}"
      aria-selected="${activa}" aria-controls="panel-${h.id}" tabindex="${activa ? 0 : -1}">
      ${escapar(h.nombre)}
    </button>`;
}

/** Columna de 5/11 en escritorio; a todo el ancho en móvil. */
const FOTOS_GALERIA = '(min-width: 80rem) 36rem, (min-width: 56rem) 42vw, calc(100vw - 2.5rem)';

function galeria(h: Habitacion): string {
  const total = h.fotos.length;
  return `
    <div class="galeria" id="galeria-${h.id}" role="group" aria-roledescription="galería" aria-label="Galería de ${escapar(h.nombre)}">
      ${h.fotos
        .map(
          (f, i) =>
            `<div class="galeria__foto" ${i === 0 ? '' : 'hidden'}>${foto(f, { proporcion: '4-5', sizes: FOTOS_GALERIA })}</div>`,
        )
        .join('')}
      <div class="galeria__controles">
        <button class="enlace" type="button" data-galeria="anterior" aria-controls="galeria-${h.id}">Anterior</button>
        <p class="galeria__contador" aria-live="polite">Foto 1 de ${total}</p>
        <button class="enlace" type="button" data-galeria="siguiente" aria-controls="galeria-${h.id}">Siguiente</button>
      </div>
    </div>`;
}

function panel(h: Habitacion, i: number): string {
  // Solo las habitaciones con medidas (src/visor/habitaciones/) tienen plano y visor 3D.
  // «Ver en 3D» va encima del plano: así queda a la misma altura en todas las fichas,
  // aunque sus planos midan distinto
  const medidas = h.visor3d ? habitacionVisor(h.id) : undefined;
  return `
    <div class="panel" role="tabpanel" id="panel-${h.id}" aria-labelledby="pestana-${h.id}" ${i === 0 ? '' : 'hidden'}>
      <div class="panel__galeria">${galeria(h)}</div>
      <div class="panel__info">
        <h3>${escapar(h.nombre)}</h3>
        <dl class="datos">
          <div><dt>Superficie</dt><dd>${h.metros} m²</dd></div>
          <div><dt>Capacidad</dt><dd>${personas(h.capacidad)}</dd></div>
          <div><dt>Por noche</dt><dd>${euros(h.precioNoche)}</dd></div>
        </dl>
        <p>${escapar(h.descripcion)}</p>
        <a class="boton" href="#reserva" data-habitacion="${h.id}">Consultar fechas</a>
        ${
          medidas
            ? `<button class="enlace panel__visor" type="button" data-visor="${h.id}" aria-haspopup="dialog">Ver en 3D</button>
        <figure class="panel__plano">${planoSVG(medidas, { id: `plano-${h.id}` })}</figure>`
            : ''
        }
      </div>
    </div>`;
}

export function seccionHabitaciones(): string {
  return `
  <section class="seccion habitaciones" id="habitaciones" aria-labelledby="habitaciones-titulo">
    <div class="contenedor">
      ${titularSencillo(2, 'habitaciones-titulo', 'Tres tipos de habitación. Ninguna igual.')}
      <div class="pestanas" role="tablist" aria-label="Tipos de habitación">
        ${habitaciones.map(pestana).join('')}
      </div>
      ${habitaciones.map(panel).join('')}
    </div>
  </section>`;
}

function iniciarPestanas(lista: HTMLElement): void {
  const pestanas = Array.from(lista.querySelectorAll<HTMLButtonElement>('[role="tab"]'));

  const activar = (indice: number, enfocar: boolean) => {
    pestanas.forEach((p, i) => {
      const activa = i === indice;
      p.setAttribute('aria-selected', String(activa));
      p.tabIndex = activa ? 0 : -1;
      const panel = document.getElementById(p.getAttribute('aria-controls') ?? '');
      if (panel) panel.hidden = !activa;
    });
    if (enfocar) pestanas[indice].focus();
  };

  pestanas.forEach((p, i) => p.addEventListener('click', () => activar(i, false)));

  lista.addEventListener('keydown', (e) => {
    const actual = pestanas.indexOf(document.activeElement as HTMLButtonElement);
    if (actual === -1) return;
    const ultimo = pestanas.length - 1;
    let destino: number;
    switch (e.key) {
      case 'ArrowRight':
        destino = actual === ultimo ? 0 : actual + 1;
        break;
      case 'ArrowLeft':
        destino = actual === 0 ? ultimo : actual - 1;
        break;
      case 'Home':
        destino = 0;
        break;
      case 'End':
        destino = ultimo;
        break;
      default:
        return;
    }
    e.preventDefault();
    activar(destino, true);
  });
}

function iniciarGaleria(galeria: HTMLElement): void {
  const fotos = Array.from(galeria.querySelectorAll<HTMLElement>('.galeria__foto'));
  const contador = galeria.querySelector<HTMLElement>('.galeria__contador');
  let actual = 0;

  const mostrar = (indice: number) => {
    actual = (indice + fotos.length) % fotos.length;
    fotos.forEach((f, i) => (f.hidden = i !== actual));
    if (contador) contador.textContent = `Foto ${actual + 1} de ${fotos.length}`;
  };

  galeria.addEventListener('click', (e) => {
    const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-galeria]');
    if (!boton) return;
    mostrar(boton.dataset.galeria === 'siguiente' ? actual + 1 : actual - 1);
  });
}

export function iniciarHabitaciones(): void {
  const lista = document.querySelector<HTMLElement>('.habitaciones [role="tablist"]');
  if (lista) iniciarPestanas(lista);
  document.querySelectorAll<HTMLElement>('.galeria').forEach(iniciarGaleria);

  // «Ver en 3D»: el diálogo es ligero; three se descarga al abrirlo
  document.querySelectorAll<HTMLButtonElement>('[data-visor]').forEach((boton) => {
    boton.addEventListener('click', () => abrirVisor(boton));
  });
}
