/**
 * Chord transposition.
 *
 * Every transposed chord is derived from the ORIGINAL chord text plus a total
 * semitone offset, never from a previously transposed result, so repeated
 * up/down presses can't accumulate spelling errors.
 */

const NOTE_INDEX: Record<string, number> = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, Fb: 4, 'E#': 5, F: 5, 'F#': 6, Gb: 6,
  G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11, Cb: 11, 'B#': 0,
};

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** For C major / A minor (no key signature): the spellings guitarists usually read. */
const NEUTRAL_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Preferred name for a major key at each pitch class. */
const MAJOR_KEY_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
/** Preferred name for a minor key at each pitch class. */
const MINOR_KEY_NAMES = ['Cm', 'C#m', 'Dm', 'Ebm', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'];

const FLAT_MAJOR_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb']);
const FLAT_MINOR_KEYS = new Set(['Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm', 'Abm']);

export type Spelling = 'sharp' | 'flat' | 'neutral';

export interface ParsedChord {
  root: string;
  suffix: string;
  bass?: string;
}

const CHORD_RE = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/;
/**
 * Suffixes we know how to carry through a transposition unchanged:
 * m, maj7, 7, 9, sus4, sus2, add9, dim, dim7, aug, +, °, ø, m7b5, 7#9, 6, (add9) ...
 */
const SUFFIX_RE = /^(?:maj|min|mi|m|M|dim|aug|sus|add|alt|no|°|ø|\+|-|\d|b|#|\(|\)|,|\s)*$/;

/** Parses a chord symbol. Returns null when the syntax is not supported. */
export function parseChord(symbol: string): ParsedChord | null {
  const s = symbol.trim();
  const m = CHORD_RE.exec(s);
  if (!m) return null;
  const [, letter, accidental, suffix, bassLetter, bassAcc] = m;
  if (!SUFFIX_RE.test(suffix)) return null;
  return {
    root: letter + accidental,
    suffix,
    bass: bassLetter ? bassLetter + (bassAcc ?? '') : undefined,
  };
}

/** Symbols that are valid but have nothing to transpose. */
export function isNoChord(symbol: string): boolean {
  return /^(N\.?C\.?|x|%|-|\/)$/i.test(symbol.trim());
}

export function isSupportedChord(symbol: string): boolean {
  return isNoChord(symbol) || parseChord(symbol) !== null;
}

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function noteName(pc: number, spelling: Spelling): string {
  const names = spelling === 'flat' ? FLAT_NAMES : spelling === 'sharp' ? SHARP_NAMES : NEUTRAL_NAMES;
  return names[mod12(pc)];
}

export function transposeNote(note: string, semitones: number, spelling: Spelling): string {
  const idx = NOTE_INDEX[note];
  if (idx === undefined) return note;
  return noteName(idx + semitones, spelling);
}

export interface KeyInfo {
  pc: number;
  minor: boolean;
}

export function parseKey(key: string | undefined): KeyInfo | null {
  if (!key) return null;
  const m = /^([A-G][#b]?)(m|min|minor)?$/.exec(key.trim());
  if (!m) return null;
  const pc = NOTE_INDEX[m[1]];
  if (pc === undefined) return null;
  return { pc, minor: Boolean(m[2]) };
}

/** The conventional name of the key `semitones` away from `key` (e.g. G +2 -> A, Em +1 -> Fm). */
export function transposeKey(key: string, semitones: number): string {
  const info = parseKey(key);
  if (!info) return key;
  if (mod12(semitones) === 0) return key;
  const pc = mod12(info.pc + semitones);
  return info.minor ? MINOR_KEY_NAMES[pc] : MAJOR_KEY_NAMES[pc];
}

/** Which accidental spelling suits a key. */
export function spellingForKey(key: string | undefined): Spelling {
  if (!key) return 'neutral';
  const k = key.trim();
  if (k === 'C' || k === 'Am') return 'neutral';
  if (FLAT_MAJOR_KEYS.has(k) || FLAT_MINOR_KEYS.has(k)) return 'flat';
  return 'sharp';
}

/**
 * Transposes one chord symbol. `semitones` is the total offset from the original chart.
 * `targetKey` (the chart's key after transposition) picks sharp or flat spellings.
 * Unsupported symbols are returned unchanged so they are never silently corrupted;
 * callers can flag them with isSupportedChord().
 */
export function transposeChord(symbol: string, semitones: number, targetKey?: string): string {
  if (mod12(semitones) === 0) return symbol;
  if (isNoChord(symbol)) return symbol;
  const parsed = parseChord(symbol);
  if (!parsed) return symbol;
  const spelling = spellingForKey(targetKey);
  const root = transposeNote(parsed.root, semitones, spelling);
  const bass = parsed.bass ? '/' + transposeNote(parsed.bass, semitones, spelling) : '';
  return root + parsed.suffix + bass;
}

/** Signed semitone offset in the range -6..+5 for display ("+2", "-3"). */
export function normalizeOffset(semitones: number): number {
  const m = mod12(semitones);
  return m > 5 ? m - 12 : m;
}

export function formatOffset(semitones: number): string {
  const n = normalizeOffset(semitones);
  if (n === 0) return '0';
  return n > 0 ? `+${n}` : `${n}`;
}
