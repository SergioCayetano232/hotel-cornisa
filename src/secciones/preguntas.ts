import { escapar, titularSencillo } from '../componentes/comunes.ts';
import { preguntas } from '../datos/contenido.ts';

export function seccionPreguntas(): string {
  return `
  <section class="seccion preguntas" id="preguntas" aria-labelledby="preguntas-titulo">
    <div class="contenedor">
      ${titularSencillo(2, 'preguntas-titulo', 'Lo que suelen preguntar.')}
      <div class="acordeon">
        ${preguntas
          .map(
            (p) => `
          <details>
            <summary>${escapar(p.pregunta)}</summary>
            <p>${escapar(p.respuesta)}</p>
          </details>`,
          )
          .join('')}
      </div>
    </div>
  </section>`;
}
