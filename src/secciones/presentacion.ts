import { hueco, titular } from '../componentes/comunes.ts';

export function presentacion(): string {
  return `
  <section class="seccion presentacion" id="hotel" aria-labelledby="presentacion-titulo">
    <div class="contenedor presentacion__rejilla">
      <div class="presentacion__texto">
        ${titular(2, 'presentacion-titulo', 'Un hotel pequeño en una calle ', 'tranquila', '.')}
        <p class="entradilla">Doce habitaciones en un edificio de 1902, entre el Palacio Real y la Plaza Mayor.</p>
        <p>Techos altos, suelos de madera y balcones a la calle. Lo hemos cambiado lo justo. El resto lo pone el barrio.</p>
      </div>
      <div class="presentacion__fotos">
        ${hueco({ etiqueta: 'escalera', alt: 'Escalera de madera con barandilla de hierro' }, '4-5')}
        ${hueco({ etiqueta: 'salón', alt: 'Salón de la planta baja con butacas y luz de tarde' }, '4-5')}
      </div>
    </div>
  </section>`;
}
