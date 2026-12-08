import { buscar } from '../componentes/comunes.ts';
import {
  aClave,
  deClave,
  diaSemana,
  diasDelMes,
  fechaLarga,
  inicioDeMes,
  mesesEntre,
  nombreMes,
  sumarDias,
  sumarMeses,
  type Clave,
} from './fechas.ts';

/**
 * pasado y ocupado: nunca se eligen.
 * solo-salida: su noche está ocupada pero la anterior no; vale como salida, no como llegada.
 * bloqueado: elegirlo como salida cruzaría noches ocupadas.
 */
export type EstadoDia = 'pasado' | 'ocupado' | 'solo-salida' | 'bloqueado' | 'libre';
export type MarcaDia = 'llegada' | 'salida' | 'estancia' | null;

export interface Dia {
  estado: EstadoDia;
  marca: MarcaDia;
  /** Si ahora mismo se puede pulsar para elegirlo. */
  elegible: boolean;
}

interface Opciones {
  /** Elemento con .calendario__meses y los botones [data-calendario]. */
  raiz: HTMLElement;
  hoy: Date;
  /** Meses que se pueden recorrer, contando el actual. */
  mesesMaximos: number;
  describir: (clave: Clave) => Dia;
  alElegir: (clave: Clave) => void;
}

export interface Calendario {
  /** Vuelve a pintar los días (tras cambiar la selección o la habitación). */
  actualizar(): void;
  /** Lleva el foco al día activo del calendario. */
  enfocar(): void;
}

const TEXTO_ESTADO: Record<EstadoDia, string> = {
  pasado: 'fecha pasada, no disponible',
  ocupado: 'ocupado',
  'solo-salida': 'solo salida: puede salir ese día, pero esa noche está ocupada',
  bloqueado: 'no disponible: la estancia cruzaría noches ocupadas',
  libre: 'disponible',
};

const TEXTO_MARCA: Record<Exclude<MarcaDia, null>, string> = {
  llegada: 'llegada elegida',
  salida: 'salida elegida',
  estancia: 'dentro de su estancia',
};

const DIAS_SEMANA = [
  ['L', 'lunes'],
  ['M', 'martes'],
  ['X', 'miércoles'],
  ['J', 'jueves'],
  ['V', 'viernes'],
  ['S', 'sábado'],
  ['D', 'domingo'],
];

/** Dos meses en escritorio y uno en móvil; mismo punto de corte que el resto de la página. */
const ESCRITORIO = '(min-width: 56rem)';

