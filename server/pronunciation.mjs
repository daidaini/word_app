import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_AUDIO_CACHE_DIR = path.resolve(process.cwd(), 'data', 'audio');

const VALID_ACCENTS = new Set(['us', 'uk']);
const FETCH_TIMEOUT_MS = 4500;
const MIN_AUDIO_BYTES = 512;

export function normalizePronounceWord(rawWord) {
  if (typeof rawWord !== 'string') return '';
  return rawWord.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function isValidPronounceWord(word) {
  if (!word || word.length > 80) return false;
  return /^[a-z][a-z\s'-]*$/.test(word);
}

export function normalizeAccent(rawAccent) {
  const accent = typeof rawAccent === 'string' ? rawAccent.trim().toLowerCase() : 'us';
  return VALID_ACCENTS.has(accent) ? accent : 'us';
}

export function buildCacheFilePath(cacheDir, word, accent) {
  const safeAccent = normalizeAccent(accent);
  const slug = word
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 36) || 'word';
  const hash = crypto.createHash('sha256').update(`${safeAccent}:${word}`).digest('hex').slice(0, 10);
  return path.join(cacheDir, safeAccent, `${slug}_${hash}.mp3`);
}

/**
 * Checks that downloaded bytes look like valid audio (MP3 ID3 / MPEG frame sync / Ogg / WAV)
 * rather than an HTML error page or empty response.
 */
export function isPlausibleAudioBuffer(buf) {
  if (!buf || buf.length < MIN_AUDIO_BYTES) return false;
  // ID3 tag ("ID3")
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) return true;
  // MPEG audio frame sync (0xFF 0xE0 mask)
  if (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) return true;
  // Ogg ("OggS")
  if (buf[0] === 0x4f && buf[1] === 0x67 && buf[2] === 0x67 && buf[3] === 0x53) return true;
  // RIFF/WAV ("RIFF")
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46) return true;
  return false;
}

async function fetchWithTimeout(fetchImpl, url, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent': 'RuneSpellingQuest/1.0',
        Accept: 'audio/mpeg, audio/*;q=0.9, application/json;q=0.5',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFromYoudao(fetchImpl, word, accent) {
  const type = accent === 'uk' ? 1 : 2;
  const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=${type}`;
  const res = await fetchWithTimeout(fetchImpl, url);
  if (!res.ok) return null;

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (contentType && !contentType.includes('audio') && !contentType.includes('octet-stream')) {
    return null;
  }

  const buf = Buffer.from(await res.arrayBuffer());
  if (!isPlausibleAudioBuffer(buf)) return null;
  return { buffer: buf, contentType: 'audio/mpeg' };
}

async function fetchFromDictionaryApi(fetchImpl, word, accent) {
  // Free Dictionary API works best for single words
  if (word.includes(' ')) return null;
  const metaUrl = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
  const metaRes = await fetchWithTimeout(fetchImpl, metaUrl);
  if (!metaRes.ok) return null;

  const entries = await metaRes.json();
  if (!Array.isArray(entries)) return null;

  const audioUrls = [];
  for (const entry of entries) {
    const phonetics = Array.isArray(entry?.phonetics) ? entry.phonetics : [];
    for (const p of phonetics) {
      if (typeof p?.audio === 'string' && p.audio.trim()) {
        audioUrls.push(p.audio.trim());
      }
    }
  }
  if (audioUrls.length === 0) return null;

  const preferredTag = accent === 'uk' ? '-uk' : '-us';
  const targetUrl =
    audioUrls.find((u) => u.toLowerCase().includes(preferredTag)) ?? audioUrls[0];

  const audioRes = await fetchWithTimeout(fetchImpl, targetUrl);
  if (!audioRes.ok) return null;

  const buf = Buffer.from(await audioRes.arrayBuffer());
  if (!isPlausibleAudioBuffer(buf)) return null;
  return { buffer: buf, contentType: 'audio/mpeg' };
}

function writeFileAtomic(filePath, buffer) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`;
  fs.writeFileSync(tmpPath, buffer);
  fs.renameSync(tmpPath, filePath);
}

export class PronunciationService {
  constructor(options = {}) {
    this.cacheDir = options.cacheDir || process.env.AUDIO_CACHE_DIR || DEFAULT_AUDIO_CACHE_DIR;
    this.fetchImpl = options.fetchImpl || globalThis.fetch;
  }

  async getAudio(rawWord, rawAccent = 'us') {
    const word = normalizePronounceWord(rawWord);
    const accent = normalizeAccent(rawAccent);

    if (!isValidPronounceWord(word)) {
      return { ok: false, status: 400, error: '无效的英文单词' };
    }

    const cachePath = buildCacheFilePath(this.cacheDir, word, accent);

    // 1. Local disk cache hit
    if (fs.existsSync(cachePath)) {
      try {
        const cached = fs.readFileSync(cachePath);
        if (isPlausibleAudioBuffer(cached)) {
          return {
            ok: true,
            source: 'cache',
            contentType: 'audio/mpeg',
            buffer: cached,
            cachePath,
          };
        }
      } catch {
        // Proceed to re-fetch if cache file cannot be read
      }
    }

    // 2. Fetch authentic human audio from upstream providers
    const providers = [fetchFromYoudao, fetchFromDictionaryApi];
    for (const provider of providers) {
      try {
        const result = await provider(this.fetchImpl, word, accent);
        if (result) {
          try {
            writeFileAtomic(cachePath, result.buffer);
          } catch {
            // Non-fatal: still return audio even if disk cache write fails
          }
          return {
            ok: true,
            source: 'upstream',
            contentType: result.contentType,
            buffer: result.buffer,
            cachePath,
          };
        }
      } catch {
        // Try next provider gracefully
      }
    }

    return {
      ok: false,
      status: 404,
      fallback: 'speech_synthesis',
      error: '未获取到在线真人发音，可降级使用浏览器语音合成',
    };
  }
}
