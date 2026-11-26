import type {
  AttemptOutcome,
  PracticeMode,
  WordEntry,
  WordSlot,
} from '../types';

export const DEFAULT_SESSION_SIZE = 20;
export const NEW_WORD_GRADUATION_ATTEMPTS = 3;
export const MISTAKE_CLEAR_STREAK = 3;

export const MIN_MISTAKE_PROBABILITY = 0.3;
export const BASE_MISTAKE_PROBABILITY = 0.35;
export const MAX_MISTAKE_PROBABILITY = 0.6;

/**
 * Extracts only A-Z letters in lowercase for spelling comparison.
 * Spaces, hyphens, or apostrophes act as visual separators and are skipped when typing.
 */
export function extractTargetLetters(word: string): string {
  return word.toLowerCase().replace(/[^a-z]/g, '');
}

/**
 * Builds visual slots for a word, separating interactive letter slots from separators.
 */
export function buildWordSlots(word: string): WordSlot[] {
  const slots: WordSlot[] = [];
  let letterIndex = 0;

  for (const ch of word.trim()) {
    if (/[a-zA-Z]/.test(ch)) {
      slots.push({
        type: 'letter',
        char: ch.toLowerCase(),
        letterIndex,
      });
      letterIndex += 1;
    } else {
      slots.push({
        type: 'separator',
        char: ch,
        letterIndex: -1,
      });
    }
  }

  return slots;
}

/**
 * Whether a word currently belongs to the New Words Book (新词本).
 * Words start with 0 attempts and leave the New Words Book once totalAttempts reaches 3.
 */
export function isNewWord(entry: WordEntry): boolean {
  return entry.totalAttempts < NEW_WORD_GRADUATION_ATTEMPTS;
}

/**
 * Whether a word has never been practiced before (eligible for first-try grace protection).
 */
export function isFirstEncounter(entry: WordEntry): boolean {
  return entry.totalAttempts === 0;
}

export function getNewWords(words: WordEntry[]): WordEntry[] {
  return words.filter(isNewWord);
}

export function getMistakeWords(words: WordEntry[]): WordEntry[] {
  return words.filter((w) => w.inMistakeBook);
}

/**
 * Whether a word belongs to the Mastered Words collection (已学会):
 * graduated from New Words (totalAttempts >= 3) and not currently in the Mistake Book.
 */
export function isMasteredWord(entry: WordEntry): boolean {
  return entry.totalAttempts >= NEW_WORD_GRADUATION_ATTEMPTS && !entry.inMistakeBook;
}

export function getMasteredWords(words: WordEntry[]): WordEntry[] {
  return words.filter(isMasteredWord);
}

/**
 * Resets a word back to fresh learning state (e.g. when user wants to re-learn a mastered word).
 */
export function resetWordProgress(entry: WordEntry): WordEntry {
  return {
    ...entry,
    totalAttempts: 0,
    correctCount: 0,
    wrongCount: 0,
    inMistakeBook: false,
    mistakeStreak: 0,
    mistakeHits: 0,
    lastPracticedAt: null,
    masteredAt: null,
  };
}

/**
 * Checks whether typed letters match the target English word (case-insensitive).
 */
export function evaluateSpelling(targetWord: string, typedLetters: string): boolean {
  const expected = extractTargetLetters(targetWord);
  const actual = extractTargetLetters(typedLetters);
  return expected.length > 0 && expected === actual;
}

/**
 * Applies the exact learning state transition rules after a single attempt:
 * - New Words Book (新词本):
 *   - Starts at 0 attempts; removed once totalAttempts >= 3.
 *   - First-try grace rule: if totalAttempts === 0 and wrong, NOT added to Mistake Book.
 *   - From subsequent attempts (totalAttempts >= 1), wrong answers enter Mistake Book.
 * - Mistake Book (错题本):
 *   - Added when a non-first-encounter word is answered wrong.
 *   - Removed automatically after 3 consecutive correct answers (mistakeStreak === 3).
 *   - Any wrong answer while in Mistake Book resets mistakeStreak to 0.
 */
