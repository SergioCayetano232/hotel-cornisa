import { test, expect, type Page, type Request } from '@playwright/test';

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

test('solo Balcón tiene el botón del visor', async ({ page }) => {
  await page.goto('/');
  await expect(botonVisor(page)).toBeVisible();
  await page.getByRole('tab', { name: 'Mirador' }).click();
  await expect(page.getByRole('tabpanel', { name: 'Mirador' }).getByRole('button', { name: 'Ver en 3D' })).toHaveCount(0);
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
