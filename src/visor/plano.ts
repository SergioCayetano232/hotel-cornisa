/*
 * Plano de la planta de una habitación en SVG, generado a partir de sus
 * medidas (src/visor/habitaciones/): salen de un solo sitio. No usa three, así
 * que puede ir en la página (ficha de la habitación) y en el diálogo del visor.
 *
 * Unidades del SVG: metros, con los mismos ejes que la escena (x a la derecha,
 * z hacia abajo: la fachada arriba y la entrada abajo).
 */
import {
  GROSOR_MURO,
  GROSOR_TABIQUE,
  huecosDe,
  huellaBancoMirador,
  sueloExterior,
  type HabitacionVisor,
  type Hueco,
  type Lado,
  type Mueble,
  type Puerta,
  type Rect,
} from './habitaciones/tipos.ts';

const G = GROSOR_MURO;
const T = GROSOR_TABIQUE;

/** Posición de un punto de la planta en el plano, en % del ancho y del alto. */
export function posicionEnPlano(
  h: HabitacionVisor,
  x: number,
  z: number,
): { izquierda: number; arriba: number } {
  const vista = h.vistaPlano;
  return {
    izquierda: ((x - vista.x) / vista.ancho) * 100,
    arriba: ((z - vista.z) / vista.alto) * 100,
  };
}

const n = (v: number) => Number(v.toFixed(3));

function rect(r: Rect, clase: string, radio = 0): string {
  const esquinas = radio ? ` rx="${n(radio)}"` : '';
  return `<rect class="${clase}" x="${n(r.x)}" y="${n(r.z)}" width="${n(r.ancho)}" height="${n(r.fondo)}"${esquinas}/>`;
}

/** Tira paralela al lado indicado, a «desde» metros de él y de «grosor» de ancho. */
function tira(h: Rect, lado: Lado, desde: number, grosor: number): Rect {
  switch (lado) {
    case 'x-':
      return { x: h.x + desde, z: h.z, ancho: grosor, fondo: h.fondo };
    case 'x+':
      return { x: h.x + h.ancho - desde - grosor, z: h.z, ancho: grosor, fondo: h.fondo };
    case 'z-':
      return { x: h.x, z: h.z + desde, ancho: h.ancho, fondo: grosor };
    case 'z+':
      return { x: h.x, z: h.z + h.fondo - desde - grosor, ancho: h.ancho, fondo: grosor };
  }
}

const OPUESTO: Record<Lado, Lado> = { 'x-': 'x+', 'x+': 'x-', 'z-': 'z+', 'z+': 'z-' };

/** Un lado perpendicular al dado: los brazos del sofá van en los dos perpendiculares al respaldo. */
function giro(lado: Lado): Lado {
  return lado[0] === 'x' ? 'z-' : 'x-';
}

function encoger(r: Rect, margen: number): Rect {
  return { x: r.x + margen, z: r.z + margen, ancho: r.ancho - 2 * margen, fondo: r.fondo - 2 * margen };
}

function circulo(cx: number, cz: number, radio: number, clase: string): string {
  return `<circle class="${clase}" cx="${n(cx)}" cy="${n(cz)}" r="${n(radio)}"/>`;
}

