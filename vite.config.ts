import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { stagingApi } from './server/staging-api';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'bridgeway-staging-api',
      configureServer(server) {
        server.middlewares.use('/api/staging', (request, response) => void stagingApi(request, response));
      },
      configurePreviewServer(server) {
        server.middlewares.use('/api/staging', (request, response) => void stagingApi(request, response));
      },
    },
  ],
  build: { target: 'es2022' },
});
