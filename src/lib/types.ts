/** A chord symbol followed by the lyric text it sits above (up to the next chord). */
export interface Segment {
  chord: string | null;
  lyric: string;
}

export interface SongLine {
  kind: 'lyric' | 'comment';
  segments: Segment[];
  /** Plain lyric text (all segments joined), handy for search and tests. */
  text: string;
  hasChords: boolean;
}

export type SectionKind = 'verse' | 'chorus' | 'bridge' | 'other';

export interface Section {
  /** Unique within the song, stable across renders. */
  id: string;
  kind: SectionKind;
  label: string;
  lines: SongLine[];
  /** True when this section is a full copy of an earlier one (e.g. a repeated chorus). */
  repeat: boolean;
}

export interface ParsedSong {
  title: string;
  subtitle?: string;
  key?: string;
  capo?: number;
  meta: Record<string, string>;
  sections: Section[];
  /** Problems found while parsing: unknown directives, unsupported chord syntax, bad repeats. */
  warnings: string[];
}

export type Category = 'Traditional Carols' | 'Festive Favorites';

export interface SongMeta {
  slug: string;
  title: string;
  file: string;
  category: Category;
  /** Default guitar chord-shape key of the chart, e.g. "G" or "Em". */
  key: string;
  capo: number;
  meter?: string;
  tune?: string;
  credits: {
    words?: string;
    music?: string;
    translation?: string;
    arrangement: string;
  };
  source: {
    name: string;
    url?: string;
    commit?: string;
    file?: string;
  };
  references?: { name: string; url: string; note?: string }[];
  rights: string;
  changes?: string[];
  notes?: string;
}

export interface Song extends SongMeta {
  chordpro: string;
  parsed: ParsedSong;
}
