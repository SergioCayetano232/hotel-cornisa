import { test, expect, type Page } from '@playwright/test';

/** PNG transparente de 1×1 px: sustituye a las teselas de OpenStreetMap. */
const TESELA_VACIA = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

let teselasPedidas = 0;

test.beforeEach(async ({ page }) => {
  teselasPedidas = 0;
  // Ninguna prueba descarga teselas reales
  await page.route('https://tile.openstreetmap.org/**', (ruta) => {
    teselasPedidas++;
    return ruta.fulfill({ status: 200, contentType: 'image/png', body: TESELA_VACIA });
  });
  await page.goto('/');
});

const seccion = (page: Page) => page.locator('#ubicacion');
const mapa = (page: Page) => seccion(page).locator('.leaflet-container');
const marcadores = (page: Page) => seccion(page).locator('.marcador--sitio');

async function irAlMapa(page: Page) {
  await seccion(page).scrollIntoViewIfNeeded();
  await expect(mapa(page)).toBeVisible();
}

test('Leaflet no se carga hasta acercarse al mapa', async ({ page }) => {
  await expect(page.locator('.leaflet-container')).toHaveCount(0);
  expect(teselasPedidas).toBe(0);

  await irAlMapa(page);
  await expect.poll(() => teselasPedidas).toBeGreaterThan(0);
});

test('el mapa aparece con el hotel y la atribución visible', async ({ page }) => {
  await irAlMapa(page);

  await expect(seccion(page).locator('.marcador--hotel')).toBeVisible();
  const atribucion = seccion(page).locator('.leaflet-control-attribution');
  await expect(atribucion).toBeVisible();
  await expect(atribucion).toContainText('colaboradores de OpenStreetMap');
  // Sin zoom con la rueda, para no atrapar el scroll de la página
  await expect(seccion(page).getByRole('button', { name: 'Zoom in' })).toBeVisible();
});

test('hay ocho sitios en la lista y ocho marcadores', async ({ page }) => {
  await irAlMapa(page);
  await expect(seccion(page).locator('.sitios li')).toHaveCount(8);
  await expect(marcadores(page)).toHaveCount(8);
  // Los minutos se calculan: el más cercano va primero
  await expect(seccion(page).locator('.sitios li').first()).toContainText('Plaza de la Villa');
});

test('al pasar por un sitio se resalta su marcador, y al revés', async ({ page }) => {
  await irAlMapa(page);
  const lista = seccion(page).locator('.sitios');

  // Lista → marcador
  await lista.getByRole('button', { name: /Teatro Real/ }).hover();
  const marcadorTeatro = seccion(page).locator('.leaflet-marker-pane').getByRole('button', { name: /Teatro Real/ });
  await expect(marcadorTeatro).toHaveClass(/marcador--activo/);
  await expect(marcadores(page).and(page.locator('.marcador--activo'))).toHaveCount(1);

  // Con el teclado también
  await lista.getByRole('button', { name: /Puerta del Sol/ }).focus();
  await expect(
    seccion(page).locator('.leaflet-marker-pane').getByRole('button', { name: /Puerta del Sol/ }),
  ).toHaveClass(/marcador--activo/);
  await expect(marcadorTeatro).not.toHaveClass(/marcador--activo/);

  // Marcador → lista
  await page.mouse.move(0, 0);
  await seccion(page).locator('.leaflet-marker-pane').getByRole('button', { name: /Plaza Mayor/ }).hover();
  await expect(lista.getByRole('button', { name: /Plaza Mayor/ })).toHaveClass(/sitio--activo/);
});
