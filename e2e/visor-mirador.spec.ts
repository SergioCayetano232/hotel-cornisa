/*
 * Las mismas pruebas del visor 3D (visor.spec.ts, con Balcón), con la habitación Mirador.
 */
import { test, expect } from './sin-red.ts';
import { registrarMovimiento } from './movimiento.ts';
import type { Page, Request } from '@playwright/test';

/** El archivo aparte con three y la escena (src/visor/escena.ts). */
const esChunkDelVisor = (r: Request) => /\/assets\/(escena|three)[^/]*\.js$/.test(r.url());

const NOMBRE_DIALOGO = 'Habitación Mirador en 3D';

async function irAMirador(page: Page) {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Mirador' }).click();
}

const botonVisor = (page: Page) =>
  page.getByRole('tabpanel', { name: 'Mirador' }).getByRole('button', { name: 'Ver en 3D' });

async function abrirVisor3D(page: Page) {
  await irAMirador(page);
  await botonVisor(page).click();
  const dialogo = page.getByRole('dialog', { name: NOMBRE_DIALOGO });
  await expect(dialogo.locator('canvas')).toBeVisible();
  return dialogo;
}

test('Mirador: three no se descarga hasta pulsar «Ver en 3D»', async ({ page }) => {
  const pedidas: string[] = [];
  page.on('request', (r) => {
    if (esChunkDelVisor(r)) pedidas.push(r.url());
  });

  await irAMirador(page);
  await page.waitForLoadState('networkidle');
  expect(pedidas).toHaveLength(0);

  const descarga = page.waitForRequest(esChunkDelVisor);
  await botonVisor(page).click();
  await descarga;
  expect(pedidas.length).toBeGreaterThan(0);
});

test('Mirador: el diálogo se abre con su canvas, Escape lo cierra y el foco vuelve al botón', async ({ page }) => {
  const errores: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
  });

  await irAMirador(page);
  await botonVisor(page).click();

  const dialogo = page.getByRole('dialog', { name: NOMBRE_DIALOGO });
  await expect(dialogo).toBeVisible();
  await expect(dialogo.locator('canvas')).toBeVisible();
  await expect(dialogo.locator('canvas')).toHaveAttribute('aria-label', 'Vista 3D de la habitación Mirador');
  await expect(dialogo.getByRole('button', { name: 'Cerrar' })).toBeFocused();

  // El foco no sale del diálogo
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  expect(await dialogo.evaluate((d) => d.contains(document.activeElement))).toBe(true);

  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
  await expect(dialogo.locator('canvas')).toHaveCount(0);
  await expect(botonVisor(page)).toBeFocused();

  // Ni solapes en la distribución ni otros errores
  expect(errores).toEqual([]);
});

test('Mirador: el botón «Cerrar» también cierra y devuelve el foco', async ({ page }) => {
  const dialogo = await abrirVisor3D(page);
  await dialogo.getByRole('button', { name: 'Cerrar' }).click();
  await expect(dialogo).toBeHidden();
  await expect(botonVisor(page)).toBeFocused();
});

test('Mirador: sin WebGL muestra un mensaje en vez del visor', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    // Simula un navegador sin WebGL
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tipo: string, ...resto: unknown[]) {
      if (tipo.startsWith('webgl')) return null;
      return (original as (...a: unknown[]) => unknown).call(this, tipo, ...resto);
    } as typeof original;
  });
  await irAMirador(page);
  await botonVisor(page).click();

  const dialogo = page.getByRole('dialog', { name: NOMBRE_DIALOGO });
  await expect(dialogo.getByRole('status')).toContainText('no puede mostrar gráficos 3D');
  await expect(dialogo.locator('canvas')).toHaveCount(0);
});

/* ---------- Modos y puntos de vista ---------- */

