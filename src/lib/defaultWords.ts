import type { WordEntry } from '../types';

export interface StarterWordSeed {
  word: string;
  meaning: string;
}

export const STARTER_WORDS: StarterWordSeed[] = [
  { word: 'compass', meaning: '指南针；罗盘' },
  { word: 'lantern', meaning: '灯笼；提灯' },
  { word: 'courage', meaning: '勇气；胆量' },
  { word: 'wisdom', meaning: '智慧；才智' },
  { word: 'voyage', meaning: '航行；远航' },
  { word: 'horizon', meaning: '地平线；眼界' },
  { word: 'meadow', meaning: '草地；牧场' },
  { word: 'harbor', meaning: '港口；避风港' },
  { word: 'ancient', meaning: '古老的；远古的' },
  { word: 'crystal', meaning: '水晶；结晶' },
  { word: 'riddle', meaning: '谜题；谜语' },
  { word: 'scroll', meaning: '卷轴；古卷' },
  { word: 'beacon', meaning: '灯塔；烽火信标' },
  { word: 'summit', meaning: '山顶；顶峰' },
  { word: 'whisper', meaning: '低语；沙沙声' },
  { word: 'emblem', meaning: '徽章；象征' },
  { word: 'shelter', meaning: '庇护所；避难处' },
  { word: 'orchard', meaning: '果园' },
  { word: 'aurora', meaning: '极光；曙光' },
  { word: 'treasure', meaning: '宝藏；珍宝' },
  { word: 'sanctuary', meaning: '圣地；庇护所' },
  { word: 'labyrinth', meaning: '迷宫；错综复杂' },
  { word: 'mirage', meaning: '海市蜃楼；幻影' },
  { word: 'chronicle', meaning: '编年史；年代记' },
];

export function createWordEntry(
  word: string,
  meaning: string,
  id?: string,
  createdAt: number = Date.now(),
): WordEntry {
  return {
    id: id ?? `w_${createdAt}_${Math.random().toString(36).slice(2, 9)}`,
    word: word.trim(),
    meaning: meaning.trim(),
    createdAt,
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

export function createStarterVocabulary(): WordEntry[] {
  const baseTime = Date.now();
  return STARTER_WORDS.map((item, idx) =>
    createWordEntry(item.word, item.meaning, `starter_${idx + 1}_${item.word}`, baseTime + idx),
  );
}
