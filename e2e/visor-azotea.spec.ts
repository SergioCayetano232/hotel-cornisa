/*
 * Las mismas pruebas del visor 3D (visor.spec.ts, con Balcón), con la habitación Azotea:
 * la única con terraza y con un punto de vista fuera de la planta.
 */
import { test, expect } from './sin-red.ts';
import { registrarMovimiento } from './movimiento.ts';
import type { Page, Request } from '@playwright/test';

/** El archivo aparte con three y la escena (src/visor/escena.ts). */
const esChunkDelVisor = (r: Request) => /\/assets\/(escena|three)[^/]*\.js$/.test(r.url());

const NOMBRE_DIALOGO = 'Habitación Azotea en 3D';

async function irAAzotea(page: Page) {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Azotea' }).click();
}

const botonVisor = (page: Page) =>
  page.getByRole('tabpanel', { name: 'Azotea' }).getByRole('button', { name: 'Ver en 3D' });

async function abrirVisor3D(page: Page) {
  await irAAzotea(page);
  await botonVisor(page).click();
  const dialogo = page.getByRole('dialog', { name: NOMBRE_DIALOGO });
  await expect(dialogo.locator('canvas')).toBeVisible();
  return dialogo;
}

test('Azotea: three no se descarga hasta pulsar «Ver en 3D»', async ({ page }) => {
  const pedidas: string[] = [];
  page.on('request', (r) => {
    if (esChunkDelVisor(r)) pedidas.push(r.url());
  });

  await irAAzotea(page);
  await page.waitForLoadState('networkidle');
  expect(pedidas).toHaveLength(0);

  const descarga = page.waitForRequest(esChunkDelVisor);
  await botonVisor(page).click();
  await descarga;
  expect(pedidas.length).toBeGreaterThan(0);
});

test('Azotea: el diálogo se abre con su canvas, Escape lo cierra y el foco vuelve al botón', async ({ page }) => {
  const errores: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
  });

  await irAAzotea(page);
  await botonVisor(page).click();

  const dialogo = page.getByRole('dialog', { name: NOMBRE_DIALOGO });
  await expect(dialogo).toBeVisible();
  await expect(dialogo.locator('canvas')).toBeVisible();
  await expect(dialogo.locator('canvas')).toHaveAttribute('aria-label', 'Vista 3D de la habitación Azotea');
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

  // Ni solapes en la distribución (habitación y terraza) ni otros errores
  expect(errores).toEqual([]);
});

test('Azotea: el botón «Cerrar» también cierra y devuelve el foco', async ({ page }) => {
  const dialogo = await abrirVisor3D(page);
  await dialogo.getByRole('button', { name: 'Cerrar' }).click();
  await expect(dialogo).toBeHidden();
  await expect(botonVisor(page)).toBeFocused();
});

test('Azotea: sin WebGL muestra un mensaje en vez del visor', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    // Simula un navegador sin WebGL
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tipo: string, ...resto: unknown[]) {
      if (tipo.startsWith('webgl')) return null;
      return (original as (...a: unknown[]) => unknown).call(this, tipo, ...resto);
    } as typeof original;
  });
  await irAAzotea(page);
  await botonVisor(page).click();

  const dialogo = page.getByRole('dialog', { name: NOMBRE_DIALOGO });
  await expect(dialogo.getByRole('status')).toContainText('no puede mostrar gráficos 3D');
  await expect(dialogo.locator('canvas')).toHaveCount(0);
});

/* ---------- Modos y puntos de vista ---------- */

