import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // three va en un archivo aparte que solo se descarga al abrir el visor 3D
    chunkSizeWarningLimit: 600,
  },
});
