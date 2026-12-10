export function pie(): string {
  const anio = new Date().getFullYear();
  return `
  <footer class="pie">
    <div class="contenedor pie__rejilla">
      <div>
        <p class="pie__marca">Hotel Cornisa</p>
        <p>Barrio de los Austrias, Madrid.</p>
        <p><a href="mailto:hola@hotelcornisa.example">hola@hotelcornisa.example</a></p>
      </div>
    </div>
    <div class="contenedor pie__legal">
      <p>© ${anio} Hotel Cornisa. Hotel ficticio, proyecto de portfolio de <a href="https://github.com/SergioCayetano232">Sergio Cayetano</a>.</p>
    </div>
  </footer>`;
}
