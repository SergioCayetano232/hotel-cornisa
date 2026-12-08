/*
 * Diálogo a pantalla completa del visor 3D. Es ligero: three y la escena
 * solo se descargan al abrirlo (import dinámico de escena.ts).
 */
import type { Visor } from './escena.ts';

const DESCRIPCION =
  'Planta de 4,0 por 5,5 metros, sin techo, vista desde arriba. En la pared de la fachada, ' +
  'la puerta doble del balcón, con dos butacas y una mesita delante. En el centro, la cama de ' +
  '1,60 por 2,00 metros con el cabecero contra una pared larga y un banco a los pies. Contra la ' +
  'otra pared larga, un escritorio con su silla. En la pared de enfrente, la puerta de entrada ' +
  'en una esquina y el baño, de 1,6 por 2,2 metros, en la otra.';

let dialogo: HTMLDialogElement | null = null;
let visor: Visor | null = null;
let origen: HTMLElement | null = null;
/** Cada apertura tiene un número: si se cierra antes de cargar, la carga se descarta. */
let apertura = 0;

function hayWebGL(): boolean {
  try {
    const lienzo = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (lienzo.getContext('webgl2') || lienzo.getContext('webgl')));
  } catch {
    return false;
  }
}

function crearDialogo(): HTMLDialogElement {
  const d = document.createElement('dialog');
  d.className = 'visor';
  d.id = 'visor-balcon';
  d.setAttribute('role', 'dialog');
  d.setAttribute('aria-modal', 'true');
  d.setAttribute('aria-labelledby', 'visor-titulo');
  d.setAttribute('aria-describedby', 'visor-descripcion');
  d.innerHTML = `
    <div class="visor__cabecera">
      <div>
        <h2 class="visor__titulo" id="visor-titulo">Habitación Balcón en 3D</h2>
        <p class="visor__ayuda">Arrastre para girar. Rueda del ratón o pellizco para acercar.</p>
      </div>
      <button class="boton visor__cerrar" type="button">Cerrar</button>
    </div>
    <p class="visualmente-oculto" id="visor-descripcion">${DESCRIPCION}</p>
    <div class="visor__lienzo"></div>`;

  d.querySelector('.visor__cerrar')?.addEventListener('click', cerrarVisor);

  // Escape: se cierra con nuestra función para liberar la escena
  d.addEventListener('cancel', (e) => {
    e.preventDefault();
    cerrarVisor();
  });

  // Foco atrapado dentro del diálogo
  d.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const enfocables = Array.from(d.querySelectorAll<HTMLElement>('button, [tabindex="0"]')).filter(
      (el) => !el.hidden && el.offsetParent !== null,
    );
    if (!enfocables.length) return;
    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];
    if (e.shiftKey && document.activeElement === primero) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero.focus();
    }
  });

  document.body.append(d);
  return d;
}

function mostrarEstado(lienzo: HTMLElement, texto: string): void {
  lienzo.innerHTML = `<p class="visor__estado" role="status">${texto}</p>`;
}

export function abrirVisor(boton: HTMLElement): void {
  dialogo ??= crearDialogo();
  if (dialogo.open) return;
  origen = boton;

  const lienzo = dialogo.querySelector<HTMLElement>('.visor__lienzo');
  if (!lienzo) return;

  document.documentElement.classList.add('visor-abierto');
  dialogo.showModal();
  dialogo.querySelector<HTMLElement>('.visor__cerrar')?.focus();

  if (!hayWebGL()) {
    mostrarEstado(
      lienzo,
      'Su navegador no puede mostrar gráficos 3D (WebGL). La distribución de la habitación se describe en el texto de la ficha.',
    );
    return;
  }

  mostrarEstado(lienzo, 'Cargando el visor…');
  const esta = ++apertura;
  import('./escena.ts')
    .then(({ crearVisor }) => {
      if (esta !== apertura || !dialogo?.open) return;
      lienzo.replaceChildren();
      visor = crearVisor(lienzo);
    })
    .catch(() => {
      if (esta === apertura) mostrarEstado(lienzo, 'No se ha podido cargar el visor 3D.');
    });
}

export function cerrarVisor(): void {
  if (!dialogo?.open) return;
  apertura++;
  visor?.destruir();
  visor = null;
  dialogo.querySelector('.visor__lienzo')?.replaceChildren();
  dialogo.close();
  document.documentElement.classList.remove('visor-abierto');
  origen?.focus();
  origen = null;
}
