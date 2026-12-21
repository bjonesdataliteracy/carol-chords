import { describe, expect, it } from 'vitest';
import {
  formatOffset, isSupportedChord, normalizeOffset, parseChord, spellingForKey, transposeChord, transposeKey,
} from './transpose';

describe('parseChord', () => {
  it('splits root, suffix and bass', () => {
    expect(parseChord('G')).toEqual({ root: 'G', suffix: '', bass: undefined });
    expect(parseChord('F#m7b5')).toEqual({ root: 'F#', suffix: 'm7b5', bass: undefined });
    expect(parseChord('G/B')).toEqual({ root: 'G', suffix: '', bass: 'B' });
    expect(parseChord('Bbmaj7/D')).toEqual({ root: 'Bb', suffix: 'maj7', bass: 'D' });
  });
  it('rejects unsupported syntax instead of guessing', () => {
    expect(parseChord('H7')).toBeNull();
    expect(parseChord('G-wobble')).toBeNull();
    expect(parseChord('')).toBeNull();
    expect(isSupportedChord('N.C.')).toBe(true);
    expect(isSupportedChord('Cadd9')).toBe(true);
    expect(isSupportedChord('Dsus4')).toBe(true);
    expect(isSupportedChord('E7(#9)')).toBe(true);
  });
});

describe('transposeChord', () => {
  it('handles the examples from the brief (+2 semitones, G -> A)', () => {
    const key = transposeKey('G', 2);
    expect(key).toBe('A');
    expect(transposeChord('G', 2, key)).toBe('A');
    expect(transposeChord('Em', 2, key)).toBe('F#m');
    expect(transposeChord('D7', 2, key)).toBe('E7');
    expect(transposeChord('G/B', 2, key)).toBe('A/C#');
  });
  it('preserves suffixes: minors, sevenths, suspensions, extensions', () => {
    expect(transposeChord('Am7', 3, 'Bb')).toBe('Cm7');
    expect(transposeChord('Dsus4', 2, 'A')).toBe('Esus4');
    expect(transposeChord('Cmaj7', 5, 'F')).toBe('Fmaj7');
    expect(transposeChord('B7', 1, 'Fm')).toBe('C7');
    expect(transposeChord('Gadd9', -2, 'F')).toBe('Fadd9');
    expect(transposeChord('C#dim7', 1, 'D')).toBe('Ddim7');
  });
  it('transposes slash-chord bass notes too', () => {
    expect(transposeChord('C/G', 2, 'D')).toBe('D/A');
    expect(transposeChord('C/G', -2, 'Bb')).toBe('Bb/F');
    expect(transposeChord('D/F#', 5, 'G')).toBe('G/B');
  });
  it('spells accidentals to suit the target key', () => {
    // flat keys get flats
    expect(transposeChord('G', 3, 'Bb')).toBe('Bb');
    expect(transposeChord('D', 3, 'Bb')).toBe('F');
    expect(transposeChord('A7', 3, 'Bb')).toBe('C7');
    expect(transposeChord('Em', 3, 'Bb')).toBe('Gm');
    expect(transposeChord('B7', 3, 'Bb')).toBe('D7');
    expect(transposeChord('E', 1, 'F')).toBe('F');
    expect(transposeChord('C', 1, 'Db')).toBe('Db');
    // sharp keys get sharps
    expect(transposeChord('Bm', 2, 'E')).toBe('C#m');
    expect(transposeChord('F', 1, 'G#m')).toBe('F#');
    // C major: Bb, Eb, Ab but F#, C#
    expect(transposeChord('C', -2, 'C')).toBe('Bb');
    expect(transposeChord('G', -1, 'C')).toBe('F#');
  });
  it('covers all twelve semitones and returns to the original', () => {
    const results = Array.from({ length: 12 }, (_, n) => transposeChord('G', n, transposeKey('G', n)));
    expect(results).toEqual(['G', 'Ab', 'A', 'Bb', 'B', 'C', 'Db', 'D', 'Eb', 'E', 'F', 'F#']);
    expect(transposeChord('G/B', 12, 'G')).toBe('G/B');
    expect(transposeChord('Em', -12, 'Em')).toBe('Em');
  });
  it('is always derived from the original, so repeated changes cannot drift', () => {
    let offset = 0;
    for (const step of [1, 1, 1, -1, 1, 1, -1, -1, -1, -1]) offset += step;
    expect(offset).toBe(0);
    expect(transposeChord('Bb/D', offset)).toBe('Bb/D');
    // up 6 then down 6 as separate totals
    expect(transposeChord('F#m', 6, transposeKey('A', 6))).toBe('Cm');
    expect(transposeChord('F#m', 0, 'A')).toBe('F#m');
  });
  it('leaves unsupported chords untouched rather than corrupting them', () => {
    expect(transposeChord('H7', 2, 'A')).toBe('H7');
    expect(transposeChord('N.C.', 2, 'A')).toBe('N.C.');
  });
});

describe('keys and capo math', () => {
  it('names transposed keys conventionally', () => {
    expect(transposeKey('G', 2)).toBe('A');
    expect(transposeKey('G', -2)).toBe('F');
    expect(transposeKey('D', 1)).toBe('Eb');
    expect(transposeKey('Em', 2)).toBe('F#m');
    expect(transposeKey('Em', 1)).toBe('Fm');
    expect(transposeKey('C', 6)).toBe('F#');
  });
  it('capo raises the sounding key without changing the shapes', () => {
    // G shapes with capo 2 sound in A
    expect(transposeKey('G', 2)).toBe('A');
    // C shapes, capo 3 -> Eb
    expect(transposeKey('C', 3)).toBe('Eb');
    // shapes transposed to A, capo 1 -> Bb
    expect(transposeKey(transposeKey('G', 2), 1)).toBe('Bb');
  });
  it('chooses spelling families', () => {
    expect(spellingForKey('F')).toBe('flat');
    expect(spellingForKey('Dm')).toBe('flat');
    expect(spellingForKey('A')).toBe('sharp');
    expect(spellingForKey('C')).toBe('neutral');
  });
  it('formats offsets', () => {
    expect(normalizeOffset(11)).toBe(-1);
    expect(normalizeOffset(-7)).toBe(5);
    expect(formatOffset(2)).toBe('+2');
    expect(formatOffset(-3)).toBe('-3');
    expect(formatOffset(12)).toBe('0');
  });
});
