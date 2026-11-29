import { WordDatabase } from './db.mjs';
import { PronunciationService } from './pronunciation.mjs';

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    const MAX_BYTES = 5 * 1024 * 1024; // 5 MB safety limit

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BYTES) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });

    req.on('error', reject);
  });
}

/**
 * Creates a reusable Connect/Node HTTP middleware serving /api/* backed by SQLite.
 */
export function createSqliteApiHandler(dbInstance, options = {}) {
  const db = dbInstance ?? new WordDatabase();
  const pronunciation = options.pronunciationService ?? new PronunciationService();

  async function handleRequest(req, res, next) {
    const rawUrl = req.url || '/';
    const url = new URL(rawUrl, 'http://localhost');
    const pathname = url.pathname;

    if (!pathname.startsWith('/api/')) {
      if (typeof next === 'function') {
        next();
      }
      return false;
    }

    const method = (req.method || 'GET').toUpperCase();

    try {
      // GET /api/pronounce?word=...&accent=us|uk
      if (method === 'GET' && pathname === '/api/pronounce') {
        const word = url.searchParams.get('word') || '';
        const accent = url.searchParams.get('accent') || 'us';
        const audio = await pronunciation.getAudio(word, accent);
        if (!audio.ok) {
          sendJson(res, audio.status || 404, {
            ok: false,
            fallback: audio.fallback,
            error: audio.error,
          });
          return true;
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', audio.contentType);
        res.setHeader('Content-Length', String(audio.buffer.length));
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.setHeader('X-Pronunciation-Source', audio.source);
        res.end(audio.buffer);
        return true;
      }

      // GET /api/state
      if (method === 'GET' && pathname === '/api/state') {
        sendJson(res, 200, db.getState());
        return true;
      }

      // PUT /api/meta
      if (method === 'PUT' && pathname === '/api/meta') {
        const body = await readJsonBody(req);
        if (Array.isArray(body.cycleSeenIds)) {
          db.setCycleSeenIds(body.cycleSeenIds);
        }
        if (typeof body.soundMuted === 'boolean') {
          db.setSoundMuted(body.soundMuted);
        }
        sendJson(res, 200, {
          ok: true,
          cycleSeenIds: db.getCycleSeenIds(),
          soundMuted: db.getSoundMuted(),
        });
        return true;
      }

      // POST /api/words (single add)
      if (method === 'POST' && pathname === '/api/words') {
        const body = await readJsonBody(req);
        const result = db.addWord(body.word, body.meaning);
        if (!result.ok) {
          sendJson(res, result.status || 400, { ok: false, error: result.error });
          return true;
        }
        sendJson(res, 201, { ok: true, entry: result.entry });
        return true;
      }

      // PUT /api/words (replace all, e.g. clear vocabulary)
      if (method === 'PUT' && pathname === '/api/words') {
        const body = await readJsonBody(req);
        const words = db.replaceWords(body.words);
        sendJson(res, 200, {
          ok: true,
          words,
          cycleSeenIds: db.getCycleSeenIds(),
        });
        return true;
      }

      // POST /api/words/import (batch import deduplicated)
      if (method === 'POST' && pathname === '/api/words/import') {
        const body = await readJsonBody(req);
        const result = db.importWords(body.entries);
        sendJson(res, 200, { ok: true, ...result });
        return true;
      }

      // POST /api/words/starter (restore starter 24 words)
      if (method === 'POST' && pathname === '/api/words/starter') {
        const words = db.loadStarterDeck();
        sendJson(res, 200, { ok: true, words, cycleSeenIds: [] });
        return true;
      }

      // PATCH /api/words/:id/progress
      const progressMatch = pathname.match(/^\/api\/words\/([^/]+)\/progress$/);
      if (method === 'PATCH' && progressMatch) {
        const id = decodeURIComponent(progressMatch[1]);
        const body = await readJsonBody(req);
        const result = db.saveWordProgress(id, body.entry ?? body);
        if (!result.ok) {
          sendJson(res, result.status || 404, { ok: false, error: result.error });
          return true;
        }
        sendJson(res, 200, { ok: true, entry: result.entry });
        return true;
      }

      // PUT or DELETE /api/words/:id
      const wordMatch = pathname.match(/^\/api\/words\/([^/]+)$/);
      if (wordMatch) {
        const id = decodeURIComponent(wordMatch[1]);
        if (method === 'PUT') {
          const body = await readJsonBody(req);
          const result = db.updateWord(id, body.word, body.meaning);
          if (!result.ok) {
            sendJson(res, result.status || 400, { ok: false, error: result.error });
            return true;
          }
          sendJson(res, 200, { ok: true, entry: result.entry });
          return true;
        }
        if (method === 'DELETE') {
          const deleted = db.deleteWord(id);
          if (!deleted) {
            sendJson(res, 404, { ok: false, error: '未找到该词条' });
            return true;
          }
          sendJson(res, 200, { ok: true, cycleSeenIds: db.getCycleSeenIds() });
          return true;
        }
      }

      sendJson(res, 404, { ok: false, error: 'API route not found' });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Internal server error';
      const status = message === 'Invalid JSON body' ? 400 : 500;
      sendJson(res, status, { ok: false, error: message });
      return true;
    }
  }

  return { db, handleRequest };
}
