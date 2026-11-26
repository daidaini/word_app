import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createSqliteApiHandler } from './api.mjs';
import { DEFAULT_DB_PATH, WordDatabase } from './db.mjs';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '127.0.0.1';
const DB_PATH = process.env.SQLITE_DB_PATH || DEFAULT_DB_PATH;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
};

const db = new WordDatabase(DB_PATH);
const { handleRequest } = createSqliteApiHandler(db);

function serveStatic(req, res) {
  const url = new URL(req.url || '/', 'http://localhost');
  let relPath = decodeURIComponent(url.pathname);
  if (relPath === '/') relPath = '/index.html';

  const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(DIST_DIR, safePath);

  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.statusCode = 404;
    res.end('Not Found. Run "npm run build" first.');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.statusCode = 200;
  res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const handled = await handleRequest(req, res);
  if (!handled) {
    serveStatic(req, res);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Rune Spelling Quest running at http://${HOST}:${PORT}`);
  console.log(`SQLite database: ${DB_PATH}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  });
}
