import type { ParsedSong, Section, SectionKind, Segment, SongLine } from './types';
import { isSupportedChord } from './transpose';

/**
 * A small ChordPro parser for song charts.
 *
 * Supported:
 *   {title|t: …} {subtitle|st: …} {key: …} {capo: …} {meta: name value} and other name: value metadata
 *   {start_of_verse|sov[: Label]} … {end_of_verse|eov}
 *   {start_of_chorus|soc[: Label]} … {end_of_chorus|eoc}
 *   {start_of_bridge|sob[: Label]} … {end_of_bridge|eob}
 *   {chorus[: Label]}   repeat the most recent chorus in full
 *   {repeat: Label}     repeat the section with that label in full (extension used by the upstream files)
 *   {comment|c|ci: …}   a performance note shown as text
 *   # comment lines and {define: …} chord diagrams are ignored.
 *
 * Lyrics, labels and metadata are kept as plain strings; the UI renders them as text, never HTML.
 */

const DIRECTIVE_RE = /^\{\s*([A-Za-z_]+)\s*(?::\s*([\s\S]*?))?\s*\}$/;

const ALIASES: Record<string, string> = {
  t: 'title',
  st: 'subtitle',
  sov: 'start_of_verse',
  eov: 'end_of_verse',
  soc: 'start_of_chorus',
  eoc: 'end_of_chorus',
  sob: 'start_of_bridge',
  eob: 'end_of_bridge',
  c: 'comment',
  ci: 'comment_italic',
  cb: 'comment_box',
};

const METADATA = new Set([
  'title', 'subtitle', 'key', 'capo', 'artist', 'composer', 'lyricist', 'copyright', 'album',
  'year', 'tempo', 'time', 'duration', 'meter', 'tune',
]);
const IGNORED = new Set(['define', 'chord', 'new_song', 'ns', 'columns', 'col', 'column_break', 'colb', 'new_page', 'np']);

const KIND_BY_START: Record<string, SectionKind> = {
  start_of_verse: 'verse',
  start_of_chorus: 'chorus',
  start_of_bridge: 'bridge',
};
const END_BY_KIND: Record<string, string> = {
  verse: 'end_of_verse',
  chorus: 'end_of_chorus',
  bridge: 'end_of_bridge',
};

/** Splits "[G]Silent night, [D7]holy" into chord/lyric segments. */
export function parseLyricLine(raw: string): SongLine {
  const segments: Segment[] = [];
  const re = /\[([^\]]*)\]/g;
  let last = 0;
  let pendingChord: string | null = null;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const text = raw.slice(last, m.index);
    if (pendingChord !== null || text.length > 0) {
      segments.push({ chord: pendingChord, lyric: text });
    }
    pendingChord = m[1].trim();
    last = m.index + m[0].length;
  }
  const tail = raw.slice(last);
  if (pendingChord !== null || tail.length > 0 || segments.length === 0) {
    segments.push({ chord: pendingChord, lyric: tail });
  }
  return {
    kind: 'lyric',
    segments,
    text: segments.map((s) => s.lyric).join(''),
    hasChords: segments.some((s) => s.chord),
  };
}

function defaultLabel(kind: SectionKind, verseNumber: number): string {
  switch (kind) {
    case 'verse':
      return `Verse ${verseNumber}`;
    case 'chorus':
      return 'Chorus';
    case 'bridge':
      return 'Bridge';
    default:
      return '';
  }
}

export function parseChordPro(source: string): ParsedSong {
  const song: ParsedSong = { title: '', meta: {}, sections: [], warnings: [] };
  const lines = source.replace(/\r\n?/g, '\n').split('\n');

  let current: Section | null = null;
  let implicit = false; // current section was opened by bare lyrics outside any directive
  let verseCount = 0;
  let idCounter = 0;

  const open = (kind: SectionKind, label: string | undefined, isImplicit: boolean) => {
    if (kind === 'verse') verseCount += 1;
    current = {
      id: `s${idCounter++}`,
      kind,
      label: label && label.length > 0 ? label : defaultLabel(kind, verseCount),
      lines: [],
      repeat: false,
    };
    implicit = isImplicit;
  };
  const close = () => {
    if (current && current.lines.length > 0) song.sections.push(current);
    current = null;
    implicit = false;
  };
  const repeatSection = (source: Section | undefined, what: string) => {
    if (!source) {
      song.warnings.push(`Nothing to repeat for "${what}"`);
      return;
    }
    song.sections.push({ ...source, id: `s${idCounter++}`, repeat: true, lines: source.lines.map((l) => ({ ...l })) });
  };

  lines.forEach((rawLine, i) => {
    const line = rawLine.replace(/\s+$/, '');
    const trimmed = line.trim();

    if (trimmed.startsWith('#')) return;

    if (trimmed === '') {
      if (implicit) close();
      return;
    }

    const dm = DIRECTIVE_RE.exec(trimmed);
    if (dm) {
      const name = ALIASES[dm[1].toLowerCase()] ?? dm[1].toLowerCase();
      const value = (dm[2] ?? '').trim();

      if (name in KIND_BY_START) {
        close();
        open(KIND_BY_START[name], value, false);
        return;
      }
      if (name.startsWith('end_of_')) {
        const cur = current as Section | null;
        if (!cur || END_BY_KIND[cur.kind] !== name) {
          song.warnings.push(`Line ${i + 1}: unexpected {${name}}`);
        }
        close();
        return;
      }
      if (name === 'chorus') {
        close();
        const last = [...song.sections].reverse().find((s) => s.kind === 'chorus');
        repeatSection(last, value || 'chorus');
        return;
      }
      if (name === 'repeat') {
        close();
        const target = [...song.sections].reverse().find((s) => s.label.toLowerCase() === value.toLowerCase());
        repeatSection(target, value);
        return;
      }
      if (name === 'comment' || name === 'comment_italic' || name === 'comment_box') {
        const note: SongLine = { kind: 'comment', segments: [{ chord: null, lyric: value }], text: value, hasChords: false };
        if (!current) open('other', '', true);
        (current as unknown as Section).lines.push(note);
        return;
      }
      if (name === 'meta') {
        const mm = /^(\S+)\s+([\s\S]*)$/.exec(value);
        if (mm) song.meta[mm[1]] = mm[2];
        return;
      }
      if (METADATA.has(name) || name.startsWith('x_')) {
        song.meta[name] = value;
        if (name === 'title') song.title = value;
        if (name === 'subtitle') song.subtitle = value;
        if (name === 'key') song.key = value;
        if (name === 'capo') {
          const n = Number.parseInt(value, 10);
          if (Number.isFinite(n)) song.capo = n;
        }
        return;
      }
      if (IGNORED.has(name)) return;
      song.warnings.push(`Line ${i + 1}: unsupported directive {${dm[1]}}`);
      return;
    }

    // A lyric line (possibly with chords).
    if (!current) open('verse', '', true);
    const parsed = parseLyricLine(line.trim());
    for (const seg of parsed.segments) {
      if (seg.chord && !isSupportedChord(seg.chord)) {
        song.warnings.push(`Line ${i + 1}: unsupported chord "${seg.chord}" (shown as written, not transposed)`);
      }
    }
    (current as unknown as Section).lines.push(parsed);
  });
  close();

  return song;
}

/** All distinct chord symbols in order of first appearance. */
export function chordsInSong(song: ParsedSong): string[] {
  const seen = new Set<string>();
  for (const section of song.sections) {
    for (const line of section.lines) {
      for (const seg of line.segments) {
        if (seg.chord && !seen.has(seg.chord)) seen.add(seg.chord);
      }
    }
  }
  return [...seen];
}
