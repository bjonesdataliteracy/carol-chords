import { describe, expect, it } from 'vitest';
import { chordsInSong, parseChordPro, parseLyricLine } from './parseChordPro';

describe('parseLyricLine', () => {
  it('attaches each chord to the lyric that follows it', () => {
    const line = parseLyricLine('[G]Silent night, [D7]holy night');
    expect(line.segments).toEqual([
      { chord: 'G', lyric: 'Silent night, ' },
      { chord: 'D7', lyric: 'holy night' },
    ]);
    expect(line.text).toBe('Silent night, holy night');
    expect(line.hasChords).toBe(true);
  });
  it('keeps text before the first chord and mid-word chord changes', () => {
    const line = parseLyricLine('Let [C]earth re[D7]ceive her [G]King');
    expect(line.segments.map((s) => [s.chord, s.lyric])).toEqual([
      [null, 'Let '],
      ['C', 'earth re'],
      ['D7', 'ceive her '],
      ['G', 'King'],
    ]);
  });
  it('supports chords with no lyric under them', () => {
    const line = parseLyricLine('di[C]vine, [F] [G]O');
    expect(line.segments).toEqual([
      { chord: null, lyric: 'di' },
      { chord: 'C', lyric: 'vine, ' },
      { chord: 'F', lyric: ' ' },
      { chord: 'G', lyric: 'O' },
    ]);
    expect(parseLyricLine('night![D7]').segments).toEqual([
      { chord: null, lyric: 'night!' },
      { chord: 'D7', lyric: '' },
    ]);
  });
  it('treats lyrics as plain text (no HTML interpretation)', () => {
    const line = parseLyricLine('<b>Bold</b> & [G]"quoted"');
    expect(line.text).toBe('<b>Bold</b> & "quoted"');
  });
});

const SAMPLE = `# a comment
{title: Silent Night}
{subtitle: Gruber}
{key: G}
{capo: 2}
{define: G base-fret 1 frets 3 2 0 0 0 3}

{start_of_verse}
[G]Silent night, holy night,
[D7]All is calm, [G]all is bright.
{end_of_verse}

{start_of_chorus: Refrain}
[C]Sleep in heavenly [G]peace
{end_of_chorus}

{sov: Verse 2}
[G]Shepherds quake
{eov}

{repeat: Refrain}
{chorus}
{comment: Slowly}
{bogus: directive}
`;

describe('parseChordPro', () => {
  const song = parseChordPro(SAMPLE);
  it('reads metadata', () => {
    expect(song.title).toBe('Silent Night');
    expect(song.subtitle).toBe('Gruber');
    expect(song.key).toBe('G');
    expect(song.capo).toBe(2);
  });
  it('builds labelled sections, numbering unlabelled verses', () => {
    expect(song.sections.map((s) => [s.kind, s.label, s.repeat])).toEqual([
      ['verse', 'Verse 1', false],
      ['chorus', 'Refrain', false],
      ['verse', 'Verse 2', false],
      ['chorus', 'Refrain', true],
      ['chorus', 'Refrain', true],
      ['other', '', false],
    ]);
  });
  it('expands repeats into full copies of the lyrics', () => {
    const [, chorus, , again] = song.sections;
    expect(again.lines.map((l) => l.text)).toEqual(chorus.lines.map((l) => l.text));
    expect(again.id).not.toBe(chorus.id);
  });
  it('keeps comments as text lines', () => {
    const last = song.sections[song.sections.length - 1];
    expect(last.lines[0].kind).toBe('comment');
    expect(last.lines[0].text).toBe('Slowly');
  });
  it('flags unknown directives and unsupported chords', () => {
    expect(song.warnings.some((w) => w.includes('bogus'))).toBe(true);
    const bad = parseChordPro('{sov}\n[Q7]Oops\n{eov}');
    expect(bad.warnings.some((w) => w.includes('Q7'))).toBe(true);
  });
  it('handles lyrics outside any section and CRLF input', () => {
    const s = parseChordPro('[G]One\r\n[C]Two\r\n\r\n[D]Three');
    expect(s.sections).toHaveLength(2);
    expect(s.sections[0].lines.map((l) => l.text)).toEqual(['One', 'Two']);
    expect(s.sections[1].label).toBe('Verse 2');
  });
  it('lists chords in order of appearance', () => {
    expect(chordsInSong(song)).toEqual(['G', 'D7', 'C']);
  });
});
