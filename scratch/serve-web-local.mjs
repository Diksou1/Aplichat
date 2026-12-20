/**
 * Sirve el snapshot de apli-chats.web.app en localhost y proxea /api → Cloud Run
 * (evita CORS al usar el mismo origen).
 */
import http from 'http';
import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../scratch/prod_deploy_popups_url');
const PUBLIC = path.resolve(__dirname, '../public');
const PORT = Number(process.env.PORT || 3000);
// Por defecto API local; usa API_UPSTREAM=https://iconos-crm-backend-... para Cloud Run.
const UPSTREAM = (process.env.API_UPSTREAM || 'http://127.0.0.1:3001').replace(/\/$/, '');
const upstreamLib = UPSTREAM.startsWith('https:') ? https : http;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.map': 'application/json',
};

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=60',
  });
  fs.createReadStream(filePath).pipe(res);
}

function proxyApi(req, res) {
  const target = new URL(req.url, UPSTREAM);
  const headers = { ...req.headers, host: target.host };
  delete headers['origin'];
  // Cloud Run no necesita Origin local; evita preflight fallido
  const opts = {
    protocol: target.protocol,
    hostname: target.hostname,
    port: target.port || (target.protocol === 'https:' ? 443 : 80),
    path: target.pathname + target.search,
    method: req.method,
    headers,
  };
  const upstream = upstreamLib.request(opts, (up) => {
    const outHeaders = { ...up.headers };
    // Forzar CORS amistoso por si el navegador aún ve cross-origin en algún asset
    outHeaders['access-control-allow-origin'] = req.headers.origin || `http://localhost:${PORT}`;
    outHeaders['access-control-allow-credentials'] = 'true';
    outHeaders['access-control-allow-headers'] =
      req.headers['access-control-request-headers'] ||
      'Content-Type, Authorization, x-slot-id, x-company-id, Accept';
    outHeaders['access-control-allow-methods'] = 'GET,POST,PUT,PATCH,DELETE,OPTIONS';
    res.writeHead(up.statusCode || 502, outHeaders);
    up.pipe(res);
  });
  upstream.on('error', (err) => {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, error: String(err.message || err) }));
  });
  req.pipe(upstream);
}

const server = http.createServer((req, res) => {
  const url = req.url || '/';

  if (req.method === 'OPTIONS' && url.startsWith('/api')) {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': req.headers.origin || `http://localhost:${PORT}`,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Headers':
        req.headers['access-control-request-headers'] ||
        'Content-Type, Authorization, x-slot-id, x-company-id, Accept',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Max-Age': '86400',
    });
    return res.end();
  }

  if (url.startsWith('/api') || url.startsWith('/health') || url.startsWith('/uploads')) {
    // Reescribir a upstream completo
    req.url = url.startsWith('/api') || url.startsWith('/health') || url.startsWith('/uploads')
      ? url
      : url;
    // Proxy absolute path on upstream
    const abs = url.startsWith('http') ? url : url;
    req.url = abs;
    return proxyApi(req, res);
  }

  let rel = decodeURIComponent(url.split('?')[0]);
  if (rel === '/') rel = '/index.html';
  const candidates = [
    path.normalize(path.join(ROOT, rel)),
    path.normalize(path.join(PUBLIC, rel)),
  ];
  for (const filePath of candidates) {
    const allowedRoot = filePath.startsWith(ROOT) || filePath.startsWith(PUBLIC);
    if (!allowedRoot) continue;
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      return sendFile(res, filePath);
    }
  }
  // SPA fallback
  return sendFile(res, path.join(ROOT, 'index.html'));
});

server.listen(PORT, () => {
  console.log(`Apli Chat (web snapshot) → http://localhost:${PORT}`);
  console.log(`API proxy → ${UPSTREAM}`);
});
