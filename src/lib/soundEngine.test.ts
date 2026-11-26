import { describe, expect, it } from 'vitest';
import { getAllLetterSoundSpecs, getLetterSoundSpec } from './soundEngine';

describe('A-Z dedicated letter sound specifications', () => {
  it('defines 26 strictly distinct frequencies for A-Z', () => {
    const specs = getAllLetterSoundSpecs();
    expect(specs).toHaveLength(26);

    const uniqueFreqs = new Set(specs.map((s) => s.frequency));
    expect(uniqueFreqs.size).toBe(26);

    // Case-insensitive lookup works for uppercase and lowercase
    expect(getLetterSoundSpec('A')).toEqual(getLetterSoundSpec('a'));
    expect(getLetterSoundSpec('Z')?.index).toBe(25);
    expect(getLetterSoundSpec('1')).toBeNull();
  });
});