export function crearCalendario(o: Opciones): Calendario {
  const meses = buscar<HTMLElement>(o.raiz, '.calendario__meses');
  const anterior = buscar<HTMLButtonElement>(o.raiz, '[data-calendario="anterior"]');
  const siguiente = buscar<HTMLButtonElement>(o.raiz, '[data-calendario="siguiente"]');
  const anuncio = buscar<HTMLElement>(o.raiz, '[data-calendario="anuncio"]');

  const consulta = window.matchMedia(ESCRITORIO);
  const claveHoy = aClave(o.hoy);
  const primerMes = inicioDeMes(o.hoy);
  const ultimoMes = sumarMeses(primerMes, o.mesesMaximos - 1);
  const ultimoDia = sumarDias(sumarMeses(ultimoMes, 1), -1);

  /** Primer mes visible. */
  let vista = primerMes;
  /** Día que recibe el foco con Tab (tabindex roving). */
  let foco: Clave = claveHoy;

  const visibles = () => (consulta.matches ? 2 : 1);
  const ultimoVisible = () => sumarMeses(vista, visibles() - 1);
  const estaVisible = (clave: Clave) => {
    const d = mesesEntre(vista, deClave(clave));
    return d >= 0 && d < visibles();
  };

  function htmlDia(fecha: Date): string {
    const clave = aClave(fecha);
    const { estado, marca, elegible } = o.describir(clave);
    const clases = ['dia', `dia--${estado}`];
    if (marca) clases.push(`dia--${marca}`);

    const partes = [fechaLarga(clave)];
    if (clave === claveHoy) partes.push('hoy');
    partes.push(marca ? TEXTO_MARCA[marca] : TEXTO_ESTADO[estado]);

    return `<button type="button" class="${clases.join(' ')}" data-fecha="${clave}"
      tabindex="${clave === foco ? 0 : -1}" aria-label="${partes.join(', ')}"
      ${elegible ? '' : 'aria-disabled="true"'}
      ${clave === claveHoy ? 'aria-current="date"' : ''}>${fecha.getDate()}</button>`;
  }

  function htmlMes(mes: Date): string {
    const id = `mes-${aClave(mes).slice(0, 7)}`;
    const huecoInicial = diaSemana(mes);
    const total = diasDelMes(mes);
    const celdas: string[] = Array.from({ length: huecoInicial }, () => '<td></td>');
    for (let d = 1; d <= total; d++) {
      celdas.push(`<td>${htmlDia(new Date(mes.getFullYear(), mes.getMonth(), d))}</td>`);
    }
    while (celdas.length % 7) celdas.push('<td></td>');

    const filas: string[] = [];
    for (let i = 0; i < celdas.length; i += 7) filas.push(`<tr>${celdas.slice(i, i + 7).join('')}</tr>`);

    return `
      <div class="calendario__mes">
        <h4 class="calendario__titulo" id="${id}">${nombreMes(mes)}</h4>
        <table role="grid" aria-labelledby="${id}">
          <thead><tr>${DIAS_SEMANA.map(([c, l]) => `<th scope="col" abbr="${l}">${c}</th>`).join('')}</tr></thead>
          <tbody>${filas.join('')}</tbody>
        </table>
      </div>`;
  }

  function pintar(enfocar: boolean): void {
    // La vista nunca sale del intervalo permitido
    const vistaMaxima = sumarMeses(ultimoMes, -(visibles() - 1));
    if (vista > vistaMaxima) vista = vistaMaxima;
    if (vista < primerMes) vista = primerMes;

    // Si el día con foco quedó fuera, pasa al primero visible (o a hoy)
    if (!estaVisible(foco)) foco = estaVisible(claveHoy) ? claveHoy : aClave(vista);

    const mesesVisibles = Array.from({ length: visibles() }, (_, i) => sumarMeses(vista, i));
    meses.innerHTML = mesesVisibles.map(htmlMes).join('');

    anterior.disabled = vista <= primerMes;
    siguiente.disabled = ultimoVisible() >= ultimoMes;

    const texto = mesesVisibles.map(nombreMes).join(' y ');
    if (anuncio.textContent !== texto) anuncio.textContent = texto;

    if (enfocar) meses.querySelector<HTMLButtonElement>(`[data-fecha="${foco}"]`)?.focus();
  }

  const focoDentro = () => meses.contains(document.activeElement);

  anterior.addEventListener('click', () => {
    vista = sumarMeses(vista, -1);
    pintar(false);
  });

  siguiente.addEventListener('click', () => {
    vista = sumarMeses(vista, 1);
    pintar(false);
  });

  meses.addEventListener('click', (e) => {
    const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-fecha]');
    if (!boton?.dataset.fecha) return;
    foco = boton.dataset.fecha;
    o.alElegir(foco);
  });

  meses.addEventListener('keydown', (e) => {
    const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-fecha]');
    if (!boton?.dataset.fecha) return;
    const actual = deClave(boton.dataset.fecha);

    let nueva: Date;
    switch (e.key) {
      case 'ArrowLeft':
        nueva = sumarDias(actual, -1);
        break;
      case 'ArrowRight':
        nueva = sumarDias(actual, 1);
        break;
      case 'ArrowUp':
        nueva = sumarDias(actual, -7);
        break;
      case 'ArrowDown':
        nueva = sumarDias(actual, 7);
        break;
      case 'Home':
        nueva = sumarDias(actual, -diaSemana(actual));
        break;
      case 'End':
        nueva = sumarDias(actual, 6 - diaSemana(actual));
        break;
      case 'PageUp':
      case 'PageDown': {
        const mes = sumarMeses(actual, e.key === 'PageUp' ? -1 : 1);
        nueva = new Date(mes.getFullYear(), mes.getMonth(), Math.min(actual.getDate(), diasDelMes(mes)));
        break;
      }
      default:
        return;
    }
    e.preventDefault();

    if (nueva < primerMes) nueva = primerMes;
    if (nueva > ultimoDia) nueva = ultimoDia;
    foco = aClave(nueva);

    // Si el día nuevo no está a la vista, se mueven los meses
    const mesNuevo = inicioDeMes(nueva);
    if (mesNuevo < vista) vista = mesNuevo;
    else if (mesNuevo > ultimoVisible()) vista = sumarMeses(mesNuevo, -(visibles() - 1));

    pintar(true);
  });

  consulta.addEventListener('change', () => pintar(focoDentro()));

  pintar(false);

  return {
    actualizar: () => pintar(focoDentro()),
    enfocar: () => meses.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus({ preventScroll: true }),
  };
}
