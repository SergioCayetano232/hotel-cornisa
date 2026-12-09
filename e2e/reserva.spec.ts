import { test, expect } from './sin-red.ts';
import type { Page } from '@playwright/test';

/*
 * El reloj se fija en el miércoles 10 de marzo de 2027, así que la ocupación
 * de ejemplo (contada desde hoy) cae siempre en los mismos días:
 *   Balcón: noches ocupadas del 13 al 15 y del 22 al 24 de marzo.
 * La ocupación va por noches: el 13 es «solo salida» (se puede salir esa
 * mañana, pero esa noche llega otro huésped) y el 14 está ocupado del todo.
 */
const HOY = new Date('2027-03-10T10:00:00+01:00');

test.use({ timezoneId: 'Europe/Madrid', locale: 'es-ES' });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(HOY);
  await page.goto('/');
});

const reserva = (page: Page) => page.locator('#reserva');

/** Botón del día: su nombre accesible empieza por la fecha completa, p. ej. «martes, 16 de marzo de 2027, …». */
const dia = (page: Page, numero: number) =>
  reserva(page).getByRole('button', { name: new RegExp(`^\\p{L}+, ${numero} de marzo de 2027,`, 'u') });

const resumen = (page: Page, campo: string) => reserva(page).locator(`[data-resumen="${campo}"]`);
const solicitar = (page: Page) => reserva(page).getByRole('button', { name: 'Solicitar reserva' });
const estado = (page: Page) => reserva(page).locator('#calendario-estado');

test('no deja elegir un día ocupado', async ({ page }) => {
  const ocupado = dia(page, 14);
  await expect(ocupado).toHaveAccessibleName(/ocupado$/);
  await expect(ocupado).toHaveAttribute('aria-disabled', 'true');

  // aria-disabled sigue siendo pulsable (para que el lector de pantalla lo lea);
  // Playwright no hace clic en él sin force
  await ocupado.click({ force: true });
  await expect(resumen(page, 'llegada')).toHaveText('—');
  await expect(estado(page)).toContainText('está ocupado');
  await expect(solicitar(page)).toBeDisabled();
});

test('no deja elegir un rango que cruce días ocupados', async ({ page }) => {
  await dia(page, 11).click();
  await expect(resumen(page, 'llegada')).toHaveText('11 de marzo de 2027');

  // Del 11 al 17 cruzaría las noches ocupadas del 13 al 15
  const salida = dia(page, 17);
  await expect(salida).toHaveAttribute('aria-disabled', 'true');
  await expect(salida).toHaveAccessibleName(/cruzaría noches ocupadas/);

  await salida.click({ force: true });
  await expect(resumen(page, 'salida')).toHaveText('—');
  await expect(estado(page)).toContainText('hay noches ocupadas');
  await expect(solicitar(page)).toBeDisabled();
});

test('se puede salir el día en que empieza una noche ocupada', async ({ page }) => {
  const trece = dia(page, 13);
  await expect(trece).toHaveAccessibleName(/solo salida/);

  await dia(page, 11).click();
  await expect(trece).not.toHaveAttribute('aria-disabled');
  await trece.click();

  await expect(resumen(page, 'salida')).toHaveText('13 de marzo de 2027');
  await expect(resumen(page, 'noches')).toHaveText('2');
  await expect(resumen(page, 'total')).toHaveText(/^320\s€$/);
  await expect(solicitar(page)).toBeEnabled();
});

test('el día en que empieza una noche ocupada no vale como llegada', async ({ page }) => {
  const trece = dia(page, 13);
  await expect(trece).toHaveAttribute('aria-disabled', 'true');
  await expect(trece).toHaveAccessibleName(/solo salida: puede salir ese día, pero esa noche está ocupada/);

  await trece.click({ force: true });
  await expect(resumen(page, 'llegada')).toHaveText('—');
  await expect(estado(page)).toContainText('solo sirve como salida');

  // Tampoco con una estancia ya elegida: pulsarlo empezaría una llegada nueva
  await dia(page, 11).click();
  await dia(page, 12).click();
  await expect(trece).toHaveAttribute('aria-disabled', 'true');
  await trece.click({ force: true });
  await expect(resumen(page, 'llegada')).toHaveText('11 de marzo de 2027');
  await expect(resumen(page, 'salida')).toHaveText('12 de marzo de 2027');
});

