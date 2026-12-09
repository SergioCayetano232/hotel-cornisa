/*
 * Optimiza las fotos originales para la web: npm run fotos
 *
 * Lee fotos-originales/ (fuera de git) y escribe en public/fotos/ un WebP por
 * cada ancho, con el nombre «foto-ANCHO.webp». También escribe
 * src/datos/fotos.json con los anchos y la proporción de cada foto, que usa la
 * página para srcset, width y height.
 *
 * Usa wasm-vips (libvips en WebAssembly): sin binarios nativos.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import Vips from 'wasm-vips';

const ORIGEN = 'fotos-originales';
const DESTINO = 'public/fotos';
const MANIFIESTO = 'src/datos/fotos.json';

/** Anchos por defecto y excepciones. Ningún ancho supera el del original: no se amplía. */
const ANCHOS = [800, 1600];
const ANCHOS_POR_FOTO = {
  // A pantalla completa en la portada; el original mide 1920 px, no hay más
  cielo: [960, 1920],
  // En la portada es más ancha que la pantalla (unos 1950 px a 1920 de ancho);
  // el original mide 1850 px, no hay más
  fachada: [800, 1600, 1850],
};

/** Calidad WebP (0-100). La fachada guarda la transparencia con su propia calidad de alfa. */
const CALIDAD = 80;
const CALIDAD_ALFA = 90;

const vips = await Vips();

// Si una foto está en PNG y en JPG (la fachada), manda el PNG: es el que tiene transparencia
const originales = new Map();
for (const archivo of readdirSync(ORIGEN).sort()) {
  const ext = extname(archivo).toLowerCase();
  if (!['.jpg', '.jpeg', '.png'].includes(ext)) continue;
  const nombre = basename(archivo, extname(archivo));
  if (originales.has(nombre) && ext !== '.png') continue;
  originales.set(nombre, archivo);
}

rmSync(DESTINO, { recursive: true, force: true });
mkdirSync(DESTINO, { recursive: true });

const manifiesto = {};

for (const [nombre, archivo] of originales) {
  const datos = readFileSync(join(ORIGEN, archivo));
  const original = vips.Image.newFromBuffer(datos);
  const anchos = (ANCHOS_POR_FOTO[nombre] ?? ANCHOS).filter((a) => a <= original.width);
  const conAlfa = original.hasAlpha();
  const salidas = [];

  for (const ancho of anchos) {
    // thumbnail: reescala con buena calidad, gira según el EXIF y pasa el color a sRGB.
    // El alto enorme hace que solo mande el ancho
    const imagen = vips.Image.thumbnailBuffer(datos, ancho, {
      height: 100000,
      size: 'down',
      export_profile: 'srgb',
    });
    const webp = imagen.writeToBuffer('.webp', {
      Q: CALIDAD,
      effort: 6,
      smart_subsample: true,
      keep: 'none',
      ...(conAlfa ? { alpha_q: CALIDAD_ALFA } : {}),
    });
    const destino = join(DESTINO, `${nombre}-${ancho}.webp`);
    writeFileSync(destino, webp);
    salidas.push({ ancho: imagen.width, alto: imagen.height, bytes: webp.length, transparente: imagen.hasAlpha() });
    imagen.delete();
  }
  original.delete();

  const mayor = salidas[salidas.length - 1];
  manifiesto[nombre] = { anchos: salidas.map((s) => s.ancho), ancho: mayor.ancho, alto: mayor.alto };
  console.log(
    `${nombre.padEnd(24)} ${salidas.map((s) => `${s.ancho}×${s.alto} ${(s.bytes / 1024).toFixed(0)} kB`).join('   ')}` +
      (conAlfa ? `   transparencia: ${salidas.every((s) => s.transparente) ? 'sí' : 'NO'}` : ''),
  );
}

writeFileSync(MANIFIESTO, JSON.stringify(manifiesto, null, 2) + '\n');

const enDisco = readdirSync(DESTINO).reduce((suma, f) => suma + statSync(join(DESTINO, f)).size, 0);
console.log(`\n${originales.size} fotos, ${readdirSync(DESTINO).length} archivos en ${DESTINO}: ${(enDisco / 1024 / 1024).toFixed(2)} MB`);
console.log(`Manifiesto: ${MANIFIESTO}`);
// Los hilos de wasm-vips mantienen vivo el proceso: se cierra a mano
process.exit(0);
