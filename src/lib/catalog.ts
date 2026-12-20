import catalogJson from '../data/catalog.json';
import { parseChordPro } from './parseChordPro';
import type { Song, SongMeta } from './types';

// Every chart is bundled into the build: no network requests are ever needed to sing.
const files = import.meta.glob('../data/songs/*.cho', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>;

interface CatalogFile {
  upstream: { name: string; url: string; commit: string; license: string; copyright: string };
  defaultSetlist: string[];
  songs: SongMeta[];
}

const catalog = catalogJson as unknown as CatalogFile;

export const UPSTREAM = catalog.upstream;

export const SONGS: Song[] = catalog.songs.map((meta) => {
  const chordpro = files[`../data/${meta.file}`];
  if (chordpro === undefined) throw new Error(`Missing chart file for ${meta.slug}: ${meta.file}`);
  const parsed = parseChordPro(chordpro);
  if (parsed.warnings.length > 0 && import.meta.env.DEV) {
    console.warn(`[${meta.slug}]`, parsed.warnings);
  }
  return { ...meta, chordpro, parsed };
});

export const SONGS_BY_SLUG: Record<string, Song> = Object.fromEntries(SONGS.map((s) => [s.slug, s]));

export const DEFAULT_SETLIST: string[] = catalog.defaultSetlist.filter((slug) => slug in SONGS_BY_SLUG);

/** Library order: alphabetical, ignoring a leading "The"/"A". */
export function sortKey(title: string): string {
  return title.replace(/^(the|a|an)\s+/i, '').toLowerCase();
}

export const LIBRARY: Song[] = [...SONGS].sort((a, b) => sortKey(a.title).localeCompare(sortKey(b.title)));
