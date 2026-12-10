# Ejecutar Hotel Cornisa en tu ordenador

Hace falta Node 24 o posterior. También vale Node 22 desde la 22.13, o Node 20 desde la 20.19, pero no Node 23: ESLint no lo admite. En GitHub Actions uso Node 24.

No hay variables de entorno ni base de datos: todo está en el repositorio.

## 1. Dependencias

```bash
npm install
```

## 2. Arrancar

```bash
npm run dev
```

Y abres `http://localhost:5173`.

## Los scripts

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Arranca el servidor de desarrollo de Vite en `http://localhost:5173`. |
| `npm run build` | Comprueba los tipos con `tsc` y compila la web en `dist/`: la portada y la página 404. |
| `npm run preview` | Sirve `dist/` en `http://localhost:4173`, como quedará publicada. Ejecuta antes `npm run build`. |
| `npm run lint` | Pasa ESLint por todo el proyecto. |
| `npm run test:e2e` | Compila la web, la sirve en el puerto 4173 y lanza las pruebas de Playwright. |
| `npm run check` | `lint`, `build` y `test:e2e`, uno detrás de otro. Es lo mismo que comprueba GitHub Actions. |
| `npm run fotos` | Convierte las fotos originales a WebP en `public/fotos/` y escribe `src/datos/fotos.json`. |
| `npm run og` | Compila la web y fotografía la portada a 1200 × 630 para la imagen de compartir, `public/og-portada.jpg`. |

## Vite y TypeScript, sin actualizar

Vite está en la 7 y TypeScript en la 6. No los actualices:

- **Vite 8** trae un binario nativo que Smart App Control de Windows bloquea, y deja de arrancar.
- **TypeScript 7** todavía no lo admite typescript-eslint, que se queda en las versiones anteriores a la 6.1.

`package.json` ya los limita (`^7.3.8` y `~6.0.3`), así que `npm install` y `npm update` no los suben. Lo que no hay que hacer es instalar `vite@latest` ni `typescript@latest`.

## Las pruebas

Las pruebas usan Chromium. La primera vez, instálalo:

```bash
npx playwright install chromium
```

En Linux, añade `--with-deps` para que instale también las librerías del sistema que necesita.

Después:

```bash
npm run test:e2e
```

Si ya tienes `npm run preview` abierto en el puerto 4173, las pruebas lo usan en vez de compilar otra vez.

## Las fotos

`npm run fotos` lee los originales de `fotos-originales/`, que no están en el repositorio. Sin esa carpeta el script no funciona, pero no hace falta: las fotos ya optimizadas están en `public/fotos/`.

Si quieres cambiar una foto, pon el original en `fotos-originales/` con el mismo nombre y ejecuta `npm run fotos`. De dónde sale cada foto está en [creditos.md](creditos.md).