test('Mirador: cambiar de modo actualiza aria-pressed y el estado', async ({ page }) => {
  const dialogo = await abrirVisor3D(page);
  const maqueta = dialogo.getByRole('button', { name: 'Maqueta' });
  const recorrer = dialogo.getByRole('button', { name: 'Recorrer' });
  const estado = dialogo.getByRole('status');

  await expect(maqueta).toHaveAttribute('aria-pressed', 'true');
  await expect(estado).toHaveText('Vista de maqueta, desde fuera');

  await recorrer.click();
  await expect(recorrer).toHaveAttribute('aria-pressed', 'true');
  await expect(maqueta).toHaveAttribute('aria-pressed', 'false');
  await expect(estado).toHaveText('Vista desde la entrada');
  await expect(dialogo).toHaveAttribute('data-modo', 'recorrer');

  await maqueta.click();
  await expect(maqueta).toHaveAttribute('aria-pressed', 'true');
  await expect(estado).toHaveText('Vista de maqueta, desde fuera');
  await expect(dialogo).toHaveAttribute('data-modo', 'maqueta');
});

test('Mirador: pulsar un punto en Maqueta pasa a Recorrer y actualiza el estado', async ({ page }) => {
  const dialogo = await abrirVisor3D(page);
  const cama = dialogo.getByRole('button', { name: 'Cama', exact: true });

  const movimientos = await registrarMovimiento(dialogo);
  await cama.click();
  await expect(dialogo.getByRole('button', { name: 'Recorrer' })).toHaveAttribute('aria-pressed', 'true');
  await expect(cama).toHaveAttribute('aria-current', 'true');
  await expect(dialogo.getByRole('status')).toHaveText('Vista desde la cama');
  await expect(dialogo).toHaveAttribute('data-movimiento', 'no');
  await expect(dialogo).toHaveAttribute('data-punto', 'cama');
  // La cámara se desplazó durante un segundo: pasó por «si» y terminó en «no»
  expect(await movimientos()).toEqual(['si', 'no']);

  // De un punto a otro, sin salir de Recorrer
  await dialogo.getByRole('button', { name: 'Mirador', exact: true }).click();
  await expect(dialogo.getByRole('status')).toHaveText('Vista hacia el mirador');
  await expect(cama).not.toHaveAttribute('aria-current', 'true');
});

test('Mirador: con «reducir movimiento» la cámara cambia de vista al instante', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const dialogo = await abrirVisor3D(page);

  await dialogo.evaluate((d) => {
    new MutationObserver(() => {
      if (d.getAttribute('data-movimiento') === 'si') d.setAttribute('data-hubo-movimiento', 'si');
    }).observe(d, { attributes: true, attributeFilter: ['data-movimiento'] });
  });

  await dialogo.getByRole('button', { name: 'Baño' }).click();
  const tras = await dialogo.evaluate((d) => ({
    modo: d.getAttribute('data-modo'),
    punto: d.getAttribute('data-punto'),
    movimiento: d.getAttribute('data-movimiento'),
    estado: d.querySelector('[role="status"]')?.textContent,
  }));
  expect(tras).toEqual({ modo: 'recorrer', punto: 'bano', movimiento: 'no', estado: 'Vista desde el baño' });
  expect(await dialogo.getAttribute('data-hubo-movimiento')).toBeNull();
});

/* ---------- Plano, reserva y aviso ---------- */

test('Mirador: el plano tiene los cinco puntos y al pulsar uno cambia data-punto', async ({ page }) => {
  const dialogo = await abrirVisor3D(page);
  await expect(dialogo.getByRole('img', { name: /Plano de la habitación Mirador, de 5,0 m por 6,0 m/ })).toBeVisible();
  const puntos = dialogo.getByRole('group', { name: 'Puntos de vista en el plano' }).getByRole('button');
  await expect(puntos).toHaveText(['Entrada', 'Cama', 'Mirador', 'Escritorio', 'Baño']);

  const escritorio = puntos.filter({ hasText: 'Escritorio' });
  await escritorio.click();
  await expect(dialogo).toHaveAttribute('data-punto', 'escritorio');
  await expect(escritorio).toHaveAttribute('aria-current', 'true');
  await expect(dialogo.getByRole('status')).toHaveText('Vista junto al escritorio');
  await expect(dialogo.locator('.plano__cono')).toHaveAttribute('visibility', 'visible');
});