test('Azotea: cambiar de modo actualiza aria-pressed y el estado', async ({ page }) => {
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

test('Azotea: pulsar un punto en Maqueta pasa a Recorrer y actualiza el estado', async ({ page }) => {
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
  await dialogo.getByRole('button', { name: 'Sofá', exact: true }).click();
  await expect(dialogo.getByRole('status')).toHaveText('Vista hacia el sofá');
  await expect(cama).not.toHaveAttribute('aria-current', 'true');
});

test('Azotea: con «reducir movimiento» la cámara cambia de vista al instante', async ({ page }) => {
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

test('Azotea: el plano tiene los cinco puntos y el cono también se ve en la terraza', async ({ page }) => {
  const dialogo = await abrirVisor3D(page);
  await expect(dialogo.getByRole('img', { name: /Plano de la habitación Azotea, de 6,0 m por 7,5 m/ })).toBeVisible();
  const puntos = dialogo.getByRole('group', { name: 'Puntos de vista en el plano' }).getByRole('button');
  await expect(puntos).toHaveText(['Entrada', 'Cama', 'Sofá', 'Terraza', 'Baño']);

  // La terraza está fuera de la planta, pero dentro del plano
  const terraza = puntos.filter({ hasText: 'Terraza' });
  await terraza.click();
  await expect(dialogo).toHaveAttribute('data-punto', 'terraza');
  await expect(terraza).toHaveAttribute('aria-current', 'true');
  await expect(dialogo.getByRole('status')).toHaveText('Vista desde la terraza');
  await expect(dialogo.locator('.plano__cono')).toHaveAttribute('visibility', 'visible');
});

test('Azotea: «Reservar esta habitación» lleva a la reserva con Azotea y el foco en el calendario', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('#reserva-habitacion').selectOption('balcon');
  await page.getByRole('tab', { name: 'Azotea' }).click();

  await botonVisor(page).click();
  const dialogo = page.getByRole('dialog', { name: NOMBRE_DIALOGO });
  await expect(dialogo.locator('canvas')).toBeVisible();
  await dialogo.getByRole('link', { name: 'Reservar esta habitación' }).click();

  await expect(dialogo).toBeHidden();
  await expect(page.locator('#reserva-habitacion')).toHaveValue('azotea');
  await expect(page.locator('.calendario__meses [tabindex="0"]')).toBeFocused();
});

test('Azotea: el aviso de recreación y la descripción de la ficha se ven en el visor', async ({ page }) => {
  const dialogo = await abrirVisor3D(page);
  await expect(dialogo.getByRole('note')).toBeVisible();
  await expect(dialogo.locator('.visor__texto')).toContainText(/terraza privada/i);
  await expect(dialogo.locator('.visor__texto')).toContainText('Cama de 200');
});

test('la ficha de Azotea tiene el plano sin botones y su descripción coincide con el 3D', async ({ page }) => {
  await irAAzotea(page);
  const azotea = page.getByRole('tabpanel', { name: 'Azotea' });
  await expect(azotea.getByRole('img', { name: /Plano de la habitación Azotea/ })).toBeVisible();
  await expect(azotea.locator('.plano__punto')).toHaveCount(0);
  await expect(azotea).toContainText(/terraza privada/i);
  await expect(azotea).toContainText('tumbonas');
  await expect(azotea).toContainText('Cama de 200');
  await expect(azotea).toContainText('sofá cama para la tercera persona');
  await expect(azotea).toContainText('bañera');
  // Ya no hay salón aparte: el sofá cama está en la misma habitación
  await expect(azotea).not.toContainText('Salón aparte');
});

test('Mirador y Azotea abren cada uno su visor, sin errores en la consola', async ({ page }) => {
  const errores: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
  });
  page.on('pageerror', (e) => errores.push(e.message));

  await page.goto('/');
  await page.getByRole('tab', { name: 'Mirador' }).click();
  await page.getByRole('tabpanel', { name: 'Mirador' }).getByRole('button', { name: 'Ver en 3D' }).click();
  const mirador = page.getByRole('dialog', { name: 'Habitación Mirador en 3D' });
  await expect(mirador.locator('canvas')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(mirador).toBeHidden();

  await page.getByRole('tab', { name: 'Azotea' }).click();
  await botonVisor(page).click();
  const azotea = page.getByRole('dialog', { name: NOMBRE_DIALOGO });
  await expect(azotea.locator('canvas')).toBeVisible();
  await expect(azotea.getByRole('group', { name: 'Puntos de vista en el plano' }).getByRole('button')).toHaveCount(5);
  await azotea.getByRole('button', { name: 'Terraza', exact: true }).click();
  await expect(azotea.getByRole('status')).toHaveText('Vista desde la terraza');
  await azotea.getByRole('button', { name: 'Cerrar' }).click();
  await expect(azotea).toBeHidden();
  await expect(botonVisor(page)).toBeFocused();

  // Y de nuevo el de Mirador, que vuelve a empezar en la maqueta
  await page.getByRole('tab', { name: 'Mirador' }).click();
  await page.getByRole('tabpanel', { name: 'Mirador' }).getByRole('button', { name: 'Ver en 3D' }).click();
  await expect(mirador.locator('canvas')).toBeVisible();
  await expect(mirador).toHaveAttribute('data-modo', 'maqueta');
  await page.keyboard.press('Escape');

  expect(errores).toEqual([]);
});
