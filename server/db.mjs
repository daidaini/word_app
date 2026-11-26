import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { STARTER_WORDS } from './starterWords.mjs';

export const DEFAULT_DB_PATH = path.resolve(process.cwd(), 'data', 'words.sqlite');

function hasLatinLetter(word) {
  return /[a-zA-Z]/.test(word);
}

function makeWordId(now) {
  return `w_${now}_${Math.random().toString(36).slice(2, 9)}`;
}

function rowToWordEntry(row) {
  return {
    id: row.id,
    word: row.word,
    meaning: row.meaning,
    createdAt: Number(row.created_at),
    totalAttempts: Number(row.total_attempts),
    correctCount: Number(row.correct_count),
    wrongCount: Number(row.wrong_count),
    inMistakeBook: Boolean(row.in_mistake_book),
    mistakeStreak: Number(row.mistake_streak),
    mistakeHits: Number(row.mistake_hits),
    lastPracticedAt: row.last_practiced_at === null ? null : Number(row.last_practiced_at),
    masteredAt: row.mastered_at === null ? null : Number(row.mastered_at),
  };
}

export class WordDatabase {
  constructor(dbPath = process.env.SQLITE_DB_PATH || DEFAULT_DB_PATH) {
    this.dbPath = dbPath;
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.initSchema();
    this.seedIfFirstRun();
  }

