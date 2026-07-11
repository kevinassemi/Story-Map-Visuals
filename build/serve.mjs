// Tiny static server for previewing built stories.  node build/serve.mjs [port]
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PORT = +(process.argv[2] || 8080);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.css': 'text/css' };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/';
  let fp = path.join(DIST, p);
  if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html');
  if (!fp.startsWith(DIST) || !fs.existsSync(fp)) { res.writeHead(404); return res.end('Not found. Build first: npm run build:water'); }
  res.writeHead(200, { 'content-type': (TYPES[path.extname(fp)] || 'application/octet-stream') + '; charset=utf-8' });
  fs.createReadStream(fp).pipe(res);
}).listen(PORT, () => console.log(`Serving dist/ at http://localhost:${PORT}  (e.g. /water-abundance.html or /water-abundance/)`));
