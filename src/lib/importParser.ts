import type { ImportParseResult, WordEntry } from '../types';
import { createWordEntry } from './defaultWords';
import { extractTargetLetters } from './learningEngine';

function cleanToken(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isValidPair(word: string, meaning: string): boolean {
  return extractTargetLetters(word).length > 0 && meaning.trim().length > 0;
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }

  fields.push(current.trim());
  return fields;
}

function isLikelyHeader(word: string, meaning: string): boolean {
  const w = word.toLowerCase();
  const m = meaning.toLowerCase();
  const wordHeaders = new Set(['word', 'english', 'en', 'term', '单词', '英文', '英文单词']);
  const meaningHeaders = new Set([
    'meaning',
    'chinese',
    'zh',
    'definition',
    'translation',
    '释义',
    '中文',
    '中文释义',
    '翻译',
  ]);
  return wordHeaders.has(w) && meaningHeaders.has(m);
}

function parseTextLine(rawLine: string): { word: string; meaning: string } | null {
  const line = rawLine.trim();
  if (!line || line.startsWith('#') || line.startsWith('//')) {
    return null;
  }

  // 1. Tab-separated
  if (line.includes('\t')) {
    const parts = line.split('\t').map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      return { word: parts[0], meaning: parts.slice(1).join(' ') };
    }
  }

  // 2. CSV (supports quoted values)
  if (line.includes(',')) {
    const parts = parseCsvLine(line);
    if (parts.length >= 2 && isValidPair(parts[0], parts.slice(1).join('，'))) {
      return { word: parts[0], meaning: parts.slice(1).join('，') };
    }
  }

  // 3. Explicit separators: Chinese comma, colon, dash, pipe, equals
  const sepMatch = line.match(/^([A-Za-z][A-Za-z\s'-]*?)\s*(?:[，：:=|]|--|\s-\s|—)\s*(.+)$/);
  if (sepMatch) {
    return { word: sepMatch[1].trim(), meaning: sepMatch[2].trim() };
  }

  // 4. Space-separated English prefix followed by non-ASCII/Chinese meaning
  const spaceMatch = line.match(/^([A-Za-z][A-Za-z'-]*(?:\s+[A-Za-z'-]+)*?)\s+([^\x00-\x7F].*)$/);
  if (spaceMatch) {
    return { word: spaceMatch[1].trim(), meaning: spaceMatch[2].trim() };
  }

  return null;
}

function extractFromJson(parsed: unknown): Array<{ word: string; meaning: string }> | null {
  const items: Array<{ word: string; meaning: string }> = [];

  if (Array.isArray(parsed)) {
    for (const row of parsed) {
      if (row && typeof row === 'object' && !Array.isArray(row)) {
        const obj = row as Record<string, unknown>;
        const word = cleanToken(
          obj.word ?? obj.english ?? obj.en ?? obj.term ?? obj.spelling,
        );
        const meaning = cleanToken(
          obj.meaning ?? obj.chinese ?? obj.zh ?? obj.definition ?? obj.translation ?? obj.cn,
        );
        items.push({ word, meaning });
      } else if (Array.isArray(row) && row.length >= 2) {
        items.push({ word: cleanToken(row[0]), meaning: cleanToken(row[1]) });
      }
    }
    return items;
  }

  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.words)) {
      return extractFromJson(obj.words);
    }
    for (const [key, val] of Object.entries(obj)) {
      if (typeof val === 'string') {
        items.push({ word: key.trim(), meaning: val.trim() });
      }
    }
    return items;
  }

  return null;
}

/**
 * Parses CSV, JSON, or plain-text vocabulary batches into clean (word, meaning) pairs.
 */
export function parseVocabularyBatch(rawInput: string): ImportParseResult {
  const cleaned = rawInput.replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    return { entries: [], skippedInvalid: 0, skippedDuplicateInBatch: 0 };
  }

  let rawCandidates: Array<{ word: string; meaning: string }> = [];
  let skippedInvalid = 0;

  // Attempt JSON first when input starts with '[' or '{'
  let parsedAsJson = false;
  if (cleaned.startsWith('[') || cleaned.startsWith('{')) {
    try {
      const jsonVal = JSON.parse(cleaned);
      const extracted = extractFromJson(jsonVal);
      if (extracted) {
        rawCandidates = extracted;
        parsedAsJson = true;
      }
    } catch {
      // Fall through to line-based CSV/text parser
    }
  }

  if (!parsedAsJson) {
    const lines = cleaned.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i].trim();
      if (!line || line.startsWith('#') || line.startsWith('//')) {
        continue;
      }
      const pair = parseTextLine(line);
      if (!pair) {
        skippedInvalid += 1;
        continue;
      }
      if (i === 0 && isLikelyHeader(pair.word, pair.meaning)) {
        continue;
      }
      rawCandidates.push(pair);
    }
  }

  const seenKeys = new Set<string>();
  const entries: Array<{ word: string; meaning: string }> = [];
  let skippedDuplicateInBatch = 0;

  for (const candidate of rawCandidates) {
    if (!isValidPair(candidate.word, candidate.meaning)) {
      skippedInvalid += 1;
      continue;
    }
    const key = candidate.word.trim().toLowerCase();
    if (seenKeys.has(key)) {
      skippedDuplicateInBatch += 1;
      continue;
    }
    seenKeys.add(key);
    entries.push({
      word: candidate.word.trim(),
      meaning: candidate.meaning.trim(),
    });
  }

  return { entries, skippedInvalid, skippedDuplicateInBatch };
}

export interface MergeVocabularyResult {
  nextWords: WordEntry[];
  addedCount: number;
  skippedExisting: number;
}

export function mergeImportedWords(
  existingWords: WordEntry[],
  imported: Array<{ word: string; meaning: string }>,
): MergeVocabularyResult {
  const existingKeys = new Set(existingWords.map((w) => w.word.trim().toLowerCase()));
  const nextWords = [...existingWords];
  let addedCount = 0;
  let skippedExisting = 0;
  const now = Date.now();

  for (let i = 0; i < imported.length; i += 1) {
    const item = imported[i];
    const key = item.word.trim().toLowerCase();
    if (existingKeys.has(key)) {
      skippedExisting += 1;
      continue;
    }
    existingKeys.add(key);
    nextWords.push(createWordEntry(item.word, item.meaning, undefined, now + i));
    addedCount += 1;
  }

  return { nextWords, addedCount, skippedExisting };
}

export function exportWordsToCsv(words: WordEntry[]): string {
  const escape = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const rows = ['word,meaning', ...words.map((w) => `${escape(w.word)},${escape(w.meaning)}`)];
  return rows.join('\n');
}

export function exportWordsToJson(words: WordEntry[]): string {
  const payload = words.map((w) => ({
    word: w.word,
    meaning: w.meaning,
  }));
  return JSON.stringify(payload, null, 2);
}
