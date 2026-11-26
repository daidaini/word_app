export interface WordEntry {
  id: string;
  word: string;
  meaning: string;
  createdAt: number;
  totalAttempts: number;
  correctCount: number;
  wrongCount: number;
  inMistakeBook: boolean;
  mistakeStreak: number;
  mistakeHits: number;
  lastPracticedAt: number | null;
  masteredAt: number | null;
}

export type PracticeMode = 'adventure' | 'mistakes' | 'new_words' | 'mastered';

export interface AttemptOutcome {
  updatedEntry: WordEntry;
  isCorrect: boolean;
  wasFirstTryGrace: boolean;
  addedToMistakeBook: boolean;
  removedFromMistakeBook: boolean;
  graduatedFromNewWords: boolean;
  newlyMastered: boolean;
  mistakeStreakAfter: number;
}

export interface SessionRecordItem {
  wordId: string;
  word: string;
  meaning: string;
  typed: string;
  isCorrect: boolean;
  wasFirstTryGrace: boolean;
  addedToMistakeBook: boolean;
  removedFromMistakeBook: boolean;
  graduatedFromNewWords: boolean;
  newlyMastered: boolean;
}

export interface PracticeSession {
  id: string;
  mode: PracticeMode;
  queueIds: string[];
  currentIndex: number;
  records: SessionRecordItem[];
  mistakeDrawProbability: number;
}

export interface AppPersistedState {
  version: number;
  words: WordEntry[];
  cycleSeenIds: string[];
  soundMuted: boolean;
}

export interface WordSlot {
  type: 'letter' | 'separator';
  char: string;
  letterIndex: number; // -1 for separator
}

export interface ImportParseResult {
  entries: Array<{ word: string; meaning: string }>;
  skippedInvalid: number;
  skippedDuplicateInBatch: number;
}
