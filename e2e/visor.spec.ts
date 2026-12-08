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

  await cama.click();
  // La cámara se desplaza durante un segundo; el estado se anuncia al llegar
  await expect(dialogo).toHaveAttribute('data-movimiento', 'si');
  await expect(dialogo.getByRole('button', { name: 'Recorrer' })).toHaveAttribute('aria-pressed', 'true');
  await expect(cama).toHaveAttribute('aria-current', 'true');
  await expect(dialogo.getByRole('status')).toHaveText('Vista desde la cama');
  await expect(dialogo).toHaveAttribute('data-movimiento', 'no');
  await expect(dialogo).toHaveAttribute('data-punto', 'cama');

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
