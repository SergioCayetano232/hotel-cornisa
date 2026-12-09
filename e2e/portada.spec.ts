import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('la página carga con su título', async ({ page }) => {
  await expect(page).toHaveTitle('Hotel Cornisa · Madrid');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Madrid, a la altura de los tejados.');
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

test('el aviso de datos de ejemplo se ve en la reserva y en el pie', async ({ page }) => {
  const texto = 'Precios y disponibilidad de ejemplo.';
  await expect(page.locator('#reserva').getByRole('note')).toContainText(texto);
  await expect(page.locator('#reserva').getByRole('note')).toBeVisible();
  await expect(page.getByRole('contentinfo').getByRole('note')).toContainText(texto);
  await expect(page.getByRole('contentinfo').getByRole('note')).toBeVisible();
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
