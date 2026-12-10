import fotos from '../datos/fotos.json';
import type { Foto } from '../datos/tipos.ts';

const ENTIDADES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Escapa texto para insertarlo en HTML. */
export function escapar(texto: string | number): string {
  return String(texto).replace(/[&<>"']/g, (c) => ENTIDADES[c]);
}

/** querySelector que falla en voz alta si el marcado no está. */
export function buscar<T extends Element>(raiz: ParentNode, selector: string): T {
  const el = raiz.querySelector<T>(selector);
  if (!el) throw new Error(`No se encuentra ${selector}`);
  return el;
}

const formatoEuros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});

/** «160 €» */
export function euros(cantidad: number): string {
  return formatoEuros.format(cantidad);
}

/** «1 persona», «2 personas» */
export function personas(n: number): string {
  return n === 1 ? '1 persona' : `${n} personas`;
}

/** Proporción del marco de la foto (DESIGN.md, sección 5). */
export type Proporcion = '4-5' | '1-1';

export interface OpcionesFoto {
  /** Atributo sizes: qué ancho ocupa la foto en cada pantalla. */
  sizes: string;
  /** Proporción del marco; sin ella, la foto va con la suya (portada). */
  proporcion?: Proporcion;
  /** Clase del marco, o de la imagen si no hay marco. */
  clase?: string;
  /** En la portada: sin lazy. Con 'alta', además fetchpriority="high". */
  prioridad?: 'normal' | 'alta';
}

/** Ruta pública de una foto optimizada (public/fotos/, generada con npm run fotos). */
function ruta(archivo: string, ancho: number): string {
  return `${import.meta.env.BASE_URL}fotos/${archivo}-${ancho}.webp`;
}

/** Etiqueta img con srcset, sizes, width y height a partir de src/datos/fotos.json. */
export function imagen(f: Foto, o: OpcionesFoto): string {
  const datos = (fotos as Record<string, { anchos: number[]; ancho: number; alto: number }>)[f.archivo];
  if (!datos) throw new Error(`Falta la foto ${f.archivo}: ejecute npm run fotos`);
  const srcset = datos.anchos.map((a) => `${ruta(f.archivo, a)} ${a}w`).join(', ');
  // Fuera de la portada, carga diferida; la fachada, además, con prioridad alta
  const carga = !o.prioridad ? 'loading="lazy"' : o.prioridad === 'alta' ? 'fetchpriority="high"' : '';
  const encuadre = f.encuadre ? ` style="object-position: ${escapar(f.encuadre)}"` : '';
  const clase = o.proporcion ? 'foto__img' : (o.clase ?? '');
  return `<img class="${clase}" src="${ruta(f.archivo, datos.anchos[0])}" srcset="${srcset}" sizes="${o.sizes}"
    width="${datos.ancho}" height="${datos.alto}" alt="${escapar(f.alt)}" ${carga} decoding="async"${encuadre}>`;
}

/**
 * Foto encuadrada con margen sobre crema oscuro, con la proporción de su sitio
 * (DESIGN.md, sección 5). Mientras carga, el marco muestra el crema oscuro.
 */
export function foto(f: Foto, o: OpcionesFoto & { proporcion: Proporcion }): string {
  return `<div class="foto foto--${o.proporcion} ${o.clase ?? ''}">${imagen(f, o)}</div>`;
}

export const TEXTO_AVISO =
  'Precios y disponibilidad de ejemplo. Hotel Cornisa es un proyecto de portfolio: no es un hotel real y no se hace ninguna reserva ni ningún cobro.';

/** Aviso fijo de datos de ejemplo (DESIGN.md, sección 8). No se puede cerrar. */
export function aviso(oscuro = false): string {
  return `<p class="aviso${oscuro ? ' aviso--oscuro' : ''}" role="note">${escapar(TEXTO_AVISO)}</p>`;
}

/** Titular con una sola palabra en caligráfica. */
export function titular(
  nivel: 1 | 2,
  id: string,
  antes: string,
  palabra: string,
  despues = '',
  clase = '',
): string {
  return `<h${nivel} id="${id}" class="${clase}">${escapar(antes)}<span class="caligrafica">${escapar(palabra)}</span>${escapar(despues)}</h${nivel}>`;
}

/** Titular sin caligráfica: todo en Bodoni y de un solo color. */
export function titularSencillo(nivel: 2, id: string, texto: string): string {
  return `<h${nivel} id="${id}">${escapar(texto)}</h${nivel}>`;
}
