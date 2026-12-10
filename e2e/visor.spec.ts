import { test, expect } from './sin-red.ts';
import { registrarMovimiento } from './movimiento.ts';
import type { Page, Request } from '@playwright/test';

/** El archivo aparte con three y la escena (src/visor/escena.ts). */
const esChunkDelVisor = (r: Request) => /\/assets\/(escena|three)[^/]*\.js$/.test(r.url());

const botonVisor = (page: Page) =>
  page.getByRole('tabpanel', { name: 'Balcón' }).getByRole('button', { name: 'Ver en 3D' });

test('three no se descarga hasta pulsar «Ver en 3D»', async ({ page }) => {
  const pedidas: string[] = [];
  page.on('request', (r) => {
    if (esChunkDelVisor(r)) pedidas.push(r.url());
  });

  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(pedidas).toHaveLength(0);

  const descarga = page.waitForRequest(esChunkDelVisor);
  await botonVisor(page).click();
  await descarga;
  expect(pedidas.length).toBeGreaterThan(0);
});

test('las tres habitaciones tienen el botón del visor', async ({ page }) => {
  await page.goto('/');
  await expect(botonVisor(page)).toBeVisible();
  // Ya no queda ninguna habitación sin visor
  for (const nombre of ['Balcón', 'Mirador', 'Azotea']) {
    await page.getByRole('tab', { name: nombre }).click();
    await expect(page.getByRole('tabpanel', { name: nombre }).getByRole('button', { name: 'Ver en 3D' })).toBeVisible();
  }
  await expect(page.locator('.panel')).toHaveCount(3);
  await expect(page.locator('.panel [data-visor]')).toHaveCount(3);
});

test('el diálogo se abre con su canvas, Escape lo cierra y el foco vuelve al botón', async ({ page }) => {
  const errores: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
  });

  await page.goto('/');
  await botonVisor(page).click();

  const dialogo = page.getByRole('dialog', { name: 'Habitación Balcón en 3D' });
  await expect(dialogo).toBeVisible();
  await expect(dialogo.locator('canvas')).toBeVisible();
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

test('el botón «Cerrar» también cierra y devuelve el foco', async ({ page }) => {
  await page.goto('/');
  await botonVisor(page).click();
  const dialogo = page.getByRole('dialog', { name: 'Habitación Balcón en 3D' });
  await expect(dialogo.locator('canvas')).toBeVisible();

  await dialogo.getByRole('button', { name: 'Cerrar' }).click();
  await expect(dialogo).toBeHidden();
  await expect(botonVisor(page)).toBeFocused();
});

test('sin WebGL muestra un mensaje en vez del visor', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    // Simula un navegador sin WebGL
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tipo: string, ...resto: unknown[]) {
      if (tipo.startsWith('webgl')) return null;
      return (original as (...a: unknown[]) => unknown).call(this, tipo, ...resto);
    } as typeof original;
  });
  await page.goto('/');
  await botonVisor(page).click();

  const dialogo = page.getByRole('dialog', { name: 'Habitación Balcón en 3D' });
  await expect(dialogo.getByRole('status')).toContainText('no puede mostrar gráficos 3D');
  await expect(dialogo.locator('canvas')).toHaveCount(0);
});

/* ---------- Modos y puntos de vista ---------- */

async function abrirVisor3D(page: Page) {
  await page.goto('/');
  await botonVisor(page).click();
  const dialogo = page.getByRole('dialog', { name: 'Habitación Balcón en 3D' });
  await expect(dialogo.locator('canvas')).toBeVisible();
  return dialogo;
}

test('cambiar de modo actualiza aria-pressed y el estado', async ({ page }) => {
  const dialogo = await abrirVisor3D(page);
  const maqueta = dialogo.getByRole('button', { name: 'Maqueta' });
  const recorrer = dialogo.getByRole('button', { name: 'Recorrer' });
  const estado = dialogo.getByRole('status');

  await expect(maqueta).toHaveAttribute('aria-pressed', 'true');
  await expect(recorrer).toHaveAttribute('aria-pressed', 'false');
  await expect(estado).toHaveText('Vista de maqueta, desde fuera');

  await recorrer.click();
  await expect(recorrer).toHaveAttribute('aria-pressed', 'true');
  await expect(maqueta).toHaveAttribute('aria-pressed', 'false');
  await expect(estado).toHaveText('Vista desde la entrada');
  await expect(dialogo).toHaveAttribute('data-modo', 'recorrer');

  await maqueta.click();
  await expect(maqueta).toHaveAttribute('aria-pressed', 'true');
  await expect(recorrer).toHaveAttribute('aria-pressed', 'false');
  await expect(estado).toHaveText('Vista de maqueta, desde fuera');
  await expect(dialogo).toHaveAttribute('data-modo', 'maqueta');
});

test('pulsar un punto en Maqueta pasa a Recorrer y actualiza el estado', async ({ page }) => {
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
  await dialogo.getByRole('button', { name: 'Butacas' }).click();
  await expect(dialogo.getByRole('status')).toHaveText('Vista junto a las butacas');
  await expect(cama).not.toHaveAttribute('aria-current', 'true');
});