test('Mirador: «Reservar esta habitación» lleva a la reserva con Mirador y el foco en el calendario', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('#reserva-habitacion').selectOption('azotea');
  await page.getByRole('tab', { name: 'Mirador' }).click();

  await botonVisor(page).click();
  const dialogo = page.getByRole('dialog', { name: NOMBRE_DIALOGO });
  await expect(dialogo.locator('canvas')).toBeVisible();
  await dialogo.getByRole('link', { name: 'Reservar esta habitación' }).click();

  await expect(dialogo).toBeHidden();
  await expect(page.locator('#reserva-habitacion')).toHaveValue('mirador');
  await expect(page.locator('.calendario__meses [tabindex="0"]')).toBeFocused();
});

test('Mirador: el aviso de recreación y la descripción de la ficha se ven en el visor', async ({ page }) => {
  const dialogo = await abrirVisor3D(page);
  await expect(dialogo.getByRole('note')).toBeVisible();
  await expect(dialogo.locator('.visor__texto')).toContainText('mirador acristalado');
  await expect(dialogo.locator('.visor__texto')).toContainText('Cama de 180');
});

test('la ficha de Mirador tiene el plano sin botones y su descripción coincide con el 3D', async ({ page }) => {
  await irAMirador(page);
  const mirador = page.getByRole('tabpanel', { name: 'Mirador' });
  await expect(mirador.getByRole('img', { name: /Plano de la habitación Mirador/ })).toBeVisible();
  await expect(mirador.locator('.plano__punto')).toHaveCount(0);
  await expect(mirador).toContainText('mirador acristalado');
  await expect(mirador).toContainText('Cama de 180');
  await expect(mirador).toContainText('ducha');
  await expect(mirador).not.toContainText('Bañera');
});

test('Balcón y Mirador abren cada uno su visor, sin errores en la consola', async ({ page }) => {
  const errores: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
  });
  page.on('pageerror', (e) => errores.push(e.message));

  await page.goto('/');
  await page.getByRole('tabpanel', { name: 'Balcón' }).getByRole('button', { name: 'Ver en 3D' }).click();
  const balcon = page.getByRole('dialog', { name: 'Habitación Balcón en 3D' });
  await expect(balcon.locator('canvas')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(balcon).toBeHidden();

  await page.getByRole('tab', { name: 'Mirador' }).click();
  await botonVisor(page).click();
  const mirador = page.getByRole('dialog', { name: NOMBRE_DIALOGO });
  await expect(mirador.locator('canvas')).toBeVisible();
  await expect(mirador.getByRole('group', { name: 'Puntos de vista en el plano' }).getByRole('button')).toHaveCount(5);
  await mirador.getByRole('button', { name: 'Mirador', exact: true }).click();
  await expect(mirador.getByRole('status')).toHaveText('Vista hacia el mirador');
  await mirador.getByRole('button', { name: 'Cerrar' }).click();
  await expect(mirador).toBeHidden();
  await expect(botonVisor(page)).toBeFocused();

  // Y de nuevo el de Balcón, que vuelve a empezar en la maqueta
  await page.getByRole('tab', { name: 'Balcón' }).click();
  await page.getByRole('tabpanel', { name: 'Balcón' }).getByRole('button', { name: 'Ver en 3D' }).click();
  await expect(balcon.locator('canvas')).toBeVisible();
  await expect(balcon).toHaveAttribute('data-modo', 'maqueta');
  await page.keyboard.press('Escape');

  expect(errores).toEqual([]);
});
