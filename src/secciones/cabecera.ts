const ENLACES = [
  { href: '#habitaciones', texto: 'Habitaciones' },
  { href: '#reserva', texto: 'Reserva' },
  { href: '#servicios', texto: 'Servicios' },
  { href: '#ubicacion', texto: 'Ubicación' },
  { href: '#preguntas', texto: 'Preguntas' },
];

export function cabecera(): string {
  return `
  <header class="cabecera">
    <div class="contenedor cabecera__fila">
      <a class="marca" href="#inicio">Hotel Cornisa</a>
      <button class="cabecera__menu" type="button" aria-expanded="false" aria-controls="navegacion">Menú</button>
      <nav id="navegacion" class="navegacion" aria-label="Principal">
        <ul>
          ${ENLACES.map((e) => `<li><a href="${e.href}">${e.texto}</a></li>`).join('')}
        </ul>
      </nav>
    </div>
  </header>`;
}

/** Menú desplegable en móvil. En escritorio el botón está oculto y la navegación siempre visible. */
export function iniciarCabecera(): void {
  const boton = document.querySelector<HTMLButtonElement>('.cabecera__menu');
  const nav = document.querySelector<HTMLElement>('#navegacion');
  if (!boton || !nav) return;

  const abrir = (abierto: boolean) => {
    boton.setAttribute('aria-expanded', String(abierto));
    boton.textContent = abierto ? 'Cerrar' : 'Menú';
  };

  boton.addEventListener('click', () => abrir(boton.getAttribute('aria-expanded') !== 'true'));

  nav.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) abrir(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && boton.getAttribute('aria-expanded') === 'true') {
      abrir(false);
      boton.focus();
    }
  });
}
