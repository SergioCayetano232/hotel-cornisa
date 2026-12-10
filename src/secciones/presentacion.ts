import { foto, titularSencillo } from '../componentes/comunes.ts';

/** Dos fotos en paralelo: media columna en móvil; en escritorio, media de la columna de 6/11. */
const FOTOS_PRESENTACION = '(min-width: 80rem) 21rem, (min-width: 56rem) 26vw, calc(50vw - 1.75rem)';

export function presentacion(): string {
  return `
  <section class="seccion presentacion" id="hotel" aria-labelledby="presentacion-titulo">
    <div class="contenedor presentacion__rejilla">
      <div class="presentacion__texto">
        ${titularSencillo(2, 'presentacion-titulo', 'Un hotel pequeño en una calle tranquila.')}
        <p class="entradilla">Doce habitaciones en un edificio de 1902, entre el Palacio Real y la Plaza Mayor.</p>
        <p>Techos altos, suelos de madera y balcones a la calle. Lo hemos cambiado lo justo. El resto lo pone el barrio.</p>
      </div>
      <div class="presentacion__fotos">
        ${foto(
          {
            archivo: 'presentacion-escalera',
            alt: 'Escalera de madera tallada con barandilla torneada, iluminada por una vidriera',
          },
          { proporcion: '4-5', sizes: FOTOS_PRESENTACION },
        )}
        ${foto(
          {
            archivo: 'presentacion-salon',
            alt: 'Rincón de un salón con butaca tapizada, zócalo de madera, aplique encendido y un cuadro abstracto',
          },
          { proporcion: '4-5', sizes: FOTOS_PRESENTACION },
        )}
      </div>
    </div>
  </section>`;
}
