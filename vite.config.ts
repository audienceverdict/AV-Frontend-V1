
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { createReadStream, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const heroHlsAssetMiddleware = (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next: (error?: Error) => void) => {
  const pathname = new URL(req.url || '/', 'http://vite.local').pathname;
  const assetName = pathname.endsWith('/media/audience-verdict-hero/hero.m3u8')
    ? 'hero.m3u8'
    : pathname.match(/\/media\/audience-verdict-hero\/(segment-\d{3}\.ts)$/)?.[1];
  if (!assetName) return next();

  const assetPath = fileURLToPath(new URL(`./public/media/audience-verdict-hero/${assetName}`, import.meta.url));
  if (!existsSync(assetPath)) return next();
  res.setHeader('Content-Type', assetName.endsWith('.m3u8') ? 'application/vnd.apple.mpegurl' : 'video/mp2t');
  res.setHeader('Cache-Control', 'no-cache');
  createReadStream(assetPath).on('error', next).pipe(res);
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const apiTarget =
    env.VITE_DEV_API_PROXY_TARGET || 'http://localhost:8080';

  return {
    plugins: [
      react(),
      {
        name: 'hero-hls-mime-types',
        configureServer(server) { server.middlewares.use(heroHlsAssetMiddleware); },
        configurePreviewServer(server) { server.middlewares.use(heroHlsAssetMiddleware); },
      },
    ],
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: true,
      allowedHosts: [
        'audienceverdict.in',
        'www.audienceverdict.in',
      ],
      proxy: {
        '/api/v1': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