export function recordAttempt(
  entry: WordEntry,
  isCorrect: boolean,
  now: number = Date.now(),
): AttemptOutcome {
  const prevAttempts = entry.totalAttempts;
  const nextAttempts = prevAttempts + 1;
  const wasNewBefore = prevAttempts < NEW_WORD_GRADUATION_ATTEMPTS;
  const wasMasteredBefore = isMasteredWord(entry);
  const graduatedFromNewWords = wasNewBefore && nextAttempts >= NEW_WORD_GRADUATION_ATTEMPTS;

  let inMistakeBook = entry.inMistakeBook;
  let mistakeStreak = entry.mistakeStreak;
  let mistakeHits = entry.mistakeHits;
  let wasFirstTryGrace = false;
  let addedToMistakeBook = false;
  let removedFromMistakeBook = false;

  if (isCorrect) {
    if (entry.inMistakeBook) {
      const nextStreak = entry.mistakeStreak + 1;
      if (nextStreak >= MISTAKE_CLEAR_STREAK) {
        inMistakeBook = false;
        mistakeStreak = 0;
        removedFromMistakeBook = true;
      } else {
        inMistakeBook = true;
        mistakeStreak = nextStreak;
      }
    }
  } else {
    if (prevAttempts === 0) {
      // First-try grace rule for never-practiced new words
      wasFirstTryGrace = true;
      inMistakeBook = false;
      mistakeStreak = 0;
    } else {
      if (!entry.inMistakeBook) {
        addedToMistakeBook = true;
      }
      inMistakeBook = true;
      mistakeStreak = 0;
      mistakeHits = entry.mistakeHits + 1;
    }
  }

  const isMasteredNow = nextAttempts >= NEW_WORD_GRADUATION_ATTEMPTS && !inMistakeBook;
  const newlyMastered = !wasMasteredBefore && isMasteredNow;
  const masteredAt = isMasteredNow
    ? (entry.masteredAt ?? now)
    : null;

  const updatedEntry: WordEntry = {
    ...entry,
    totalAttempts: nextAttempts,
    correctCount: entry.correctCount + (isCorrect ? 1 : 0),
    wrongCount: entry.wrongCount + (isCorrect ? 0 : 1),
    inMistakeBook,
    mistakeStreak,
    mistakeHits,
    lastPracticedAt: now,
    masteredAt,
  };

  return {
    updatedEntry,
    isCorrect,
    wasFirstTryGrace,
    addedToMistakeBook,
    removedFromMistakeBook,
    graduatedFromNewWords,
    newlyMastered,
    mistakeStreakAfter: mistakeStreak,
  };
}

/**
 * Dynamically calculates probability of drawing from the Mistake Book on each question slot.
 * Starts around 35%, scales up with backlog ratio and average mistake frequency, clamped to [0.30, 0.60].
 */
export function computeMistakeDrawProbability(
  allWords: WordEntry[],
  mistakePool: WordEntry[],
): number {
  if (mistakePool.length === 0 || allWords.length === 0) {
    return 0;
  }

  const backlogRatio = mistakePool.length / Math.max(1, allWords.length);
  const backlogBoost = Math.min(0.15, backlogRatio * 0.45);

  const avgHits =
    mistakePool.reduce((sum, w) => sum + Math.max(1, w.mistakeHits), 0) /
    mistakePool.length;
  const severityBoost = Math.min(0.1, Math.max(0, avgHits - 1) * 0.035);

  const raw = BASE_MISTAKE_PROBABILITY + backlogBoost + severityBoost;
  return Math.max(MIN_MISTAKE_PROBABILITY, Math.min(MAX_MISTAKE_PROBABILITY, raw));
}

function mistakeWeight(entry: WordEntry): number {
  const hits = Math.max(1, entry.mistakeHits);
  const remainingToClear = Math.max(1, MISTAKE_CLEAR_STREAK - entry.mistakeStreak);
  return 1 + hits * 0.8 + remainingToClear * 0.4;
}