function mueble(m: Mueble): string {
  const h = m.huella;
  const lado = m.respaldo ?? 'x+';
  const cx = h.x + h.ancho / 2;
  const cz = h.z + h.fondo / 2;
  switch (m.tipo) {
    case 'cama':
      return [
        rect(h, 'plano__mueble'),
        rect(tira(h, OPUESTO[lado], 0.12, 0.4), 'plano__acento'), // manta a los pies
        rect(encoger(tira(h, lado, 0.13, 0.35), 0.06), 'plano__detalle'), // almohadas
        rect(tira(h, lado, 0, 0.08), 'plano__oscuro'), // cabecero
      ].join('');
    case 'butaca':
      return rect(h, 'plano__acento') + rect(tira(h, lado, 0, 0.15), 'plano__acento-oscuro');
    case 'sofa': {
      // Respaldo y brazos más oscuros
      const brazos = [giro(lado), OPUESTO[giro(lado)]].map((b) => rect(tira(h, b, 0, 0.16), 'plano__acento-oscuro'));
      return rect(h, 'plano__acento') + rect(tira(h, lado, 0, 0.2), 'plano__acento-oscuro') + brazos.join('');
    }
    case 'armario': {
      // Las dos puertas: una línea a lo largo del frente, separada de él
      const frente = tira(h, OPUESTO[lado], 0.08, 0);
      return (
        rect(h, 'plano__mueble') +
        `<path class="plano__linea" d="M${n(frente.x)} ${n(frente.z)}L${n(frente.x + frente.ancho)} ${n(frente.z + frente.fondo)}"/>`
      );
    }
    case 'tumbona':
      return rect(h, 'plano__mueble') + rect(encoger(tira(h, lado, 0, 0.5), 0.03), 'plano__detalle');
    case 'banera':
      return rect(h, 'plano__mueble') + rect(encoger(h, 0.07), 'plano__detalle', Math.min(h.ancho, h.fondo) / 3);
    case 'silla':
      return rect(h, 'plano__mueble') + rect(tira(h, lado, 0, 0.05), 'plano__oscuro');
    case 'mesita':
      return circulo(cx, cz, Math.min(h.ancho, h.fondo) / 2, 'plano__oscuro');
    case 'lavabo':
      return rect(h, 'plano__mueble') + circulo(cx, cz, 0.16, 'plano__detalle');
    case 'inodoro': {
      const cisterna = tira(h, lado, 0, 0.18);
      const resto = tira(h, OPUESTO[lado], 0, (lado[0] === 'x' ? h.ancho : h.fondo) - 0.18);
      const radio = Math.min(resto.ancho, resto.fondo) / 2;
      return rect(cisterna, 'plano__mueble') + circulo(resto.x + resto.ancho / 2, resto.z + resto.fondo / 2, radio, 'plano__mueble');
    }
    case 'ducha':
      return (
        rect(h, 'plano__mueble') +
        `<path class="plano__linea" d="M${n(h.x)} ${n(h.z)}L${n(h.x + h.ancho)} ${n(h.z + h.fondo)}M${n(h.x + h.ancho)} ${n(h.z)}L${n(h.x)} ${n(h.z + h.fondo)}"/>`
      );
    default:
      return rect(h, 'plano__mueble');
  }
}

/* ---------- Muros y puertas ---------- */

/** Tramos de muro (como rectángulos) a lo largo de un eje, dejando los huecos de las puertas. */
function tramos(eje: 'x' | 'z', desde: number, hasta: number, fijo: number, grosor: number, huecos: Hueco[]): string {
  const partes: string[] = [];
  const tramo = (a: number, b: number) => {
    if (b - a <= 0) return;
    const r: Rect = eje === 'x' ? { x: a, z: fijo, ancho: b - a, fondo: grosor } : { x: fijo, z: a, ancho: grosor, fondo: b - a };
    partes.push(rect(r, 'plano__muro'));
  };
  let cursor = desde;
  for (const h of [...huecos].sort((a, b) => a.desde - b.desde)) {
    tramo(cursor, h.desde);
    cursor = h.hasta;
  }
  tramo(cursor, hasta);
  return partes.join('');
}

/** Hoja abierta 90° y el arco que barre al cerrarse. */
function hoja(bx: number, bz: number, cerradaX: number, cerradaZ: number, abiertaX: number, abiertaZ: number, radio: number): string {
  const anguloAbierta = Math.atan2(abiertaZ - bz, abiertaX - bx);
  const anguloCerrada = Math.atan2(cerradaZ - bz, cerradaX - bx);
  let giro = anguloCerrada - anguloAbierta;
  if (giro > Math.PI) giro -= 2 * Math.PI;
  if (giro < -Math.PI) giro += 2 * Math.PI;
  const sentido = giro > 0 ? 1 : 0;
  return (
    `<path class="plano__hoja" d="M${n(bx)} ${n(bz)}L${n(abiertaX)} ${n(abiertaZ)}"/>` +
    `<path class="plano__giro" d="M${n(abiertaX)} ${n(abiertaZ)}A${n(radio)} ${n(radio)} 0 0 ${sentido} ${n(cerradaX)} ${n(cerradaZ)}"/>`
  );
}

