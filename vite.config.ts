import { defineConfig } from 'vite';

export default defineConfig({
  // Páginas estáticas, sin reescribir cualquier ruta a index.html: las rutas que no
  // existen dan estado 404, como en Vercel (que además muestra 404.html)
  appType: 'mpa',
  build: {
    // three va en un archivo aparte que solo se descarga al abrir el visor 3D
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      // Dos entradas: la web y la página 404, que Vercel sirve sola desde la raíz de dist
      input: {
        principal: 'index.html',
        noEncontrada: '404.html',
      },
    },
  },
});
