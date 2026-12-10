import type { Locator } from '@playwright/test';

type DialogoConRegistro = HTMLElement & { movimientos?: string[] };

/**
 * Registra los valores de data-movimiento del visor desde ahora: hay que llamarla antes del clic.
 * El giro de cámara dura un segundo y, con varias pruebas WebGL en paralelo, una comprobación
 * normal puede llegar cuando ya ha terminado; así no hace falta pillarlo en mitad del giro.
 * Devuelve una función que da los valores registrados, sin repetir los consecutivos.
 */
export async function registrarMovimiento(dialogo: Locator): Promise<() => Promise<string[]>> {
  await dialogo.evaluate((d: DialogoConRegistro) => {
    const valores: string[] = [];
    d.movimientos = valores;
    new MutationObserver(() => {
      const valor = d.getAttribute('data-movimiento') ?? '';
      if (valores.at(-1) !== valor) valores.push(valor);
    }).observe(d, { attributes: true, attributeFilter: ['data-movimiento'] });
  });
  return () => dialogo.evaluate((d: DialogoConRegistro) => d.movimientos ?? []);
}
