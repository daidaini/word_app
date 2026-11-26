import { describe, expect, it } from 'vitest';
import { createWordEntry } from './defaultWords';
import {
  buildPracticeSession,
  buildWordSlots,
  computeMistakeDrawProbability,
  DEFAULT_SESSION_SIZE,
  evaluateSpelling,
  getMasteredWords,
  isFirstEncounter,
  isMasteredWord,
  isNewWord,
  recordAttempt,
  resetWordProgress,
} from './learningEngine';
import type { WordEntry } from '../types';

function makeDeterministicRng(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('Learning state transitions (新词本 & 错题本)', () => {
  it('starts new words with 0 attempts and removes from 新词本 after 3 total attempts', () => {
    let entry = createWordEntry('compass', '指南针', 'w1');
    expect(isNewWord(entry)).toBe(true);
    expect(isFirstEncounter(entry)).toBe(true);

    // Attempt 1 (correct)
    let res = recordAttempt(entry, true);
    entry = res.updatedEntry;
    expect(entry.totalAttempts).toBe(1);
    expect(isNewWord(entry)).toBe(true);
    expect(res.graduatedFromNewWords).toBe(false);

    // Attempt 2 (correct)
    res = recordAttempt(entry, true);
    entry = res.updatedEntry;
    expect(entry.totalAttempts).toBe(2);
    expect(isNewWord(entry)).toBe(true);
    expect(res.graduatedFromNewWords).toBe(false);

    // Attempt 3 (correct) -> graduates from New Words Book
    res = recordAttempt(entry, true);
    entry = res.updatedEntry;
    expect(entry.totalAttempts).toBe(3);
    expect(isNewWord(entry)).toBe(false);
    expect(res.graduatedFromNewWords).toBe(true);
  });

  it('applies 新词容错规则: first-ever wrong answer does NOT enter 错题本, subsequent wrong answers DO', () => {
    let entry = createWordEntry('lantern', '灯笼', 'w2');

    // Attempt 1: wrong -> first-try grace applies!
    let res = recordAttempt(entry, false);
    entry = res.updatedEntry;
    expect(res.wasFirstTryGrace).toBe(true);
    expect(res.addedToMistakeBook).toBe(false);
    expect(entry.inMistakeBook).toBe(false);
    expect(entry.totalAttempts).toBe(1);
    expect(isNewWord(entry)).toBe(true);

    // Attempt 2: wrong -> no longer first encounter, enters Mistake Book!
    res = recordAttempt(entry, false);
    entry = res.updatedEntry;
    expect(res.wasFirstTryGrace).toBe(false);
    expect(res.addedToMistakeBook).toBe(true);
    expect(entry.inMistakeBook).toBe(true);
    expect(entry.mistakeStreak).toBe(0);
    expect(entry.mistakeHits).toBe(1);
    expect(entry.totalAttempts).toBe(2);
  });

  it('removes a word from 错题本 after 3 consecutive correct answers, resetting streak on any mistake', () => {
    let entry = createWordEntry('courage', '勇气', 'w3');

    // Make it practiced once, then fail -> enters Mistake Book
    entry = recordAttempt(entry, true).updatedEntry;
    entry = recordAttempt(entry, false).updatedEntry;
    expect(entry.inMistakeBook).toBe(true);
    expect(entry.mistakeStreak).toBe(0);

    // Correct #1
    let res = recordAttempt(entry, true);
    entry = res.updatedEntry;
    expect(entry.inMistakeBook).toBe(true);
    expect(entry.mistakeStreak).toBe(1);
    expect(res.removedFromMistakeBook).toBe(false);

    // Correct #2
    res = recordAttempt(entry, true);
    entry = res.updatedEntry;
    expect(entry.inMistakeBook).toBe(true);
    expect(entry.mistakeStreak).toBe(2);
    expect(res.removedFromMistakeBook).toBe(false);

    // Wrong in the middle -> resets consecutive streak to 0!
    res = recordAttempt(entry, false);
    entry = res.updatedEntry;
    expect(entry.inMistakeBook).toBe(true);
    expect(entry.mistakeStreak).toBe(0);
    expect(entry.mistakeHits).toBe(2);

    // Now 3 consecutive correct answers -> auto-removed from Mistake Book!
    entry = recordAttempt(entry, true).updatedEntry;
    expect(entry.mistakeStreak).toBe(1);
    expect(entry.inMistakeBook).toBe(true);

    entry = recordAttempt(entry, true).updatedEntry;
    expect(entry.mistakeStreak).toBe(2);
    expect(entry.inMistakeBook).toBe(true);

    res = recordAttempt(entry, true);
    entry = res.updatedEntry;
    expect(res.removedFromMistakeBook).toBe(true);
    expect(res.newlyMastered).toBe(true);
    expect(entry.inMistakeBook).toBe(false);
    expect(entry.mistakeStreak).toBe(0);
    expect(isMasteredWord(entry)).toBe(true);
    expect(entry.masteredAt).not.toBeNull();
  });

  it('tracks 已学会 (mastered words) lifecycle: enter on graduation, leave on mistake, and reset to re-learn', () => {
    let entry = createWordEntry('beacon', '灯塔', 'w4');
    expect(isMasteredWord(entry)).toBe(false);
    expect(entry.masteredAt).toBeNull();

    // 3 correct attempts -> graduates from New Words and enters 已学会
    entry = recordAttempt(entry, true, 1000).updatedEntry;
    entry = recordAttempt(entry, true, 2000).updatedEntry;
    const third = recordAttempt(entry, true, 3000);
    entry = third.updatedEntry;

    expect(third.newlyMastered).toBe(true);
    expect(isMasteredWord(entry)).toBe(true);
    expect(entry.masteredAt).toBe(3000);

    // Subsequent correct review keeps masteredAt timestamp and does not re-trigger newlyMastered
    const fourth = recordAttempt(entry, true, 4000);
    entry = fourth.updatedEntry;
    expect(fourth.newlyMastered).toBe(false);
    expect(isMasteredWord(entry)).toBe(true);
    expect(entry.masteredAt).toBe(3000);

    // Mistake on a mastered word moves it out of 已学会 and into 错题本
    const slip = recordAttempt(entry, false, 5000);
    entry = slip.updatedEntry;
    expect(slip.addedToMistakeBook).toBe(true);
    expect(isMasteredWord(entry)).toBe(false);
    expect(entry.masteredAt).toBeNull();

    // Re-clearing mistake book restores it to 已学会
    entry = recordAttempt(entry, true, 6000).updatedEntry;
    entry = recordAttempt(entry, true, 7000).updatedEntry;
    const recovered = recordAttempt(entry, true, 8000);
    entry = recovered.updatedEntry;
    expect(recovered.newlyMastered).toBe(true);
    expect(isMasteredWord(entry)).toBe(true);
    expect(entry.masteredAt).toBe(8000);

    // Manual reset moves word back to New Words
    const reset = resetWordProgress(entry);
    expect(isMasteredWord(reset)).toBe(false);
    expect(isNewWord(reset)).toBe(true);
    expect(reset.totalAttempts).toBe(0);
    expect(reset.masteredAt).toBeNull();
  });

  it('builds mastered-only review sessions when mode is "mastered"', () => {
    const words = [
      { ...createWordEntry('compass', '指南针', 'm1'), totalAttempts: 3, correctCount: 3, masteredAt: 100 },
      { ...createWordEntry('lantern', '灯笼', 'm2'), totalAttempts: 4, correctCount: 4, masteredAt: 200 },
      { ...createWordEntry('courage', '勇气', 'm3'), totalAttempts: 1, correctCount: 1 },
      { ...createWordEntry('riddle', '谜题', 'm4'), totalAttempts: 3, inMistakeBook: true, mistakeHits: 1 },
    ];
    expect(getMasteredWords(words).map((w) => w.id)).toEqual(['m1', 'm2']);
    const session = buildPracticeSession(words, {
      mode: 'mastered',
      rng: makeDeterministicRng(9),
    });
    expect(session.queueIds).toHaveLength(2);
    expect(new Set(session.queueIds)).toEqual(new Set(['m1', 'm2']));
  });
});

describe('Session generation & dynamic mistake-book sampling', () => {
  function makeWords(count: number): WordEntry[] {
    return Array.from({ length: count }, (_, i) =>
      createWordEntry(`word${String.fromCharCode(97 + (i % 26))}`, `释义${i + 1}`, `id_${i + 1}`),
    );
  }

  it('defaults to 20 unique words per session and uses actual remaining count when < 20', () => {
    const words25 = makeWords(25);
    const rng = makeDeterministicRng(7);

    const round1 = buildPracticeSession(words25, { rng });
    expect(round1.queueIds).toHaveLength(DEFAULT_SESSION_SIZE);
    expect(new Set(round1.queueIds).size).toBe(DEFAULT_SESSION_SIZE);

    // Second round has 5 remaining words in this cycle
    const round2 = buildPracticeSession(words25, {
      cycleSeenIds: round1.nextCycleSeenIds,
      rng,
    });
    expect(round2.queueIds).toHaveLength(5);
    expect(round2.cycleWasReset).toBe(false);

    // Third round resets cycle and draws a fresh 20
    const round3 = buildPracticeSession(words25, {
      cycleSeenIds: round2.nextCycleSeenIds,
      rng,
    });
    expect(round3.cycleWasReset).toBe(true);
    expect(round3.queueIds).toHaveLength(DEFAULT_SESSION_SIZE);

    // Vocabulary smaller than 20 -> returns exact vocabulary size
    const smallWords = makeWords(9);
    const smallSession = buildPracticeSession(smallWords, { rng });
    expect(smallSession.queueIds).toHaveLength(9);
  });

  it('dynamically scales mistake probability with backlog and error frequency', () => {
    const words = makeWords(20);
    expect(computeMistakeDrawProbability(words, [])).toBe(0);

    const lightMistake: WordEntry = {
      ...words[0],
      inMistakeBook: true,
      mistakeHits: 1,
    };
    const pLight = computeMistakeDrawProbability(words, [lightMistake]);
    expect(pLight).toBeGreaterThanOrEqual(0.3);
    expect(pLight).toBeLessThanOrEqual(0.5);

    const heavyMistakes: WordEntry[] = words.slice(0, 8).map((w) => ({
      ...w,
      inMistakeBook: true,
      mistakeHits: 5,
    }));
    const pHeavy = computeMistakeDrawProbability(words, heavyMistakes);
    expect(pHeavy).toBeGreaterThan(pLight);
    expect(pHeavy).toBeLessThanOrEqual(0.6);
  });

  it('mixes Mistake Book words into sessions according to dynamic probability', () => {
    const words = makeWords(30).map((w, idx) =>
      idx < 6
        ? { ...w, totalAttempts: 2, inMistakeBook: true, mistakeHits: 3 }
        : { ...w, totalAttempts: 1 },
    );

    const rng = makeDeterministicRng(12345);
    let totalDrawnMistakes = 0;
    const trials = 60;
    const mistakeIds = new Set(words.slice(0, 6).map((w) => w.id));

    for (let t = 0; t < trials; t += 1) {
      const session = buildPracticeSession(words, { rng });
      expect(session.queueIds).toHaveLength(20);
      expect(new Set(session.queueIds).size).toBe(20);
      totalDrawnMistakes += session.queueIds.filter((id) => mistakeIds.has(id)).length;
    }

    const avgMistakesPerSession = totalDrawnMistakes / trials;
    // With 6 mistakes out of 30 words and ~45%+ per-slot draw probability, almost all 6 should frequently appear
    expect(avgMistakesPerSession).toBeGreaterThan(4.5);
  });

  it('handles hyphenated and multi-word entries cleanly', () => {
    const slots = buildWordSlots('well-known');
    const letterSlots = slots.filter((s) => s.type === 'letter');
    const sepSlots = slots.filter((s) => s.type === 'separator');
    expect(letterSlots).toHaveLength(9);
    expect(sepSlots).toHaveLength(1);
    expect(evaluateSpelling('well-known', 'wellknown')).toBe(true);
    expect(evaluateSpelling('Ice Cream', 'icecream')).toBe(true);
  });
});