test('calcula bien las noches y el total', async ({ page }) => {
  await dia(page, 16).click();
  await dia(page, 19).click();

  await expect(resumen(page, 'habitacion')).toHaveText('Balcón');
  await expect(resumen(page, 'noches')).toHaveText('3');
  await expect(resumen(page, 'precio')).toHaveText(/^160\s€$/);
  await expect(resumen(page, 'total')).toHaveText(/^480\s€$/);
  await expect(solicitar(page)).toBeEnabled();

  // Con la Azotea (320 € por noche) y las mismas fechas libres… no lo están:
  // la Azotea está ocupada del 15 al 19, así que las fechas se borran.
  await reserva(page).getByLabel('Habitación').selectOption('azotea');
  await expect(resumen(page, 'noches')).toHaveText('—');
  await expect(solicitar(page)).toBeDisabled();
});

test('se puede elegir con el teclado', async ({ page }) => {
  // Hoy (10) tiene el foco por defecto: Tab desde «Siguiente» llega a él
  await reserva(page).getByRole('button', { name: 'Mes siguiente' }).focus();
  await page.keyboard.press('Tab');
  await expect(dia(page, 10)).toBeFocused();

  await page.keyboard.press('ArrowDown'); // 17
  await page.keyboard.press('ArrowLeft'); // 16
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight'); // 17
  await page.keyboard.press('ArrowRight'); // 18
  await page.keyboard.press('Enter');

  await expect(resumen(page, 'llegada')).toHaveText('16 de marzo de 2027');
  await expect(resumen(page, 'salida')).toHaveText('18 de marzo de 2027');
  await expect(resumen(page, 'noches')).toHaveText('2');
});

test('«Consultar fechas» elige la habitación', async ({ page }) => {
  await page.getByRole('tab', { name: 'Azotea' }).click();
  await page.getByRole('tabpanel', { name: 'Azotea' }).getByRole('link', { name: 'Consultar fechas' }).click();

  const selector = reserva(page).getByLabel('Habitación');
  await expect(selector).toHaveValue('azotea');
  await expect(selector).toBeFocused();
  await expect(resumen(page, 'habitacion')).toHaveText('Azotea');
  // La Azotea admite hasta 3 huéspedes
  await expect(reserva(page).getByLabel('Huéspedes').locator('option')).toHaveCount(3);
});

test('los errores del formulario se anuncian', async ({ page }) => {
  await dia(page, 16).click();
  await dia(page, 19).click();
  await solicitar(page).click();
  await reserva(page).getByRole('button', { name: 'Preparar mensaje' }).click();

  await expect(reserva(page).getByRole('alert')).toContainText('Revise estos campos: nombre, email, teléfono.');
  await expect(reserva(page).getByLabel('Nombre')).toHaveAttribute('aria-invalid', 'true');
  await expect(reserva(page).getByLabel('Nombre')).toBeFocused();
  await expect(reserva(page).getByLabel('Email')).toHaveAccessibleDescription('Escriba su email.');
});

test('el enlace mailto lleva el asunto y el mensaje con los datos', async ({ page }) => {
  await dia(page, 16).click();
  await dia(page, 19).click();
  await solicitar(page).click();

  await reserva(page).getByLabel('Nombre').fill('Ana López');
  await reserva(page).getByLabel('Email').fill('ana@example.com');
  await reserva(page).getByLabel('Teléfono').fill('600 123 456');
  await reserva(page).getByRole('button', { name: 'Preparar mensaje' }).click();

  const enlace = reserva(page).getByRole('link', { name: 'Enviar por email' });
  await expect(enlace).toBeVisible();

  const href = await enlace.getAttribute('href');
  expect(href).toMatch(/^mailto:hola@hotelcornisa\.example\?/);
  const url = new URL(href ?? '');
  const asunto = url.searchParams.get('subject') ?? '';
  const cuerpo = url.searchParams.get('body') ?? '';

  expect(asunto).toBe('Solicitud de reserva: Balcón, del 16 de marzo de 2027 al 19 de marzo de 2027');
  expect(cuerpo).toContain('Habitación: Balcón');
  expect(cuerpo).toContain('Llegada: martes, 16 de marzo de 2027');
  expect(cuerpo).toContain('Salida: viernes, 19 de marzo de 2027');
  expect(cuerpo).toContain('Noches: 3');
  expect(cuerpo).toContain('Huéspedes: 2 personas');
  expect(cuerpo).toMatch(/Total: 480\s€/);
  expect(cuerpo).toContain('Nombre: Ana López');
  expect(cuerpo).toContain('Email: ana@example.com');
  expect(cuerpo).toContain('Teléfono: 600 123 456');
});
