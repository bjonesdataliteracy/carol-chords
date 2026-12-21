import { useCallback, useEffect, useState } from 'react';
import { load, save } from './storage';

export type ViewMode = 'paged' | 'scroll';

export interface DisplaySettings {
  /** Lyric size in px at a 1080p reference screen. */
  fontSize: number;
  showChords: boolean;
  mode: ViewMode;
  /** Auto-scroll speed, 1 (slow) .. 10 (fast). */
  scrollSpeed: number;
}

export interface SongPref {
  /** Semitones applied to the chord shapes (from the original chart). */
  transpose: number;
  capo: number;
}

export const FONT_MIN = 24;
export const FONT_MAX = 72;
export const FONT_STEP = 4;
export const DEFAULT_FONT = 42;
export const CAPO_MAX = 7;

export const DEFAULT_SETTINGS: DisplaySettings = {
  fontSize: DEFAULT_FONT,
  showChords: true,
  mode: 'paged',
  scrollSpeed: 4,
};

function isSettings(v: unknown): v is DisplaySettings {
  const s = v as DisplaySettings;
  return (
    typeof s === 'object' && s !== null &&
    typeof s.fontSize === 'number' && typeof s.showChords === 'boolean' &&
    (s.mode === 'paged' || s.mode === 'scroll') && typeof s.scrollSpeed === 'number'
  );
}

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

export function sanitizeSettings(s: DisplaySettings): DisplaySettings {
  return {
    fontSize: clamp(Math.round(s.fontSize), FONT_MIN, FONT_MAX),
    showChords: s.showChords,
    mode: s.mode,
    scrollSpeed: clamp(Math.round(s.scrollSpeed), 1, 10),
  };
}

/** A piece of state mirrored to localStorage. */
export function usePersistentState<T>(key: string, initial: () => T, validate?: (v: unknown) => v is T) {
  const [value, setValue] = useState<T>(() => load(key, initial(), validate));
  useEffect(() => {
    save(key, value);
  }, [key, value]);
  return [value, setValue] as const;
}

export function useDisplaySettings() {
  const [settings, setSettings] = usePersistentState<DisplaySettings>(
    'display',
    () => DEFAULT_SETTINGS,
    isSettings,
  );
  const update = useCallback(
    (patch: Partial<DisplaySettings>) => setSettings((s) => sanitizeSettings({ ...s, ...patch })),
    [setSettings],
  );
  return [sanitizeSettings(settings), update] as const;
}

function isPrefs(v: unknown): v is Record<string, SongPref> {
  if (typeof v !== 'object' || v === null) return false;
  return Object.values(v as Record<string, unknown>).every(
    (p) => typeof p === 'object' && p !== null &&
      typeof (p as SongPref).transpose === 'number' && typeof (p as SongPref).capo === 'number',
  );
}

export function useSongPrefs() {
  return usePersistentState<Record<string, SongPref>>('songPrefs', () => ({}), isPrefs);
}

export function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === 'string');
}
