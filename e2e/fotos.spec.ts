import { test, expect } from '@playwright/test';

test('ninguna foto está rota y todas tienen alt', async ({ page, request }) => {
  await page.goto('/');

  // Las diferidas (y las ocultas de las galerías) se cargan ya para poder medirlas
  const fotos = await page.evaluate(async () => {
    const imagenes = Array.from(document.images);
    imagenes.forEach((i) => (i.loading = 'eager'));
    // Espera a que cada una termine, bien o mal: si falla, naturalWidth se queda en 0
    const terminada = (i: HTMLImageElement) =>
      new Promise((listo) => {
        if (i.complete && i.naturalWidth) return listo(null);
        i.addEventListener('load', listo, { once: true });
        i.addEventListener('error', listo, { once: true });
      });
    await Promise.all(imagenes.map(terminada));
    return imagenes.map((i) => ({
      src: i.currentSrc || i.src,
      srcset: i.getAttribute('srcset') ?? '',
      ancho: i.naturalWidth,
      alt: i.getAttribute('alt'),
    }));
  });

  // Portada (2), presentación (2), habitaciones (9) y servicios (4)
  expect(fotos).toHaveLength(17);
  for (const f of fotos) {
    expect(f.ancho, `${f.src} no carga`).toBeGreaterThan(0);
    expect(f.alt?.trim(), `${f.src} sin alt`).toBeTruthy();
    expect(f.alt).not.toMatch(/unsplash/i);
  }

  // Todos los anchos del srcset existen, no solo el que ha elegido el navegador
  const urls = new Set(fotos.flatMap((f) => f.srcset.split(',').map((c) => c.trim().split(' ')[0])));
  for (const url of urls) {
    const respuesta = await request.get(url);
    expect(respuesta.status(), url).toBe(200);
    expect(respuesta.headers()['content-type']).toContain('image/webp');
  }
});

test('las fotos de la portada no son diferidas y la fachada va con prioridad alta', async ({ page }) => {
  await page.goto('/');
  const portada = page.locator('.portada img');
  await expect(portada).toHaveCount(2);
  for (const img of await portada.all()) {
    await expect(img).not.toHaveAttribute('loading', 'lazy');
  }
  await expect(page.locator('.portada__fachada')).toHaveAttribute('fetchpriority', 'high');
  await expect(page.locator('.portada__fachada')).toHaveAttribute('src', /fachada-\d+\.webp$/);
});

test('el resto de fotos son diferidas, con width, height, srcset y sizes', async ({ page }) => {
  await page.goto('/');
  const resto = page.locator('main img:not(.portada img)');
  await expect(resto).toHaveCount(15);
  for (const img of await resto.all()) {
    await expect(img).toHaveAttribute('loading', 'lazy');
    await expect(img).toHaveAttribute('decoding', 'async');
    await expect(img).toHaveAttribute('width', /^\d+$/);
    await expect(img).toHaveAttribute('height', /^\d+$/);
    await expect(img).toHaveAttribute('srcset', /800w, .+ 1600w$/);
    await expect(img).toHaveAttribute('sizes', /.+/);
  }
});
