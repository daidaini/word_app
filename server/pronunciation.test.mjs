import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createSqliteApiHandler } from './api.mjs';
import { WordDatabase } from './db.mjs';
import {
  buildCacheFilePath,
  isPlausibleAudioBuffer,
  PronunciationService,
} from './pronunciation.mjs';

const tempDirs = [];

function makeTempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'word-app-audio-'));
  tempDirs.push(dir);
  return dir;
}

function makeFakeMp3Buffer(size = 1024) {
  const buf = Buffer.alloc(size, 0xaa);
  // ID3v2 header
  buf[0] = 0x49;
  buf[1] = 0x44;
  buf[2] = 0x33;
  return buf;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe('PronunciationService (disk cache + upstream + graceful fallback)', () => {
  it('validates audio headers and rejects HTML/short responses', () => {
    expect(isPlausibleAudioBuffer(makeFakeMp3Buffer(1024))).toBe(true);
    expect(isPlausibleAudioBuffer(Buffer.from('<html>Not Found</html>'))).toBe(false);
    expect(isPlausibleAudioBuffer(Buffer.from('ID3short'))).toBe(false);
  });

  it('fetches from upstream once, caches on disk, and serves subsequent requests from cache', async () => {
    const cacheDir = makeTempDir();
    let fetchCount = 0;
    const mp3 = makeFakeMp3Buffer(2048);

    const mockFetch = async () => {
      fetchCount += 1;
      return new Response(mp3, {
        status: 200,
        headers: { 'content-type': 'audio/mpeg' },
      });
    };

    const service = new PronunciationService({ cacheDir, fetchImpl: mockFetch });

    // First call -> upstream
    const first = await service.getAudio('Compass', 'us');
    expect(first.ok).toBe(true);
    expect(first.source).toBe('upstream');
    expect(first.buffer.equals(mp3)).toBe(true);
    expect(fetchCount).toBe(1);
    expect(fs.existsSync(buildCacheFilePath(cacheDir, 'compass', 'us'))).toBe(true);

    // Second call -> local disk cache (no upstream call!)
    const second = await service.getAudio('compass', 'us');
    expect(second.ok).toBe(true);
    expect(second.source).toBe('cache');
    expect(second.buffer.equals(mp3)).toBe(true);
    expect(fetchCount).toBe(1);
  });

  it('falls back to secondary Dictionary API when primary fails, and returns speech_synthesis fallback if all fail', async () => {
    const cacheDir = makeTempDir();
    const mp3 = makeFakeMp3Buffer(1536);

    // Primary fails (500), secondary Dictionary API succeeds
    const mockFetchFallbackSuccess = async (url) => {
      if (String(url).includes('youdao.com')) {
        return new Response('err', { status: 503 });
      }
      if (String(url).includes('dictionaryapi.dev')) {
        return new Response(
          JSON.stringify([
            { phonetics: [{ audio: 'https://cdn.example.com/lantern-us.mp3' }] },
          ]),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response(mp3, {
        status: 200,
        headers: { 'content-type': 'audio/mpeg' },
      });
    };

    const svc1 = new PronunciationService({ cacheDir, fetchImpl: mockFetchFallbackSuccess });
    const res1 = await svc1.getAudio('lantern', 'us');
    expect(res1.ok).toBe(true);
    expect(res1.source).toBe('upstream');

    // All providers offline -> graceful 404 with speech_synthesis hint
    const svcOffline = new PronunciationService({
      cacheDir: makeTempDir(),
      fetchImpl: async () => {
        throw new Error('offline');
      },
    });
    const res2 = await svcOffline.getAudio('lantern', 'us');
    expect(res2.ok).toBe(false);
    expect(res2.status).toBe(404);
    expect(res2.fallback).toBe('speech_synthesis');
  });

  it('serves GET /api/pronounce over HTTP with cache headers and rejects invalid words', async () => {
    const dir = makeTempDir();
    const db = new WordDatabase(':memory:');
    const mp3 = makeFakeMp3Buffer(1200);
    const pronSvc = new PronunciationService({
      cacheDir: dir,
      fetchImpl: async () =>
        new Response(mp3, { status: 200, headers: { 'content-type': 'audio/mpeg' } }),
    });
    const { handleRequest } = createSqliteApiHandler(db, { pronunciationService: pronSvc });
    const server = http.createServer((req, res) => {
      void handleRequest(req, res);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    try {
      const bad = await fetch(`${base}/api/pronounce?word=../../etc/passwd`);
      expect(bad.status).toBe(400);

      const first = await fetch(`${base}/api/pronounce?word=aurora&accent=us`);
      expect(first.status).toBe(200);
      expect(first.headers.get('content-type')).toBe('audio/mpeg');
      expect(first.headers.get('x-pronunciation-source')).toBe('upstream');
      expect(Buffer.from(await first.arrayBuffer()).length).toBe(1200);

      const second = await fetch(`${base}/api/pronounce?word=aurora&accent=us`);
      expect(second.status).toBe(200);
      expect(second.headers.get('x-pronunciation-source')).toBe('cache');
    } finally {
      await new Promise((resolve) => server.close(resolve));
      db.close();
    }
  });
});
