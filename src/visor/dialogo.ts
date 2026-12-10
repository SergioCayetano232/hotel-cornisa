/*
 * Diálogo a pantalla completa del visor 3D, uno por habitación. Es ligero: three y la escena
 * solo se descargan al abrirlo (import dinámico de escena.ts). El plano en SVG
 * sí va aquí: no usa three y sirve también si el navegador no tiene WebGL.
 */
import { escapar } from '../componentes/comunes.ts';
import { habitaciones } from '../datos/habitaciones.ts';
import type { EstadoVisor, Visor } from './escena.ts';
import { habitacionVisor } from './habitaciones/index.ts';
import type { HabitacionVisor } from './habitaciones/tipos.ts';
import { orientarCono, planoSVG, puntosEnPlano } from './plano.ts';

/** Aviso junto al botón de reservar. */
export const AVISO_RECREACION =
  'Recreación aproximada a partir de las medidas de la habitación. Muebles y acabados pueden variar.';

/** En escritorio el plano va siempre abierto en el panel; en móvil, en un desplegable. */
const ESCRITORIO = window.matchMedia('(min-width: 56rem)');

const AYUDA = {
  maqueta: 'Arrastre para girar. Rueda del ratón o pellizco para acercar.',
  recorrer: 'Arrastre o use las flechas para mirar alrededor.',
};
const ESTADO_MAQUETA = 'Vista de maqueta, desde fuera';

/** Los diálogos ya creados, por id de habitación, y el que está abierto o se abrió el último. */
const dialogos = new Map<string, HTMLDialogElement>();
let dialogo: HTMLDialogElement | null = null;
let habitacion: HabitacionVisor | null = null;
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

