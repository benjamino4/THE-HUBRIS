import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiApp } from './server/app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIME_TYPES: Record<string, string> = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

async function startServer() {
  const port = Number(process.env.PORT || 3000);
  const app = createApiApp();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');

    // Serve negotiated WebP variants and precompressed Brotli/Gzip bundles in production
    app.use((req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api')) {
        return next();
      }
      const cleanRelPath = req.path.replace(/^\/+/, '');
      if (!cleanRelPath || cleanRelPath.includes('..')) {
        return next();
      }
      const candidatePath = path.resolve(distDir, cleanRelPath);
      if (!candidatePath.startsWith(distDir + path.sep)) {
        return next();
      }

      const ext = path.extname(candidatePath).toLowerCase();
      const accept = String(req.headers.accept || '');
      if ((ext === '.jpg' || ext === '.jpeg' || ext === '.png') && accept.includes('image/webp')) {
        const webpPath = candidatePath.replace(/\.(png|jpe?g)$/i, '.webp');
        if (fs.existsSync(webpPath)) {
          res.setHeader('Content-Type', 'image/webp');
          res.setHeader('Vary', 'Accept');
          res.setHeader('Cache-Control', 'public, max-age=604800');
          return res.sendFile(webpPath);
        }
      }

      const mime = MIME_TYPES[ext];
      if (mime) {
        const acceptEncoding = String(req.headers['accept-encoding'] || '');
        if (acceptEncoding.includes('br') && fs.existsSync(`${candidatePath}.br`)) {
          res.setHeader('Content-Encoding', 'br');
          res.setHeader('Content-Type', mime);
          res.setHeader('Vary', 'Accept-Encoding');
          if (cleanRelPath.startsWith('assets/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
          return res.sendFile(`${candidatePath}.br`);
        }
        if (acceptEncoding.includes('gzip') && fs.existsSync(`${candidatePath}.gz`)) {
          res.setHeader('Content-Encoding', 'gzip');
          res.setHeader('Content-Type', mime);
          res.setHeader('Vary', 'Accept-Encoding');
          if (cleanRelPath.startsWith('assets/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
          return res.sendFile(`${candidatePath}.gz`);
        }
      }

      return next();
    });

    app.use(express.static(distDir, { maxAge: '7d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`THE TIDE full-stack server running on http://0.0.0.0:${port}`);
  });
}

startServer();