function puerta(h: HabitacionVisor, p: Puerta): string {
  // Cara de la pared desde la que abre la hoja y hacia dónde abre
  const cara = { fachada: 0, entrada: h.planta.fondo, 'tabique-bano': h.bano.x + h.bano.ancho }[p.pared];
  const sentido = { fachada: 1, entrada: -1, 'tabique-bano': -1 }[p.pared];
  const enX = p.pared !== 'tabique-bano';
  const punto = (a: number, fuera: number) => (enX ? [a, cara + sentido * fuera] : [cara + sentido * fuera, a]);

  const ancho = (p.hasta - p.desde) / p.hojas;
  const bisagras = p.hojas === 2 ? [p.desde, p.hasta] : [p.bisagra === 'hasta' ? p.hasta : p.desde];
  return bisagras
    .map((b) => {
      const cerrada = b === p.desde ? b + ancho : b - ancho;
      const [bx, bz] = punto(b, 0);
      const [cx, cz] = punto(cerrada, 0);
      const [ax, az] = punto(b, ancho);
      return hoja(bx, bz, cx, cz, ax, az, ancho);
    })
    .join('');
}

/* ---------- Cotas ---------- */

function cota(x1: number, z1: number, x2: number, z2: number, texto: string, vertical: boolean): string {
  const marca = 0.08;
  const tics = vertical
    ? `M${n(x1 - marca)} ${n(z1)}H${n(x1 + marca)}M${n(x2 - marca)} ${n(z2)}H${n(x2 + marca)}`
    : `M${n(x1)} ${n(z1 - marca)}V${n(z1 + marca)}M${n(x2)} ${n(z2 - marca)}V${n(z2 + marca)}`;
  const mx = (x1 + x2) / 2;
  const mz = (z1 + z2) / 2;
  const etiqueta = vertical
    ? `<text class="plano__cota-texto" x="${n(mx - 0.12)}" y="${n(mz)}" transform="rotate(-90 ${n(mx - 0.12)} ${n(mz)})">${texto}</text>`
    : `<text class="plano__cota-texto" x="${n(mx)}" y="${n(mz + 0.28)}">${texto}</text>`;
  return `<g class="plano__cota"><path class="plano__linea" d="M${n(x1)} ${n(z1)}L${n(x2)} ${n(z2)}${tics}"/>${etiqueta}</g>`;
}

const metros = (v: number) => `${v.toFixed(1).replace('.', ',')} m`;

/* ---------- Plano ---------- */

export interface OpcionesPlano {
  /** Prefijo único para los id del SVG (puede haber dos planos en la página). */
  id: string;
  /** Si lleva el cono de la cámara del visor. */
  conCono?: boolean;
}

