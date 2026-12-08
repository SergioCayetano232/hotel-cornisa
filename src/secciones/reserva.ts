import { aviso, titular } from '../componentes/comunes.ts';

/** De momento solo texto y aviso. El calendario llega en otro paso. */
export function reserva(): string {
  return `
  <section class="seccion reserva" id="reserva" aria-labelledby="reserva-titulo">
    <div class="contenedor reserva__contenido">
      ${titular(2, 'reserva-titulo', 'Aquí se reserva ', 'hablando', '.')}
      <p class="entradilla">Elija las fechas y la habitación. Nos llega su solicitud por WhatsApp o por email.</p>
      <p>Le contestamos en el día con la disponibilidad. No pedimos tarjeta ni cobramos nada por adelantado.</p>
      ${aviso()}
    </div>
  </section>`;
}
