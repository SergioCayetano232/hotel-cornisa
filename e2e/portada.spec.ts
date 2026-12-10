import { test, expect } from './sin-red.ts';
import type { Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('la página carga con su título', async ({ page }) => {
  await expect(page).toHaveTitle('Hotel Cornisa · Madrid');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Madrid, a la altura de los tejados.');
});

test('las fuentes se cargan del propio sitio y la página no pide nada fuera', async ({ page, fuera }) => {
  // La fuente del titular de la portada va precargada
  await expect(page.locator('link[rel="preload"][as="font"]')).toHaveAttribute('href', /bodoni-moda-latin-opsz/);

  await expect
    .poll(() =>
      page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, ''))),
    )
    .toEqual(expect.arrayContaining(['Bodoni Moda', 'Jost', 'Pinyon Script']));

  // Hasta el final de la página, con el mapa y todas las fotos
  await page.locator('footer').scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  expect(fuera).toEqual([]);
});

test.describe('pestañas de habitaciones', () => {
  test('cambian de habitación al hacer clic', async ({ page }) => {
    const mirador = page.getByRole('tab', { name: 'Mirador' });
    await mirador.click();

    await expect(mirador).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: 'Balcón' })).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('tabpanel', { name: 'Mirador' })).toBeVisible();
    await expect(page.getByRole('tabpanel', { name: 'Balcón' })).toBeHidden();
  });

  test('cambian de habitación con las flechas del teclado', async ({ page }) => {
    const balcon = page.getByRole('tab', { name: 'Balcón' });
    const mirador = page.getByRole('tab', { name: 'Mirador' });
    const azotea = page.getByRole('tab', { name: 'Azotea' });

    await balcon.focus();
    await page.keyboard.press('ArrowRight');
    await expect(mirador).toBeFocused();
    await expect(mirador).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'Mirador' })).toBeVisible();

    // Desde la primera, la flecha izquierda da la vuelta hasta la última
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(azotea).toBeFocused();
    await expect(page.getByRole('tabpanel', { name: 'Azotea' })).toBeVisible();
  });
});

test('la galería pasa a la foto siguiente', async ({ page }) => {
  const galeria = page.getByRole('group', { name: 'Galería de Balcón' });
  const contador = galeria.getByText(/^Foto \d de \d$/);

  await expect(contador).toHaveText('Foto 1 de 3');
  await galeria.getByRole('button', { name: 'Siguiente' }).click();

  await expect(contador).toHaveText('Foto 2 de 3');
  const segunda = galeria.getByRole('img', { name: /Puerta de balcón abierta con barandilla de forja/ });
  await expect(segunda).toBeVisible();
  // La foto llega a cargarse, aunque fuera diferida y estuviera oculta
  await expect.poll(() => segunda.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
});

test('una pregunta del acordeón se abre y se cierra', async ({ page }) => {
  const pregunta = page.locator('details').filter({ hasText: '¿Puedo cancelar?' });
  const respuesta = pregunta.getByText('sin coste hasta 48 horas');

  await expect(respuesta).toBeHidden();
  await pregunta.locator('summary').click();
  await expect(pregunta).toHaveAttribute('open', '');
  await expect(respuesta).toBeVisible();

  await pregunta.locator('summary').click();
  await expect(pregunta).not.toHaveAttribute('open');
  await expect(respuesta).toBeHidden();
});

test('el aviso de datos de ejemplo se ve en la reserva y no en el pie', async ({ page }) => {
  const texto = 'Precios y disponibilidad de ejemplo.';
  await expect(page.locator('#reserva').getByRole('note')).toContainText(texto);
  await expect(page.locator('#reserva').getByRole('note')).toBeVisible();
  await expect(page.getByRole('contentinfo').getByRole('note')).toHaveCount(0);
});

test('el pie dice que el hotel es ficticio y enlaza al autor', async ({ page }) => {
  const pie = page.getByRole('contentinfo');
  await expect(pie).toContainText('Hotel ficticio, proyecto de portfolio de Sergio Cayetano.');
  await expect(pie.getByRole('link', { name: 'Sergio Cayetano' })).toHaveAttribute(
    'href',
    'https://github.com/SergioCayetano232',
  );
});

test.describe('en móvil (390 px)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('el menú se abre y se cierra con Escape', async ({ page }) => {
    const boton = page.locator('button[aria-controls="navegacion"]');
    const enlace = page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Habitaciones' });

    await expect(boton).toHaveAttribute('aria-expanded', 'false');
    await expect(enlace).toBeHidden();

    await boton.click();
    await expect(boton).toHaveAttribute('aria-expanded', 'true');
    await expect(enlace).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(boton).toHaveAttribute('aria-expanded', 'false');
    await expect(enlace).toBeHidden();
    await expect(boton).toBeFocused();
  });

  test('no hay scroll horizontal', async ({ page }) => {
    const { ancho, visible } = await page.evaluate(() => ({
      ancho: document.documentElement.scrollWidth,
      visible: document.documentElement.clientWidth,
    }));
    expect(ancho).toBeLessThanOrEqual(visible);
  });
});