  initSchema() {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS words (
        id TEXT PRIMARY KEY,
        word TEXT NOT NULL,
        meaning TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        total_attempts INTEGER NOT NULL DEFAULT 0,
        correct_count INTEGER NOT NULL DEFAULT 0,
        wrong_count INTEGER NOT NULL DEFAULT 0,
        in_mistake_book INTEGER NOT NULL DEFAULT 0,
        mistake_streak INTEGER NOT NULL DEFAULT 0,
        mistake_hits INTEGER NOT NULL DEFAULT 0,
        last_practiced_at INTEGER,
        mastered_at INTEGER
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_words_lower_word ON words (LOWER(word));

      CREATE TABLE IF NOT EXISTS app_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
  }

  runInTransaction(fn) {
    this.db.exec('BEGIN');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  getMeta(key, fallback = null) {
    const row = this.db.prepare('SELECT value FROM app_meta WHERE key = ?').get(key);
    return row ? row.value : fallback;
  }

  setMeta(key, value) {
    this.db
      .prepare(
        'INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      )
      .run(key, String(value));
  }

  seedIfFirstRun() {
    if (this.getMeta('seeded') === '1') {
      return;
    }
    const baseTime = Date.now();
    this.runInTransaction(() => {
      const insert = this.db.prepare(`
        INSERT OR IGNORE INTO words (
          id, word, meaning, created_at,
          total_attempts, correct_count, wrong_count,
          in_mistake_book, mistake_streak, mistake_hits,
          last_practiced_at, mastered_at
        ) VALUES (?, ?, ?, ?, 0, 0, 0, 0, 0, 0, NULL, NULL)
      `);
      STARTER_WORDS.forEach((item, idx) => {
        insert.run(
          `starter_${idx + 1}_${item.word}`,
          item.word,
          item.meaning,
          baseTime - (STARTER_WORDS.length - idx),
        );
      });
      this.setMeta('seeded', '1');
      this.setMeta('cycle_seen_ids', '[]');
      this.setMeta('sound_muted', '0');
    });
  }

  listWords() {
    const rows = this.db
      .prepare('SELECT * FROM words ORDER BY created_at DESC, rowid DESC')
      .all();
    return rows.map(rowToWordEntry);
  }

  getWordById(id) {
    const row = this.db.prepare('SELECT * FROM words WHERE id = ?').get(id);
    return row ? rowToWordEntry(row) : null;
  }

  getCycleSeenIds() {
    const raw = this.getMeta('cycle_seen_ids', '[]');
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }

  setCycleSeenIds(ids) {
    const clean = Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
    this.setMeta('cycle_seen_ids', JSON.stringify(clean));
  }

  getSoundMuted() {
    return this.getMeta('sound_muted', '0') === '1';
  }

  setSoundMuted(muted) {
    this.setMeta('sound_muted', muted ? '1' : '0');
  }

  getState() {
    return {
      version: 1,
      words: this.listWords(),
      cycleSeenIds: this.getCycleSeenIds(),
      soundMuted: this.getSoundMuted(),
      storageEngine: 'sqlite',
      dbPath: this.dbPath,
    };
  }

  addWord(rawWord, rawMeaning) {
    const word = typeof rawWord === 'string' ? rawWord.trim() : '';
    const meaning = typeof rawMeaning === 'string' ? rawMeaning.trim() : '';

    if (!hasLatinLetter(word)) {
      return { ok: false, status: 400, error: '请输入有效的英文单词（需包含英文字母）' };
    }
    if (!meaning) {
      return { ok: false, status: 400, error: '请输入中文释义' };
    }

    const existing = this.db
      .prepare('SELECT id FROM words WHERE LOWER(word) = LOWER(?)')
      .get(word);
    if (existing) {
      return { ok: false, status: 409, error: `词库中已存在「${word}」` };
    }

    const now = Date.now();
    const id = makeWordId(now);
    this.db
      .prepare(`
        INSERT INTO words (
          id, word, meaning, created_at,
          total_attempts, correct_count, wrong_count,
          in_mistake_book, mistake_streak, mistake_hits,
          last_practiced_at, mastered_at
        ) VALUES (?, ?, ?, ?, 0, 0, 0, 0, 0, 0, NULL, NULL)
      `)
      .run(id, word, meaning, now);

    return { ok: true, entry: this.getWordById(id) };
  }

  updateWord(id, rawWord, rawMeaning) {
    const current = this.getWordById(id);
    if (!current) {
      return { ok: false, status: 404, error: '未找到该词条' };
    }
    const word = typeof rawWord === 'string' ? rawWord.trim() : '';
    const meaning = typeof rawMeaning === 'string' ? rawMeaning.trim() : '';

    if (!hasLatinLetter(word)) {
      return { ok: false, status: 400, error: '英文单词需包含有效字母' };
    }
    if (!meaning) {
      return { ok: false, status: 400, error: '中文释义不能为空' };
    }

    const duplicate = this.db
      .prepare('SELECT id FROM words WHERE LOWER(word) = LOWER(?) AND id != ?')
      .get(word, id);
    if (duplicate) {
      return { ok: false, status: 409, error: `词库中已存在「${word}」` };
    }

    this.db
      .prepare('UPDATE words SET word = ?, meaning = ? WHERE id = ?')
      .run(word, meaning, id);

    return { ok: true, entry: this.getWordById(id) };
  }

  saveWordProgress(id, entry) {
    const current = this.getWordById(id);
    if (!current) {
      return { ok: false, status: 404, error: '未找到该词条' };
    }

    this.db
      .prepare(`
        UPDATE words
        SET
          total_attempts = ?,
          correct_count = ?,
          wrong_count = ?,
          in_mistake_book = ?,
          mistake_streak = ?,
          mistake_hits = ?,
          last_practiced_at = ?,
          mastered_at = ?
        WHERE id = ?
      `)
      .run(
        Number(entry.totalAttempts ?? current.totalAttempts),
        Number(entry.correctCount ?? current.correctCount),
        Number(entry.wrongCount ?? current.wrongCount),
        entry.inMistakeBook ? 1 : 0,
        Number(entry.mistakeStreak ?? current.mistakeStreak),
        Number(entry.mistakeHits ?? current.mistakeHits),
        entry.lastPracticedAt === null || entry.lastPracticedAt === undefined
          ? null
          : Number(entry.lastPracticedAt),
        entry.masteredAt === null || entry.masteredAt === undefined
          ? null
          : Number(entry.masteredAt),
        id,
      );

    return { ok: true, entry: this.getWordById(id) };
  }

  deleteWord(id) {
    return this.runInTransaction(() => {
      const info = this.db.prepare('DELETE FROM words WHERE id = ?').run(id);
      if (info.changes > 0) {
        const nextSeen = this.getCycleSeenIds().filter((seenId) => seenId !== id);
        this.setCycleSeenIds(nextSeen);
      }
      return info.changes > 0;
    });
  }

  importWords(entries) {
    const list = Array.isArray(entries) ? entries : [];
    let addedCount = 0;
    let skippedExisting = 0;

    this.runInTransaction(() => {
      const existingRows = this.db.prepare('SELECT LOWER(word) AS w FROM words').all();
      const existingSet = new Set(existingRows.map((r) => r.w));

      const insert = this.db.prepare(`
        INSERT INTO words (
          id, word, meaning, created_at,
          total_attempts, correct_count, wrong_count,
          in_mistake_book, mistake_streak, mistake_hits,
          last_practiced_at, mastered_at
        ) VALUES (?, ?, ?, ?, 0, 0, 0, 0, 0, 0, NULL, NULL)
      `);

      const now = Date.now();
      list.forEach((item, idx) => {
        const word = typeof item?.word === 'string' ? item.word.trim() : '';
        const meaning = typeof item?.meaning === 'string' ? item.meaning.trim() : '';
        if (!hasLatinLetter(word) || !meaning) {
          return;
        }
        const key = word.toLowerCase();
        if (existingSet.has(key)) {
          skippedExisting += 1;
          return;
        }
        existingSet.add(key);
        insert.run(makeWordId(now + idx), word, meaning, now + idx);
        addedCount += 1;
      });
    });

    return {
      addedCount,
      skippedExisting,
      words: this.listWords(),
    };
  }

  replaceWords(nextWords) {
    const list = Array.isArray(nextWords) ? nextWords : [];
    return this.runInTransaction(() => {
      this.db.exec('DELETE FROM words');
      const insert = this.db.prepare(`
        INSERT OR IGNORE INTO words (
          id, word, meaning, created_at,
          total_attempts, correct_count, wrong_count,
          in_mistake_book, mistake_streak, mistake_hits,
          last_practiced_at, mastered_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const validIds = new Set();
      for (const w of list) {
        if (!w || typeof w.word !== 'string' || typeof w.meaning !== 'string') continue;
        const word = w.word.trim();
        const meaning = w.meaning.trim();
        if (!hasLatinLetter(word) || !meaning) continue;
        const id = typeof w.id === 'string' && w.id ? w.id : makeWordId(Date.now());
        insert.run(
          id,
          word,
          meaning,
          Number(w.createdAt ?? Date.now()),
          Number(w.totalAttempts ?? 0),
          Number(w.correctCount ?? 0),
          Number(w.wrongCount ?? 0),
          w.inMistakeBook ? 1 : 0,
          Number(w.mistakeStreak ?? 0),
          Number(w.mistakeHits ?? 0),
          w.lastPracticedAt == null ? null : Number(w.lastPracticedAt),
          w.masteredAt == null ? null : Number(w.masteredAt),
        );
        validIds.add(id);
      }

      const nextSeen = this.getCycleSeenIds().filter((id) => validIds.has(id));
      this.setCycleSeenIds(nextSeen);
      return this.listWords();
    });
  }

  loadStarterDeck() {
    const baseTime = Date.now();
    return this.runInTransaction(() => {
      this.db.exec('DELETE FROM words');
      const insert = this.db.prepare(`
        INSERT INTO words (
          id, word, meaning, created_at,
          total_attempts, correct_count, wrong_count,
          in_mistake_book, mistake_streak, mistake_hits,
          last_practiced_at, mastered_at
        ) VALUES (?, ?, ?, ?, 0, 0, 0, 0, 0, 0, NULL, NULL)
      `);
      STARTER_WORDS.forEach((item, idx) => {
        insert.run(
          `starter_${idx + 1}_${item.word}`,
          item.word,
          item.meaning,
          baseTime - (STARTER_WORDS.length - idx),
        );
      });
      this.setMeta('seeded', '1');
      this.setCycleSeenIds([]);
      return this.listWords();
    });
  }

  close() {
    this.db.close();
  }
}
