import { test, expect } from './sin-red.ts';
import type { Page, Locator, Request } from '@playwright/test';

/** El archivo aparte con GSAP y la animación (src/portada/animacion.ts). */
const esChunkDeAnimacion = (r: Request) => /\/assets\/animacion[^/]*\.js$/.test(r.url());

const portada = (page: Page) => page.locator('.portada');
const fachada = (page: Page) => page.locator('.portada__fachada');
const transformDe = (l: Locator) => l.evaluate((el) => getComputedStyle(el).transform);

/** Espera a que GSAP haya llegado y la portada tenga el pin. */
async function conPin(page: Page) {
  await expect(portada(page)).toHaveAttribute('data-animacion', 'activa');
}

/** La sección queda arriba del todo (con margen para el redondeo de subpíxeles): el enlace ha llevado a su sitio. */
async function arriba(seccion: Locator) {
  await expect(seccion).toBeInViewport();
  await expect
    .poll(() => seccion.evaluate((el) => Math.abs(el.getBoundingClientRect().top)))
    .toBeLessThanOrEqual(2);
}

test.describe('sin «reducir movimiento»', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('la portada se fija y la fachada sube al hacer scroll', async ({ page }) => {
    await page.goto('/');
    await conPin(page);
    await expect(page.locator('.pin-spacer')).toHaveCount(1);

    const inicial = await transformDe(fachada(page));
    await page.mouse.wheel(0, 400);
    await expect.poll(() => transformDe(fachada(page))).not.toBe(inicial);
  });

  test('los enlaces del menú llevan a su sección', async ({ page }) => {
    await page.goto('/');
    await conPin(page);
    const nav = page.getByRole('navigation', { name: 'Principal' });

    for (const [texto, id] of [
      ['Habitaciones', 'habitaciones'],
      ['Reserva', 'reserva'],
      ['Servicios', 'servicios'],
      ['Ubicación', 'ubicacion'],
      ['Preguntas', 'preguntas'],
    ]) {
      await nav.getByRole('link', { name: texto }).click();
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      await arriba(page.locator(`#${id}`));
    }

    // Y la marca vuelve a la portada, al principio de la animación: titular visible
    await page.getByRole('link', { name: 'Hotel Cornisa' }).click();
    await expect(page).toHaveURL(/#inicio$/);
    await arriba(page.locator('#inicio'));
    await expect(page.locator('.portada__texto')).toHaveCSS('opacity', '1');
  });

  test('«Consultar fechas» lleva a la reserva con la habitación elegida', async ({ page }) => {
    await page.goto('/');
    await conPin(page);
    await page.getByRole('tab', { name: 'Mirador' }).click();
    await page.getByRole('tabpanel', { name: 'Mirador' }).getByRole('link', { name: 'Consultar fechas' }).click();

    await expect(page.locator('#reserva-habitacion')).toHaveValue('mirador');
    await arriba(page.locator('#reserva'));
  });

  test('«Reservar esta habitación» lleva a la reserva', async ({ page }) => {
    await page.goto('/');
    await conPin(page);
    await page.getByRole('tabpanel', { name: 'Balcón' }).getByRole('button', { name: 'Ver en 3D' }).click();
    const dialogo = page.getByRole('dialog', { name: 'Habitación Balcón en 3D' });
    await dialogo.getByRole('link', { name: 'Reservar esta habitación' }).click();

    await expect(dialogo).toBeHidden();
    await expect(page.locator('#reserva-habitacion')).toHaveValue('balcon');
    await arriba(page.locator('#reserva'));
  });

  test('al entrar con #reserva, la reserva sigue arriba cuando llega el pin', async ({ page }) => {
    await page.goto('/#reserva');
    await conPin(page);
    await arriba(page.locator('#reserva'));
  });
});

test.describe('con «reducir movimiento»', () => {
  test.use({ reducedMotion: 'reduce' });

  test('no hay pin ni animación, y GSAP no se descarga', async ({ page }) => {
    const pedidas: string[] = [];
    page.on('request', (r) => {
      if (esChunkDeAnimacion(r)) pedidas.push(r.url());
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.mouse.wheel(0, 400);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    await expect(page.locator('.pin-spacer')).toHaveCount(0);
    await expect(portada(page)).not.toHaveAttribute('data-animacion');
    expect(await transformDe(fachada(page))).toBe('none');
    expect(pedidas).toHaveLength(0);
  });
});

/** La fachada desborda la pantalla por los dos lados: sus lados, cortados en recto, no se ven. */
const desbordaPorLosLados = (page: Page) =>
  fachada(page).evaluate((el) => {
    const caja = el.getBoundingClientRect();
    return caja.left < 0 && caja.right > document.documentElement.clientWidth;
  });

for (const [ancho, alto] of [
  [390, 844],
  [1440, 900],
  [1920, 1080],
]) {
  test.describe(`a ${ancho} × ${alto} px`, () => {
    test.use({ viewport: { width: ancho, height: alto } });

    test('la fachada no deja ver sus lados ni al principio ni al final', async ({ page }) => {
      await page.goto('/');
      await conPin(page);
      expect(await desbordaPorLosLados(page)).toBe(true);

      // Al final del pin
      await page.evaluate(() => {
        const espaciador = document.querySelector<HTMLElement>('.pin-spacer');
        if (espaciador) window.scrollTo(0, espaciador.offsetTop + espaciador.offsetHeight - window.innerHeight);
      });
      await expect.poll(() => transformDe(fachada(page))).not.toBe('none');
      expect(await desbordaPorLosLados(page)).toBe(true);
    });
  });
}

test.describe('con «reducir movimiento», a 1920 px', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 1920, height: 1080 } });

  test('la fachada estática tampoco deja ver sus lados', async ({ page }) => {
    await page.goto('/');
    expect(await desbordaPorLosLados(page)).toBe(true);
  });
});
