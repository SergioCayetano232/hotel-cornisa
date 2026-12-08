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

/** 'libre': sin proporción fija (cielo y fachada de la portada). */
export type Proporcion = '4-5' | '3-2' | '1-1' | 'mapa' | 'libre';

/**
 * Hueco en crema oscuro que ocupa el sitio de una foto (u otro contenido, como el mapa)
 * mientras no está el real. Mantiene la proporción de DESIGN.md y anuncia el alt previsto
 * a los lectores de pantalla. Con esFoto = false, la etiqueta no lleva «Foto:».
 */
export function hueco(
  contenido: Pick<Foto, 'etiqueta' | 'alt'>,
  proporcion: Proporcion,
  clase = '',
  esFoto = true,
): string {
  const etiqueta = esFoto ? `Foto: ${contenido.etiqueta}` : contenido.etiqueta;
  return `
    <div class="hueco hueco--${proporcion} ${clase}" role="img" aria-label="${escapar(contenido.alt)}">
      <span class="hueco__etiqueta" aria-hidden="true">${escapar(etiqueta)}</span>
    </div>`;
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
