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

/** 'libre': sin proporción fija (cielo y fachada de la portada). */
export type Proporcion = '4-5' | '3-2' | '1-1' | 'mapa' | 'libre';

/**
 * Hueco en crema oscuro que ocupa el sitio de una foto mientras no está la real.
 * Mantiene la proporción de DESIGN.md y anuncia el alt previsto a los lectores de pantalla.
 */
export function hueco(foto: Pick<Foto, 'etiqueta' | 'alt'>, proporcion: Proporcion, clase = ''): string {
  return `
    <div class="hueco hueco--${proporcion} ${clase}" role="img" aria-label="${escapar(foto.alt)}">
      <span class="hueco__etiqueta" aria-hidden="true">Foto: ${escapar(foto.etiqueta)}</span>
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