export function planoSVG(h: HabitacionVisor, { id, conCono = false }: OpcionesPlano): string {
  const { planta, bano, puertas, muebles, sanitarios, vistaPlano: vista } = h;
  const { ancho, fondo } = planta;
  const en = (pared: Puerta['pared']) => huecosDe(h, pared);
  const { debajo, encima, banco } = exterior(h);

  return `
  <svg class="plano" viewBox="${vista.x} ${vista.z} ${vista.ancho} ${vista.alto}" role="img"
    aria-labelledby="${id}-titulo ${id}-desc" xmlns="http://www.w3.org/2000/svg">
    <title id="${id}-titulo">Plano de la habitación ${h.nombre}, de ${metros(ancho)} por ${metros(fondo)}</title>
    <desc id="${id}-desc">${h.descripcion}</desc>
    ${debajo}
    ${rect({ x: 0, z: 0, ancho, fondo }, 'plano__suelo')}
    ${rect(bano, 'plano__suelo-bano')}
    ${muebles.map(mueble).join('')}${banco}
    ${sanitarios.map(mueble).join('')}
    ${tramos('z', -G, fondo + G, -G, G, [])}
    ${tramos('z', -G, fondo + G, ancho, G, [])}
    ${tramos('x', 0, ancho, -G, G, en('fachada'))}${encima}
    ${tramos('x', 0, ancho, fondo, G, en('entrada'))}
    ${tramos('x', bano.x, bano.x + bano.ancho + T, bano.z - T, T, [])}
    ${tramos('z', bano.z, bano.z + bano.fondo, bano.x + bano.ancho, T, en('tabique-bano'))}
    ${puertas.map((p) => puerta(h, p)).join('')}
    ${cota(0, fondo + G + 0.35, ancho, fondo + G + 0.35, metros(ancho), false)}
    ${cota(-G - 0.4, 0, -G - 0.4, fondo, metros(fondo), true)}
    ${
      conCono
        ? `<g class="plano__cono" visibility="hidden"><path d="M0 0L0.9 -0.42A1 1 0 0 1 0.9 0.42Z"/><circle r="0.09"/></g>`
        : ''
    }
  </svg>`;
}

/**
 * Lo que sobresale de la fachada. Balcón: losa y barandilla, debajo de todo. Terraza: igual,
 * con sus muebles encima de la losa.
 * Mirador: el suelo de la caja debajo, el banco con los muebles y, encima de
 * los muros, los vidrios (dos líneas, por fuera y por dentro de los marcos).
 */
function exterior(h: HabitacionVisor): { debajo: string; encima: string; banco: string } {
  const e = h.exterior;
  if (e.tipo === 'balcon' || e.tipo === 'terraza') {
    const losa = sueloExterior(e);
    const barandilla = `M${n(losa.x)} ${n(-G)}V${n(losa.z)}H${n(losa.x + losa.ancho)}V${n(-G)}`;
    const muebles = e.tipo === 'terraza' ? e.muebles.map(mueble).join('') : '';
    return {
      debajo: `${rect(losa, 'plano__exterior')}${muebles}
    <path class="plano__barandilla" d="${barandilla}"/>`,
      encima: '',
      banco: '',
    };
  }
  const frente = -G - e.fondo;
  const caja: Rect = { x: e.desde, z: frente, ancho: e.hasta - e.desde, fondo: e.fondo + G };
  const contorno = (m: number) =>
    `M${n(e.desde + m)} ${n(-G)}V${n(frente + m)}H${n(e.hasta - m)}V${n(-G)}`;
  return {
    debajo: rect(caja, 'plano__suelo'),
    encima: `<path class="plano__vidrio" d="${contorno(0)}${contorno(e.marco)}"/>`,
    banco: rect(huellaBancoMirador(e), 'plano__mueble'),
  };
}

/** Botones de los puntos de vista, colocados encima del plano. */
export function puntosEnPlano(h: HabitacionVisor): string {
  return `
  <div class="plano__puntos" role="group" aria-label="Puntos de vista en el plano">
    ${h.puntosDeVista
      .map((p) => {
        const { izquierda, arriba } = posicionEnPlano(h, p.posicion.x, p.posicion.z);
        return `<button class="plano__punto" type="button" data-punto="${p.id}"
          style="left: ${n(izquierda)}%; top: ${n(arriba)}%"><span class="plano__marca" aria-hidden="true"></span><span class="plano__nombre">${p.nombre}</span></button>`;
      })
      .join('')}
  </div>`;
}

/** Coloca el cono de la cámara (x, z en metros; ángulo en grados, 0 = hacia +x), o lo oculta. */
export function orientarCono(plano: Element, vista: { x: number; z: number; angulo: number } | null): void {
  const cono = plano.querySelector('.plano__cono');
  if (!cono) return;
  if (!vista) {
    cono.setAttribute('visibility', 'hidden');
    return;
  }
  cono.setAttribute('visibility', 'visible');
  cono.setAttribute('transform', `translate(${n(vista.x)} ${n(vista.z)}) rotate(${n(vista.angulo)})`);
}
