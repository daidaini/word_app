import { describe, expect, it } from 'vitest';
import { createWordEntry } from './defaultWords';
import {
  exportWordsToCsv,
  exportWordsToJson,
  mergeImportedWords,
  parseVocabularyBatch,
} from './importParser';

describe('Custom vocabulary batch importer (CSV / JSON / Plain Text)', () => {
  it('parses CSV with header and quoted commas', () => {
    const csv = `word,meaning\n"adventure","冒险, 奇遇"\ncompass,指南针\n`;
    const res = parseVocabularyBatch(csv);
    expect(res.entries).toEqual([
      { word: 'adventure', meaning: '冒险, 奇遇' },
      { word: 'compass', meaning: '指南针' },
    ]);
    expect(res.skippedInvalid).toBe(0);
  });

  it('parses JSON array and object map formats', () => {
    const jsonArr = JSON.stringify([
      { word: 'quest', meaning: '探索任务' },
      { en: 'shield', zh: '盾牌' },
    ]);
    expect(parseVocabularyBatch(jsonArr).entries).toEqual([
      { word: 'quest', meaning: '探索任务' },
      { word: 'shield', meaning: '盾牌' },
    ]);

    const jsonMap = JSON.stringify({ ocarina: '陶笛', temple: '神殿' });
    expect(parseVocabularyBatch(jsonMap).entries).toEqual([
      { word: 'ocarina', meaning: '陶笛' },
      { word: 'temple', meaning: '神殿' },
    ]);
  });

  it('parses mixed plain text formats and deduplicates cleanly', () => {
    const text = [
      'beacon\t灯塔',
      'riddle - 谜题',
      'horizon：地平线',
      'meadow 草地',
      'beacon, 重复项',
      'invalid_line_only',
    ].join('\n');

    const res = parseVocabularyBatch(text);
    expect(res.entries).toEqual([
      { word: 'beacon', meaning: '灯塔' },
      { word: 'riddle', meaning: '谜题' },
      { word: 'horizon', meaning: '地平线' },
      { word: 'meadow', meaning: '草地' },
    ]);
    expect(res.skippedDuplicateInBatch).toBe(1);
    expect(res.skippedInvalid).toBe(1);
  });

  it('merges imported entries without duplicating existing vocabulary words', () => {
    const existing = [createWordEntry('Compass', '指南针', 'e1')];
    const merged = mergeImportedWords(existing, [
      { word: 'compass', meaning: '罗盘' },
      { word: 'lantern', meaning: '灯笼' },
    ]);
    expect(merged.addedCount).toBe(1);
    expect(merged.skippedExisting).toBe(1);
    expect(merged.nextWords).toHaveLength(2);
    expect(merged.nextWords[1].totalAttempts).toBe(0);
  });

  it('round-trips exported CSV and JSON back through parser', () => {
    const words = [
      createWordEntry('aurora', '极光, 曙光', 'a1'),
      createWordEntry('scroll', '卷轴', 'a2'),
    ];
    expect(parseVocabularyBatch(exportWordsToCsv(words)).entries).toEqual([
      { word: 'aurora', meaning: '极光, 曙光' },
      { word: 'scroll', meaning: '卷轴' },
    ]);
    expect(parseVocabularyBatch(exportWordsToJson(words)).entries).toEqual([
      { word: 'aurora', meaning: '极光, 曙光' },
      { word: 'scroll', meaning: '卷轴' },
    ]);
  });
});
