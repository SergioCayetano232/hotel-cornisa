import { aviso, buscar, escapar, euros, personas, titular } from '../componentes/comunes.ts';
import { habitaciones } from '../datos/habitaciones.ts';
import { ocupacion } from '../datos/ocupacion.ts';
import type { Habitacion } from '../datos/tipos.ts';
import { crearCalendario, type Dia } from '../reserva/calendario.ts';
import { diasOcupados, esRangoLibre, esSoloSalida, primerOcupadoTras } from '../reserva/disponibilidad.ts';
import { aClave, fechaMedia, inicioDelDia, type Clave } from '../reserva/fechas.ts';
import {
  asunto,
  enlaceMailto,
  mensaje,
  noches,
  total,
  validarContacto,
  type Contacto,
  type Solicitud,
} from '../reserva/solicitud.ts';

const CAMPOS: { id: keyof Contacto; etiqueta: string; tipo: string; autocompletar: string }[] = [
  { id: 'nombre', etiqueta: 'Nombre', tipo: 'text', autocompletar: 'name' },
  { id: 'email', etiqueta: 'Email', tipo: 'email', autocompletar: 'email' },
  { id: 'telefono', etiqueta: 'Teléfono', tipo: 'tel', autocompletar: 'tel' },
];

function opcionesHuespedes(capacidad: number, elegido: number): string {
  return Array.from({ length: capacidad }, (_, i) => i + 1)
    .map((n) => `<option value="${n}" ${n === elegido ? 'selected' : ''}>${personas(n)}</option>`)
    .join('');
}

export function reserva(): string {
  const primera = habitaciones[0];
  return `
  <section class="seccion reserva" id="reserva" aria-labelledby="reserva-titulo">
    <div class="contenedor">
      <div class="reserva__intro">
        ${titular(2, 'reserva-titulo', 'Aquí se reserva ', 'hablando', '.')}
        <p class="entradilla">Elija la habitación y las fechas. Le preparamos un email con su solicitud.</p>
        <p>Le contestamos en el día con la disponibilidad. No pedimos tarjeta ni cobramos nada por adelantado.</p>
      </div>

      <div class="reserva__rejilla">
        <div class="reserva__eleccion">
          <div class="reserva__campos">
            <div class="campo">
              <label for="reserva-habitacion">Habitación</label>
              <select id="reserva-habitacion">
                ${habitaciones
                  .map((h) => `<option value="${h.id}">${escapar(h.nombre)} · ${euros(h.precioNoche)} por noche</option>`)
                  .join('')}
              </select>
            </div>
            <div class="campo">
              <label for="reserva-huespedes">Huéspedes</label>
              <select id="reserva-huespedes">${opcionesHuespedes(primera.capacidad, Math.min(2, primera.capacidad))}</select>
            </div>
          </div>

          <div class="calendario" role="group" aria-labelledby="calendario-titulo" aria-describedby="calendario-ayuda">
            <div class="calendario__cabecera">
              <h3 class="etiqueta" id="calendario-titulo">Fechas</h3>
              <div class="calendario__navegacion">
                <button class="enlace" type="button" data-calendario="anterior" aria-label="Mes anterior">Anterior</button>
                <button class="enlace" type="button" data-calendario="siguiente" aria-label="Mes siguiente">Siguiente</button>
              </div>
            </div>
            <p class="visualmente-oculto" data-calendario="anuncio" aria-live="polite"></p>
            <div class="calendario__meses"></div>
            <p class="calendario__ayuda" id="calendario-ayuda">Con el teclado: flechas para moverse por los días y Enter para elegir. Primero la llegada y después la salida.</p>
            <ul class="calendario__leyenda" aria-hidden="true">
              <li><span class="muestra muestra--ocupado">12</span> Ocupado</li>
              <li><span class="muestra muestra--solo-salida">12</span> Solo salida</li>
              <li><span class="muestra muestra--elegido">12</span> Llegada y salida</li>
              <li><span class="muestra muestra--estancia">12</span> Su estancia</li>
            </ul>
            <p class="calendario__estado" id="calendario-estado" aria-live="polite">Elija el día de llegada.</p>
          </div>
        </div>

        <div class="resumen" aria-labelledby="resumen-titulo">
          <h3 id="resumen-titulo">Resumen</h3>
          <dl class="resumen__datos">
            <div><dt>Habitación</dt><dd data-resumen="habitacion"></dd></div>
            <div><dt>Llegada</dt><dd data-resumen="llegada"></dd></div>
            <div><dt>Salida</dt><dd data-resumen="salida"></dd></div>
            <div><dt>Noches</dt><dd data-resumen="noches"></dd></div>
            <div><dt>Huéspedes</dt><dd data-resumen="huespedes"></dd></div>
            <div><dt>Precio por noche</dt><dd data-resumen="precio"></dd></div>
            <div class="resumen__total"><dt>Total</dt><dd data-resumen="total"></dd></div>
          </dl>
          <button class="boton" type="button" id="solicitar" disabled
            aria-controls="formulario-reserva" aria-expanded="false" aria-describedby="solicitar-ayuda">Solicitar reserva</button>
          <p class="resumen__ayuda" id="solicitar-ayuda">Elija primero las fechas.</p>
          ${aviso()}
        </div>
      </div>

      <form class="formulario" id="formulario-reserva" hidden novalidate aria-labelledby="formulario-titulo">
        <h3 id="formulario-titulo">Sus datos</h3>
        <p>Solo sirven para preparar el mensaje. No se guardan en ningún sitio.</p>
        <div class="formulario__errores" role="alert"></div>
        ${CAMPOS.map(
          (c) => `
        <div class="campo">
          <label for="contacto-${c.id}">${c.etiqueta}</label>
          <input id="contacto-${c.id}" name="${c.id}" type="${c.tipo}" autocomplete="${c.autocompletar}"
            required aria-describedby="error-${c.id}" />
          <p class="campo__error" id="error-${c.id}" hidden></p>
        </div>`,
        ).join('')}
        <button class="boton" type="submit">Preparar mensaje</button>
      </form>

      <div class="solicitud" id="solicitud-resultado" hidden>
        <h3 id="solicitud-titulo" tabindex="-1">Su mensaje</h3>
        <p>Revíselo. Al pulsar el botón se abrirá su programa de correo con todo ya escrito.</p>
        <pre class="solicitud__mensaje"></pre>
        <a class="boton" id="enviar-email" href="mailto:hola@hotelcornisa.example">Enviar por email</a>
      </div>
    </div>
  </section>`;
}

