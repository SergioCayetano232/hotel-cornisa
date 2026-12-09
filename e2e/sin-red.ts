import { test as base, expect } from '@playwright/test';

/** PNG transparente de 1×1 px: sustituye a las teselas de OpenStreetMap. */
export const TESELA_VACIA = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

const esTesela = (url: URL) => url.hostname === 'tile.openstreetmap.org';

/**
 * Las pruebas no salen a internet: cualquier petición fuera de localhost se corta,
 * y las teselas del mapa (lo único externo que pide la web) se sirven vacías.
 * fuera recoge las URL externas que se han pedido, para comprobarlo.
 */
export const test = base.extend<{ fuera: string[] }>({
  fuera: [
    async ({ context }, usar) => {
      const fuera: string[] = [];
      await context.route(
        (url) => url.hostname !== 'localhost',
        (ruta) => {
          const url = new URL(ruta.request().url());
          if (esTesela(url)) return ruta.fulfill({ status: 200, contentType: 'image/png', body: TESELA_VACIA });
          fuera.push(url.href);
          return ruta.abort('internetdisconnected');
        },
      );
      await usar(fuera);
    },
    { auto: true },
  ],
});

export { expect };