function crearDialogo(h: HabitacionVisor): HTMLDialogElement {
  const d = document.createElement('dialog');
  const id = `visor-${h.id}`;
  d.className = 'visor';
  d.id = id;
  d.setAttribute('role', 'dialog');
  d.setAttribute('aria-modal', 'true');
  d.setAttribute('aria-labelledby', `${id}-titulo`);
  d.setAttribute('aria-describedby', `${id}-descripcion`);
  const ficha = habitaciones.find((x) => x.id === h.id);
  const { ancho, alto } = h.vistaPlano;
  d.innerHTML = `
    <div class="visor__cabecera">
      <div>
        <h2 class="visor__titulo" id="${id}-titulo">Habitación ${escapar(h.nombre)} en 3D</h2>
        <p class="visor__ayuda">${AYUDA.maqueta}</p>
      </div>
      <button class="enlace visor__cerrar" type="button">Cerrar</button>
    </div>
    <p class="visualmente-oculto" id="${id}-descripcion">${h.descripcion}</p>
    <div class="visor__cuerpo">
      <div class="visor__principal">
        <div class="visor__barra" hidden>
          <div class="visor__modos" role="group" aria-label="Modo de vista">
            <button class="visor__opcion" type="button" data-modo="maqueta" aria-pressed="true">Maqueta</button>
            <button class="visor__opcion" type="button" data-modo="recorrer" aria-pressed="false">Recorrer</button>
          </div>
          <div class="visor__puntos" role="group" aria-label="Puntos de vista">
            ${h.puntosDeVista
              .map((p) => `<button class="visor__opcion" type="button" data-punto="${p.id}">${p.nombre}</button>`)
              .join('')}
          </div>
          <p class="visor__posicion" role="status">${ESTADO_MAQUETA}</p>
        </div>
        <div class="visor__lienzo"></div>
      </div>
      <div class="visor__panel">
        <details class="visor__desplegable">
          <summary class="enlace visor__ver-plano">Ver plano</summary>
          <div class="visor__plano" style="--proporcion-plano: ${Number((ancho / alto).toFixed(3))}">
            ${planoSVG(h, { id: `plano-${id}`, conCono: true })}
            <div class="visor__puntos-plano" hidden>${puntosEnPlano(h)}</div>
          </div>
          ${ficha ? `<p class="visor__texto">${escapar(ficha.descripcion)}</p>` : ''}
        </details>
        <div class="visor__acciones">
          <a class="boton visor__reservar" href="#reserva" data-habitacion="${h.id}" data-foco="calendario">Reservar esta habitación</a>
          <p class="aviso visor__aviso" role="note">${AVISO_RECREACION}</p>
        </div>
      </div>
    </div>`;

  d.querySelector('.visor__cerrar')?.addEventListener('click', cerrarVisor);

  // Modos y puntos de vista (en la fila y en el plano), y la reserva: un solo oyente
  d.addEventListener('click', (e) => {
    const objetivo = e.target as HTMLElement;
    // «Reservar esta habitación»: se cierra el visor y el enlace sigue su camino
    // hasta el oyente de la reserva, el mismo de «Consultar fechas»
    if (objetivo.closest('.visor__reservar')) {
      cerrarVisor();
      return;
    }
    const boton = objetivo.closest<HTMLButtonElement>('button[data-modo], button[data-punto]');
    if (!boton || !visor) return;
    if (boton.dataset.modo === 'maqueta') visor.maqueta();
    else if (boton.dataset.modo === 'recorrer') visor.recorrer();
    else if (boton.dataset.punto) visor.recorrer(boton.dataset.punto);
  });

  // En escritorio el plano está siempre abierto (su «Ver plano» no se muestra)
  const desplegable = d.querySelector<HTMLDetailsElement>('.visor__desplegable');
  const ajustarDesplegable = () => {
    if (desplegable && ESCRITORIO.matches) desplegable.open = true;
  };
  ESCRITORIO.addEventListener('change', ajustarDesplegable);
  ajustarDesplegable();

  // Escape: se cierra con nuestra función para liberar la escena
  d.addEventListener('cancel', (e) => {
    e.preventDefault();
    cerrarVisor();
  });

  // Foco atrapado dentro del diálogo
  d.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const enfocables = Array.from(d.querySelectorAll<HTMLElement>('button, a[href], summary, [tabindex="0"]')).filter(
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

/** Refleja el estado de la cámara en los botones, la ayuda y la línea de estado. */
function mostrarEstadoVisor(d: HTMLDialogElement, { modo, punto, enMovimiento }: EstadoVisor): void {
  // Atributos para pruebas y estilos: modo, punto y si la cámara se está moviendo
  d.dataset.modo = modo;
  d.dataset.punto = punto?.id ?? '';
  d.dataset.movimiento = enMovimiento ? 'si' : 'no';

  d.querySelectorAll<HTMLButtonElement>('[data-modo]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.modo === modo));
  });
  d.querySelectorAll<HTMLButtonElement>('[data-punto]').forEach((b) => {
    if (b.dataset.punto === punto?.id) b.setAttribute('aria-current', 'true');
    else b.removeAttribute('aria-current');
  });
  const ayuda = d.querySelector('.visor__ayuda');
  if (ayuda) ayuda.textContent = AYUDA[modo];

  // La línea de estado dice dónde está la cámara: se actualiza al llegar
  if (!enMovimiento) {
    const posicion = d.querySelector('.visor__posicion');
    if (posicion) posicion.textContent = punto?.estado ?? ESTADO_MAQUETA;
  }
}

export function abrirVisor(boton: HTMLElement): void {
  const h = habitacionVisor(boton.dataset.visor ?? '');
  if (!h || dialogo?.open) return;
  let d = dialogos.get(h.id);
  if (!d) {
    d = crearDialogo(h);
    dialogos.set(h.id, d);
  }
  dialogo = d;
  habitacion = h;
  origen = boton;

  const lienzo = dialogo.querySelector<HTMLElement>('.visor__lienzo');
  if (!lienzo) return;

  const desplegable = dialogo.querySelector<HTMLDetailsElement>('.visor__desplegable');
  if (desplegable) desplegable.open = ESCRITORIO.matches;

  document.documentElement.classList.add('visor-abierto');
  dialogo.showModal();
  dialogo.querySelector<HTMLElement>('.visor__cerrar')?.focus();

  if (!hayWebGL()) {
    mostrarEstado(
      lienzo,
      'Su navegador no puede mostrar gráficos 3D (WebGL). Puede consultar el plano de la habitación.',
    );
    return;
  }

  mostrarEstado(lienzo, 'Cargando el visor…');
  const esta = ++apertura;
  import('./escena.ts')
    .then(({ crearVisor }) => {
      const d = dialogo;
      const h = habitacion;
      if (esta !== apertura || !d?.open || !h) return;
      const plano = d.querySelector('.visor__plano');
      lienzo.replaceChildren();
      visor = crearVisor(lienzo, h, {
        alCambiar: (estado) => mostrarEstadoVisor(d, estado),
        alOrientar: (orientacion) => {
          if (plano) orientarCono(plano, orientacion);
        },
      });
      d.querySelector<HTMLElement>('.visor__barra')?.removeAttribute('hidden');
      d.querySelector<HTMLElement>('.visor__puntos-plano')?.removeAttribute('hidden');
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
  dialogo.querySelector<HTMLElement>('.visor__barra')?.setAttribute('hidden', '');
  dialogo.querySelector<HTMLElement>('.visor__puntos-plano')?.setAttribute('hidden', '');
  const plano = dialogo.querySelector('.visor__plano');
  if (plano) orientarCono(plano, null);
  dialogo.querySelectorAll('[aria-current]').forEach((b) => b.removeAttribute('aria-current'));
  const posicion = dialogo.querySelector('.visor__posicion');
  if (posicion) posicion.textContent = ESTADO_MAQUETA;
  dialogo.close();
  document.documentElement.classList.remove('visor-abierto');
  origen?.focus();
  origen = null;
}
