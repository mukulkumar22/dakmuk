// Local test server: serves the site and runs the real worker.js at /api,
// saving uploads to photos-worker/.local-uploads/ instead of R2.
//   node photos-worker/dev-server.mjs            → http://localhost:8788/photos/?test=local
//   FLAKY=0.3 node photos-worker/dev-server.mjs  → 30% of uploads fail, to watch the retries
import http from 'node:http';
import { createReadStream, promises as fs } from 'node:fs';
import { Readable } from 'node:stream';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from './worker.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const store = path.join(here, '.local-uploads');
const PORT = Number(process.env.PORT || 8788);
const FLAKY = Number(process.env.FLAKY || 0);

const env = {
  ALLOWED_ORIGINS: `http://localhost:${PORT}`,
  OPEN_FROM: process.env.OPEN_FROM || '2027-02-19T12:00:00+05:30',
  OPEN_UNTIL: process.env.OPEN_UNTIL || '2027-02-24T23:59:00+05:30',
  TEST_KEY: 'local',
  MAX_TOTAL_GB: process.env.MAX_TOTAL_GB || '9.5',
  PHOTOS: {
    async put(key, body, opts) {
      const file = path.join(store, key);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, Buffer.from(await new Response(body).arrayBuffer()));
      await fs.writeFile(file + '.json', JSON.stringify(opts, null, 2));
    },
    async list() {
      const objects = [];
      const walk = async (d) => { for (const e of await fs.readdir(d, { withFileTypes: true }).catch(() => [])) {
        const f = path.join(d, e.name);
        if (e.isDirectory()) await walk(f); else if (!f.endsWith('.json')) objects.push({ size: (await fs.stat(f)).size });
      } };
      await walk(store);
      return { objects, truncated: false };
    },
  },
};

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.mp4': 'video/mp4' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname.startsWith('/api/')) {
    if (FLAKY && req.method === 'PUT' && Math.random() < FLAKY) { req.destroy(); return; }
    const r = await worker.fetch(new Request(`http://worker${url.pathname.slice(4)}${url.search}`, {
      method: req.method,
      headers: req.headers,
      body: ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? undefined : Readable.toWeb(req),
      duplex: 'half',
    }), env);
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
    if (req.method === 'PUT') console.log(r.status, url.searchParams.get('event'), url.searchParams.get('filename'));
    return;
  }
  let file = path.join(root, decodeURIComponent(url.pathname));
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    if ((await fs.stat(file)).isDirectory()) file = path.join(file, 'index.html');
    await fs.access(file);
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    createReadStream(file).pipe(res);
  } catch { res.writeHead(404).end('not found'); }
}).listen(PORT, () => console.log(`http://localhost:${PORT}/photos/?test=local  (uploads → ${store})`));
