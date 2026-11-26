import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createSqliteApiHandler } from './api.mjs';
import { WordDatabase } from './db.mjs';

const tempDirs = [];

function makeTempDbPath() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'word-app-sqlite-'));
  tempDirs.push(dir);
  return path.join(dir, 'words.sqlite');
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('SQLite WordDatabase persistence', () => {
  it('seeds 24 starter words once and persists CRUD, progress, and meta across restarts', () => {
    const dbPath = makeTempDbPath();
    const db1 = new WordDatabase(dbPath);
    expect(db1.listWords()).toHaveLength(24);

    // Add a custom word
    const added = db1.addWord('triforce', '圣三角');
    expect(added.ok).toBe(true);
    expect(db1.listWords()).toHaveLength(25);

    // Duplicate check (case-insensitive)
    const dup = db1.addWord('TriForce', '重复');
    expect(dup.ok).toBe(false);
    expect(dup.status).toBe(409);

    // Save learning progress (mastered word)
    const saved = db1.saveWordProgress(added.entry.id, {
      ...added.entry,
      totalAttempts: 3,
      correctCount: 3,
      wrongCount: 0,
      inMistakeBook: false,
      mistakeStreak: 0,
      mistakeHits: 0,
      lastPracticedAt: 1700000000000,
      masteredAt: 1700000000000,
    });
    expect(saved.ok).toBe(true);
    expect(saved.entry.masteredAt).toBe(1700000000000);

    // Update meta
    db1.setCycleSeenIds([added.entry.id]);
    db1.setSoundMuted(true);
    db1.close();

    // Re-open the exact same SQLite file from disk
    const db2 = new WordDatabase(dbPath);
    const state = db2.getState();
    expect(state.words).toHaveLength(25);
    const reloaded = db2.getWordById(added.entry.id);
    expect(reloaded?.word).toBe('triforce');
    expect(reloaded?.totalAttempts).toBe(3);
    expect(reloaded?.masteredAt).toBe(1700000000000);
    expect(state.cycleSeenIds).toEqual([added.entry.id]);
    expect(state.soundMuted).toBe(true);

    // Clearing all words should remain empty on subsequent restart (no unexpected re-seed)
    db2.replaceWords([]);
    expect(db2.listWords()).toHaveLength(0);
    db2.close();

    const db3 = new WordDatabase(dbPath);
    expect(db3.listWords()).toHaveLength(0);
    db3.close();
  });

  it('batch imports words atomically with case-insensitive deduplication', () => {
    const db = new WordDatabase(':memory:');
    const result = db.importWords([
      { word: 'Compass', meaning: '重复示例词' },
      { word: 'hyrule', meaning: '海拉鲁' },
      { word: 'HYRULE', meaning: '批内重复' },
      { word: 'ocarina', meaning: '陶笛' },
    ]);
    expect(result.addedCount).toBe(2);
    expect(result.skippedExisting).toBe(2);
    expect(result.words).toHaveLength(26);
    db.close();
  });
});

describe('SQLite REST API handler', () => {
  it('handles full lifecycle over HTTP endpoints', async () => {
    const dbPath = makeTempDbPath();
    const db = new WordDatabase(dbPath);
    const { handleRequest } = createSqliteApiHandler(db);

    const server = http.createServer((req, res) => {
      void handleRequest(req, res);
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    try {
      // GET /api/state
      const stateRes = await fetch(`${base}/api/state`);
      expect(stateRes.status).toBe(200);
      const state = await stateRes.json();
      expect(state.words).toHaveLength(24);
      expect(state.storageEngine).toBe('sqlite');

      // POST /api/words
      const addRes = await fetch(`${base}/api/words`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word: 'zelda', meaning: '塞尔达' }),
      });
      expect(addRes.status).toBe(201);
      const { entry } = await addRes.json();
      expect(entry.word).toBe('zelda');

      // PUT /api/words/:id
      const editRes = await fetch(`${base}/api/words/${encodeURIComponent(entry.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word: 'zelda', meaning: '塞尔达公主' }),
      });
      expect(editRes.status).toBe(200);
      expect((await editRes.json()).entry.meaning).toBe('塞尔达公主');

      // PATCH /api/words/:id/progress
      const progRes = await fetch(`${base}/api/words/${encodeURIComponent(entry.id)}/progress`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entry: {
            ...entry,
            totalAttempts: 2,
            wrongCount: 1,
            inMistakeBook: true,
            mistakeHits: 1,
          },
        }),
      });
      expect(progRes.status).toBe(200);
      const progData = await progRes.json();
      expect(progData.entry.inMistakeBook).toBe(true);
      expect(progData.entry.mistakeHits).toBe(1);

      // DELETE /api/words/:id
      const delRes = await fetch(`${base}/api/words/${encodeURIComponent(entry.id)}`, {
        method: 'DELETE',
      });
      expect(delRes.status).toBe(200);

      const finalState = await (await fetch(`${base}/api/state`)).json();
      expect(finalState.words).toHaveLength(24);
    } finally {
      await new Promise((resolve) => server.close(resolve));
      db.close();
    }
  });
});