function pickWeightedIndex<T>(
  items: T[],
  weightFn: (item: T) => number,
  rng: () => number,
): number {
  const weights = items.map((item) => Math.max(0.01, weightFn(item)));
  const total = weights.reduce((a, b) => a + b, 0);
  let target = rng() * total;
  for (let i = 0; i < items.length; i += 1) {
    target -= weights[i];
    if (target <= 0) {
      return i;
    }
  }
  return items.length - 1;
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface BuildSessionOptions {
  mode?: PracticeMode;
  sessionSize?: number;
  cycleSeenIds?: string[];
  rng?: () => number;
}

export interface BuildSessionOutput {
  queueIds: string[];
  nextCycleSeenIds: string[];
  cycleWasReset: boolean;
  mistakeDrawProbability: number;
}

/**
 * Generates a practice session queue (default up to 20 unique words; fewer if fewer remain).
 * In 'adventure' mode, dynamically mixes Mistake Book words with remaining vocabulary words
 * according to computeMistakeDrawProbability.
 */
export function buildPracticeSession(
  words: WordEntry[],
  options: BuildSessionOptions = {},
): BuildSessionOutput {
  const mode = options.mode ?? 'adventure';
  const sessionSize = Math.max(1, options.sessionSize ?? DEFAULT_SESSION_SIZE);
  const rng = options.rng ?? Math.random;
  const existingSeen = new Set(options.cycleSeenIds ?? []);

  if (words.length === 0) {
    return {
      queueIds: [],
      nextCycleSeenIds: [],
      cycleWasReset: false,
      mistakeDrawProbability: 0,
    };
  }

  if (mode === 'mistakes') {
    const pool = [...getMistakeWords(words)];
    const targetCount = Math.min(sessionSize, pool.length);
    const picked: string[] = [];
    while (picked.length < targetCount && pool.length > 0) {
      const idx = pickWeightedIndex(pool, mistakeWeight, rng);
      picked.push(pool[idx].id);
      pool.splice(idx, 1);
    }
    return {
      queueIds: picked,
      nextCycleSeenIds: [...existingSeen],
      cycleWasReset: false,
      mistakeDrawProbability: picked.length > 0 ? 1 : 0,
    };
  }

  if (mode === 'new_words') {
    const newPool = getNewWords(words);
    const unseenFirst = shuffleWithRng(
      newPool.filter((w) => w.totalAttempts === 0),
      rng,
    );
    const inProgress = shuffleWithRng(
      newPool.filter((w) => w.totalAttempts > 0),
      rng,
    );
    const ordered = [...unseenFirst, ...inProgress].slice(0, sessionSize);
    return {
      queueIds: ordered.map((w) => w.id),
      nextCycleSeenIds: [...existingSeen],
      cycleWasReset: false,
      mistakeDrawProbability: 0,
    };
  }

  if (mode === 'mastered') {
    const masteredPool = getMasteredWords(words);
    const ordered = shuffleWithRng(masteredPool, rng).slice(0, sessionSize);
    return {
      queueIds: ordered.map((w) => w.id),
      nextCycleSeenIds: [...existingSeen],
      cycleWasReset: false,
      mistakeDrawProbability: 0,
    };
  }

  // Standard 'adventure' mode
  const allMistakes = getMistakeWords(words);
  const allRegular = words.filter((w) => !w.inMistakeBook);

  let cycleWasReset = false;
  let remainingRegular = allRegular.filter((w) => !existingSeen.has(w.id));

  // If all non-mistake words in the current cycle have been practiced, start a fresh cycle
  if (allRegular.length > 0 && remainingRegular.length === 0) {
    cycleWasReset = true;
    existingSeen.clear();
    remainingRegular = [...allRegular];
  }

  const remainingMistakes = [...allMistakes];
  const initialMistakeProb = computeMistakeDrawProbability(words, remainingMistakes);
  const eligibleCount = remainingMistakes.length + remainingRegular.length;
  const targetCount = Math.min(sessionSize, eligibleCount);

  const queueIds: string[] = [];
  const nextSeen = new Set(existingSeen);

  // Shuffle regular pool once so selection is varied, lightly favoring never-practiced words first
  const freshNewRegular = shuffleWithRng(
    remainingRegular.filter((w) => w.totalAttempts === 0),
    rng,
  );
  const practicedRegular = shuffleWithRng(
    remainingRegular.filter((w) => w.totalAttempts > 0),
    rng,
  );
  const regularPool = [...freshNewRegular, ...practicedRegular];

  while (queueIds.length < targetCount) {
    const hasMistakes = remainingMistakes.length > 0;
    const hasRegular = regularPool.length > 0;

    if (!hasMistakes && !hasRegular) {
      break;
    }

    let drawFromMistakes = false;
    if (hasMistakes && hasRegular) {
      const prob = computeMistakeDrawProbability(words, remainingMistakes);
      drawFromMistakes = rng() < prob;
    } else if (hasMistakes) {
      drawFromMistakes = true;
    }

    if (drawFromMistakes) {
      const idx = pickWeightedIndex(remainingMistakes, mistakeWeight, rng);
      const chosen = remainingMistakes.splice(idx, 1)[0];
      queueIds.push(chosen.id);
    } else {
      // Pick uniformly from front half or random slot in regularPool
      const idx = Math.floor(rng() * regularPool.length);
      const chosen = regularPool.splice(idx, 1)[0];
      queueIds.push(chosen.id);
      nextSeen.add(chosen.id);
    }
  }

  return {
    queueIds,
    nextCycleSeenIds: [...nextSeen],
    cycleWasReset,
    mistakeDrawProbability: initialMistakeProb,
  };
}