test('con «reducir movimiento» la cámara cambia de vista al instante', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const dialogo = await abrirVisor3D(page);

  // Anota si en algún momento se marca la cámara en movimiento
  await dialogo.evaluate((d) => {
    new MutationObserver(() => {
      if (d.getAttribute('data-movimiento') === 'si') d.setAttribute('data-hubo-movimiento', 'si');
    }).observe(d, { attributes: true, attributeFilter: ['data-movimiento'] });
  });

  await dialogo.getByRole('button', { name: 'Baño' }).click();
  // Justo después del clic, sin esperar, ya está en su sitio
  const tras = await dialogo.evaluate((d) => ({
    modo: d.getAttribute('data-modo'),
    punto: d.getAttribute('data-punto'),
    movimiento: d.getAttribute('data-movimiento'),
    estado: d.querySelector('[role="status"]')?.textContent,
  }));
  expect(tras).toEqual({ modo: 'recorrer', punto: 'bano', movimiento: 'no', estado: 'Vista desde el baño' });

  await dialogo.getByRole('button', { name: 'Maqueta' }).click();
  expect(await dialogo.evaluate((d) => d.querySelector('[role="status"]')?.textContent)).toBe(
    'Vista de maqueta, desde fuera',
  );
  expect(await dialogo.getAttribute('data-hubo-movimiento')).toBeNull();
});

/* ---------- Plano, reserva y aviso ---------- */

test('el plano tiene los cinco puntos y al pulsar uno cambia data-punto', async ({ page }) => {
  const dialogo = await abrirVisor3D(page);
  const puntos = dialogo.getByRole('group', { name: 'Puntos de vista en el plano' }).getByRole('button');
  await expect(puntos).toHaveText(['Entrada', 'Cama', 'Butacas', 'Balcón', 'Baño']);

  // En escritorio los puntos se eligen en el plano: la fila no se muestra
  await expect(dialogo.getByRole('group', { name: 'Puntos de vista', exact: true })).toBeHidden();

  const butacas = puntos.filter({ hasText: 'Butacas' });
  await butacas.click();
  await expect(dialogo).toHaveAttribute('data-punto', 'butacas');
  await expect(butacas).toHaveAttribute('aria-current', 'true');
  await expect(dialogo.getByRole('button', { name: 'Recorrer' })).toHaveAttribute('aria-pressed', 'true');
  // El cono del plano aparece en Recorrer
  await expect(dialogo.locator('.plano__cono')).toHaveAttribute('visibility', 'visible');
});

test('«Reservar esta habitación» cierra el visor y lleva a la reserva con Balcón y el foco en el calendario', async ({
  page,
}) => {
  await page.goto('/');
  // Otra habitación elegida antes, para ver que el botón elige Balcón
  await page.locator('#reserva-habitacion').selectOption('mirador');

  await botonVisor(page).click();
  const dialogo = page.getByRole('dialog', { name: 'Habitación Balcón en 3D' });
  await expect(dialogo.locator('canvas')).toBeVisible();
  await dialogo.getByRole('link', { name: 'Reservar esta habitación' }).click();

  await expect(dialogo).toBeHidden();
  await expect(dialogo.locator('canvas')).toHaveCount(0);
  await expect(page.locator('#reserva-habitacion')).toHaveValue('balcon');
  await expect(page.locator('.calendario__meses [tabindex="0"]')).toBeFocused();
  await expect(page).toHaveURL(/#reserva$/);
});

test('el aviso de recreación se ve junto al botón de reservar', async ({ page }) => {
  const dialogo = await abrirVisor3D(page);
  await expect(dialogo.getByRole('note')).toHaveText(
    'Recreación aproximada a partir de las medidas de la habitación. Muebles y acabados pueden variar.',
  );
  await expect(dialogo.getByRole('note')).toBeVisible();
});

test('todas las fichas tienen su plano pequeño, sin botones, con «Ver en 3D» encima a la misma altura', async ({
  page,
}) => {
  await page.goto('/');
  const alturas: number[] = [];
  for (const nombre of ['Balcón', 'Mirador', 'Azotea']) {
    await page.getByRole('tab', { name: nombre }).click();
    const ficha = page.getByRole('tabpanel', { name: nombre });
    const plano = ficha.getByRole('img', { name: new RegExp(`Plano de la habitación ${nombre}`) });
    await expect(plano).toBeVisible();
    await expect(ficha.locator('.plano__punto')).toHaveCount(0);

    // El enlace va antes que el plano, también en el orden de lectura
    const enlace = ficha.getByRole('button', { name: 'Ver en 3D' });
    const cajaEnlace = await enlace.boundingBox();
    const cajaPlano = await plano.boundingBox();
    const cajaTitulo = await ficha.getByRole('heading', { name: nombre }).boundingBox();
    if (!cajaEnlace || !cajaPlano || !cajaTitulo) throw new Error(`Ficha de ${nombre} sin enlace, plano o título`);
    expect(cajaEnlace.y + cajaEnlace.height).toBeLessThanOrEqual(cajaPlano.y);
    await expect(ficha.locator('.panel__visor + .panel__plano')).toHaveCount(1);
    alturas.push(Math.round(cajaEnlace.y - cajaTitulo.y));
  }
  // A la misma distancia del título en las tres fichas
  expect(new Set(alturas).size).toBe(1);
});

test('abrir, cerrar y volver a abrir el visor no da errores en la consola', async ({ page }) => {
  const errores: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
  });
  page.on('pageerror', (e) => errores.push(e.message));

  const dialogo = await abrirVisor3D(page);
  await dialogo.getByRole('button', { name: 'Cama', exact: true }).click();
  await dialogo.getByRole('button', { name: 'Cerrar' }).click();
  await expect(dialogo).toBeHidden();

  await botonVisor(page).click();
  await expect(dialogo.locator('canvas')).toBeVisible();
  // Vuelve a empezar en la maqueta
  await expect(dialogo).toHaveAttribute('data-modo', 'maqueta');
  await expect(dialogo.getByRole('status')).toHaveText('Vista de maqueta, desde fuera');
  await dialogo.getByRole('button', { name: 'Baño' }).click();
  await expect(dialogo.getByRole('status')).toHaveText('Vista desde el baño');
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();

  expect(errores).toEqual([]);
});