export function iniciarReserva(): void {
  const seccion = document.querySelector<HTMLElement>('#reserva');
  if (!seccion) return;

  const hoy = inicioDelDia(new Date());
  const claveHoy = aClave(hoy);

  const selHabitacion = buscar<HTMLSelectElement>(seccion, '#reserva-habitacion');
  const selHuespedes = buscar<HTMLSelectElement>(seccion, '#reserva-huespedes');
  const estadoTexto = buscar<HTMLElement>(seccion, '#calendario-estado');
  const solicitar = buscar<HTMLButtonElement>(seccion, '#solicitar');
  const solicitarAyuda = buscar<HTMLElement>(seccion, '#solicitar-ayuda');
  const formulario = buscar<HTMLFormElement>(seccion, '#formulario-reserva');
  const errores = buscar<HTMLElement>(seccion, '.formulario__errores');
  const resultado = buscar<HTMLElement>(seccion, '#solicitud-resultado');
  const resultadoTitulo = buscar<HTMLElement>(seccion, '#solicitud-titulo');
  const resultadoMensaje = buscar<HTMLElement>(seccion, '.solicitud__mensaje');
  const enviar = buscar<HTMLAnchorElement>(seccion, '#enviar-email');
  const resumen = (campo: string) => buscar<HTMLElement>(seccion, `[data-resumen="${campo}"]`);

  // Estado: solo en memoria, no se guarda nada
  let habitacion: Habitacion = habitaciones[0];
  let huespedes = Number(selHuespedes.value);
  let llegada: Clave | null = null;
  let salida: Clave | null = null;
  let ocupados = diasOcupados(ocupacion[habitacion.id] ?? [], hoy);

  const rangoValido = () => llegada !== null && salida !== null && esRangoLibre(llegada, salida, ocupados);

  /** Esperando la salida: hay llegada pero aún no salida. */
  const esperandoSalida = () => llegada !== null && salida === null;

  function describir(clave: Clave): Dia {
    let estado: Dia['estado'] = 'libre';
    if (clave < claveHoy) estado = 'pasado';
    else if (esSoloSalida(clave, ocupados)) estado = 'solo-salida';
    else if (ocupados.has(clave)) estado = 'ocupado';
    if (estado !== 'pasado' && llegada && esperandoSalida()) {
      // Después de la primera noche ocupada no se puede salir
      const limite = primerOcupadoTras(llegada, ocupados);
      if (limite && clave > limite) estado = 'bloqueado';
    }

    // Un día «solo salida» se puede pulsar únicamente como salida válida
    let elegible = estado === 'libre';
    if (estado === 'solo-salida') {
      elegible = llegada !== null && esperandoSalida() && clave > llegada && esRangoLibre(llegada, clave, ocupados);
    }

    let marca: Dia['marca'] = null;
    if (clave === llegada) marca = 'llegada';
    else if (clave === salida) marca = 'salida';
    else if (llegada && salida && clave > llegada && clave < salida) marca = 'estancia';

    return { estado, marca, elegible };
  }

  function avisar(texto: string): void {
    estadoTexto.textContent = texto;
  }

  function elegir(clave: Clave): void {
    const { estado, elegible } = describir(clave);
    if (estado === 'pasado') return avisar('Esa fecha ya ha pasado. Elija otro día.');
    if (estado === 'ocupado') return avisar(`El ${fechaMedia(clave)} está ocupado. Elija otro día.`);
    if (estado === 'bloqueado' || (llegada && !salida && clave > llegada && !esRangoLibre(llegada, clave, ocupados))) {
      return avisar('Entre la llegada y ese día hay noches ocupadas. Elija una salida anterior o cambie la llegada.');
    }
    if (estado === 'solo-salida' && !elegible) {
      return avisar(
        `El ${fechaMedia(clave)} solo sirve como salida: esa noche ya está ocupada. Elija antes un día de llegada.`,
      );
    }

    if (!llegada || salida || clave <= llegada) {
      llegada = clave;
      salida = null;
      avisar(`Llegada: ${fechaMedia(clave)}. Ahora elija el día de salida.`);
    } else {
      salida = clave;
      const n = noches({ llegada, salida });
      avisar(`Estancia del ${fechaMedia(llegada)} al ${fechaMedia(salida)}: ${n} ${n === 1 ? 'noche' : 'noches'}.`);
    }
    refrescar();
  }

  const calendario = crearCalendario({
    raiz: buscar<HTMLElement>(seccion, '.calendario'),
    hoy,
    mesesMaximos: 12,
    describir,
    alElegir: elegir,
  });

  function pintarResumen(): void {
    const valido = rangoValido();
    resumen('habitacion').textContent = habitacion.nombre;
    resumen('llegada').textContent = llegada ? fechaMedia(llegada) : '—';
    resumen('salida').textContent = salida ? fechaMedia(salida) : '—';
    resumen('huespedes').textContent = personas(huespedes);
    resumen('precio').textContent = euros(habitacion.precioNoche);
    if (valido && llegada && salida) {
      resumen('noches').textContent = String(noches({ llegada, salida }));
      resumen('total').textContent = euros(total({ llegada, salida, habitacion }));
    } else {
      resumen('noches').textContent = '—';
      resumen('total').textContent = '—';
    }
    // La raya de la Bodoni es un trazo finísimo: sin total, se pinta como las demás filas
    resumen('total').classList.toggle('resumen__vacio', !valido);
  }

  /** Tras cualquier cambio de habitación, huéspedes o fechas. */
  function refrescar(): void {
    calendario.actualizar();
    pintarResumen();

    const valido = rangoValido();
    solicitar.disabled = !valido;
    solicitarAyuda.textContent = valido
      ? 'Le pediremos nombre, email y teléfono.'
      : 'Elija primero las fechas.';

    // El mensaje preparado deja de valer en cuanto cambia algo
    resultado.hidden = true;
    if (!valido) {
      formulario.hidden = true;
      solicitar.setAttribute('aria-expanded', 'false');
    }
  }

  function cambiarHabitacion(id: string): void {
    const nueva = habitaciones.find((h) => h.id === id);
    if (!nueva || nueva === habitacion) return;
    habitacion = nueva;
    selHabitacion.value = nueva.id;
    ocupados = diasOcupados(ocupacion[nueva.id] ?? [], hoy);

    huespedes = Math.min(huespedes, nueva.capacidad);
    selHuespedes.innerHTML = opcionesHuespedes(nueva.capacidad, huespedes);

    const fechasLibres = !llegada || (!ocupados.has(llegada) && (!salida || esRangoLibre(llegada, salida, ocupados)));
    if (!fechasLibres) {
      llegada = null;
      salida = null;
      avisar(`Las fechas elegidas no están libres en ${nueva.nombre}. Elija otras.`);
    }
    refrescar();
  }

  selHabitacion.addEventListener('change', () => cambiarHabitacion(selHabitacion.value));
  selHuespedes.addEventListener('change', () => {
    huespedes = Number(selHuespedes.value);
    refrescar();
  });

  // «Consultar fechas» en cada habitación (y «Reservar esta habitación» en el visor 3D):
  // lleva aquí con esa habitación elegida. Con data-foco="calendario", el foco va al calendario
  document.addEventListener('click', (e) => {
    const enlace = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-habitacion]');
    if (!enlace?.dataset.habitacion) return;
    e.preventDefault();
    cambiarHabitacion(enlace.dataset.habitacion);
    seccion.scrollIntoView();
    history.replaceState(null, '', '#reserva');
    if (enlace.dataset.foco === 'calendario') calendario.enfocar();
    else selHabitacion.focus({ preventScroll: true });
  });

  solicitar.addEventListener('click', () => {
    if (!rangoValido()) return;
    formulario.hidden = false;
    solicitar.setAttribute('aria-expanded', 'true');
    buscar<HTMLInputElement>(formulario, '#contacto-nombre').focus();
  });

  // Formulario: validación propia, errores junto a cada campo y un resumen que se anuncia
  const leerContacto = (): Contacto => ({
    nombre: buscar<HTMLInputElement>(formulario, '#contacto-nombre').value,
    email: buscar<HTMLInputElement>(formulario, '#contacto-email').value,
    telefono: buscar<HTMLInputElement>(formulario, '#contacto-telefono').value,
  });

  function pintarErrores(campos: (keyof Contacto)[]): (keyof Contacto)[] {
    const encontrados = validarContacto(leerContacto());
    for (const c of campos) {
      const input = buscar<HTMLInputElement>(formulario, `#contacto-${c}`);
      const error = buscar<HTMLElement>(formulario, `#error-${c}`);
      const texto = encontrados[c];
      input.setAttribute('aria-invalid', String(Boolean(texto)));
      error.textContent = texto ?? '';
      error.hidden = !texto;
    }
    return CAMPOS.map((c) => c.id).filter((id) => encontrados[id]);
  }

  formulario.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!llegada || !salida || !rangoValido()) return;

    const malos = pintarErrores(CAMPOS.map((c) => c.id));
    if (malos.length) {
      const nombres = malos.map((id) => CAMPOS.find((c) => c.id === id)?.etiqueta.toLowerCase());
      errores.textContent = `Revise ${malos.length === 1 ? 'este campo' : 'estos campos'}: ${nombres.join(', ')}.`;
      buscar<HTMLInputElement>(formulario, `#contacto-${malos[0]}`).focus();
      resultado.hidden = true;
      return;
    }
    errores.textContent = '';

    const solicitud: Solicitud = { habitacion, llegada, salida, huespedes, contacto: leerContacto() };
    resultadoMensaje.textContent = `Asunto: ${asunto(solicitud)}\n\n${mensaje(solicitud)}`;
    enviar.href = enlaceMailto(solicitud);
    resultado.hidden = false;
    resultadoTitulo.focus();
  });

  // Tras el primer intento, cada campo se revisa al corregirlo
  formulario.addEventListener('input', (e) => {
    const input = e.target as HTMLInputElement;
    if (input.getAttribute('aria-invalid') !== 'true') return;
    const id = input.name as keyof Contacto;
    if (pintarErrores([id]).length === 0) errores.textContent = '';
  });

  pintarResumen();
}