test('los metadatos para compartir apuntan a una imagen de 1200 × 630', async ({ page }) => {
  const meta = (atributo: string, valor: string) => page.locator(`meta[${atributo}="${valor}"]`);
  await expect(meta('name', 'theme-color')).toHaveAttribute('content', '#F3EBDD');
  await expect(meta('property', 'og:title')).toHaveAttribute('content', /Hotel Cornisa/);
  await expect(meta('property', 'og:description')).toHaveAttribute('content', /.+/);
  await expect(meta('name', 'twitter:card')).toHaveAttribute('content', 'summary_large_image');

  // Las redes piden la imagen y la página con la URL completa del sitio publicado
  const imagen = 'https://hotel-cornisa.vercel.app/og-portada.jpg';
  await expect(meta('property', 'og:image')).toHaveAttribute('content', imagen);
  await expect(meta('name', 'twitter:image')).toHaveAttribute('content', imagen);
  await expect(meta('property', 'og:url')).toHaveAttribute('content', 'https://hotel-cornisa.vercel.app/');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://hotel-cornisa.vercel.app/');

  // Las pruebas no salen a internet: se mide el mismo archivo, servido en local
  const medida = await page.evaluate(async (ruta) => {
    const img = new Image();
    img.src = ruta;
    await img.decode();
    return [img.naturalWidth, img.naturalHeight];
  }, new URL(imagen).pathname);
  expect(medida).toEqual([1200, 630]);
});

/** Botones y controles visibles de menos de 44 px de alto (los enlaces dentro de un texto no cuentan). */
const CONTROLES =
  'button, summary, select, input, [role="tab"], a.boton, .marca, .navegacion a, .leaflet-control-zoom a';
const controlesBajos = (page: Page) =>
  page.locator(CONTROLES).evaluateAll((els) =>
    els
      .filter((el) => el.getBoundingClientRect().width > 0 && !el.closest('[hidden]'))
      .filter((el) => el.getBoundingClientRect().height < 44)
      .map((el) => `${el.outerHTML.slice(0, 80)} (${Math.round(el.getBoundingClientRect().height)} px)`),
  );

for (const ancho of [390, 1440]) {
  test.describe(`a ${ancho} px`, () => {
    test.use({ viewport: { width: ancho, height: 844 } });

    test('ningún control mide menos de 44 px de alto', async ({ page }) => {
      // Con el mapa cargado (sus botones de zoom) y, en móvil, el menú abierto
      await page.locator('#ubicacion').scrollIntoViewIfNeeded();
      await expect(page.locator('.leaflet-control-zoom a').first()).toBeVisible();
      const menu = page.locator('.cabecera__menu');
      if (await menu.isVisible()) await menu.click();

      expect(await controlesBajos(page)).toEqual([]);
    });
  });
}
