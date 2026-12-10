/*
 * Genera la imagen para compartir (Open Graph y Twitter Card): npm run og
 *
 * Sirve el build (dist/) con vite preview y fotografía la portada a 1200 × 630,
 * la medida de Open Graph. Se hace con «reducir movimiento» para sacar la portada
 * estática, con la fachada entera, y no un fotograma de la animación de scroll.
 * Escribe public/og-portada.jpg. Ejecute antes npm run build.
 */
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const ANCHO = 1200;
const ALTO = 630;
/** Alto de la cabecera (4.5rem): la portada mide la pantalla menos la cabecera. */
const CABECERA = 72;
const DESTINO = 'public/og-portada.jpg';

const servidor = await preview({ preview: { port: 4174, strictPort: true }, logLevel: 'silent' });
const navegador = await chromium.launch();

try {
  const pagina = await navegador.newPage({
    viewport: { width: ANCHO, height: ALTO + CABECERA },
    reducedMotion: 'reduce',
  });
  // El mapa queda fuera de la foto: sus teselas no hacen falta
  await pagina.route((url) => url.hostname !== 'localhost', (ruta) => ruta.abort());
  await pagina.goto('http://localhost:4174/');
  await pagina.evaluate(() => document.fonts.ready);
  await pagina.locator('.portada img').evaluateAll((imgs) => Promise.all(imgs.map((i) => i.decode())));
  // En una vista previa el botón no se puede pulsar: se oculta solo en la imagen,
  // sin mover nada (visibility, no display), para que la frase quede donde en la web
  await pagina.addStyleTag({ content: '.portada__texto .boton { visibility: hidden; }' });

  const portada = pagina.locator('.portada');
  const caja = await portada.boundingBox();
  if (!caja || Math.round(caja.width) !== ANCHO || Math.round(caja.height) !== ALTO) {
    throw new Error(`La portada mide ${caja?.width} × ${caja?.height}, no ${ANCHO} × ${ALTO}`);
  }
  await portada.screenshot({ path: DESTINO, type: 'jpeg', quality: 85 });
  console.log(`Escrita ${DESTINO} (${ANCHO} × ${ALTO})`);
} finally {
  await navegador.close();
  await new Promise((fin) => servidor.httpServer.close(fin));
}
