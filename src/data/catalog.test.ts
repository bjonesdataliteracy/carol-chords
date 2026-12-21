import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseChordPro, chordsInSong } from '../lib/parseChordPro';
import { isSupportedChord, parseKey } from '../lib/transpose';

const dir = join(__dirname);
const catalog = JSON.parse(readFileSync(join(dir, 'catalog.json'), 'utf8'));

describe('song catalog', () => {
  it('has a populated default setlist of real songs', () => {
    const slugs = new Set(catalog.songs.map((s: { slug: string }) => s.slug));
    expect(catalog.defaultSetlist.length).toBeGreaterThanOrEqual(16);
    for (const slug of catalog.defaultSetlist) expect(slugs.has(slug)).toBe(true);
  });
  it('every chart file is listed in the catalog', () => {
    const files = readdirSync(join(dir, 'songs')).filter((f) => f.endsWith('.cho')).map((f) => `songs/${f}`);
    expect(files.sort()).toEqual(catalog.songs.map((s: { file: string }) => s.file).sort());
  });

  for (const meta of catalog.songs) {
    describe(meta.title, () => {
      const song = parseChordPro(readFileSync(join(dir, meta.file), 'utf8'));
      it('parses cleanly with supported chords only', () => {
        expect(song.warnings).toEqual([]);
        for (const c of chordsInSong(song)) expect(isSupportedChord(c), c).toBe(true);
      });
      it('has metadata, sources and rights', () => {
        expect(song.title).toBe(meta.title);
        expect(song.key).toBe(meta.key);
        expect(parseKey(meta.key)).not.toBeNull();
        expect(meta.rights.length).toBeGreaterThan(20);
        expect(meta.credits.arrangement.length).toBeGreaterThan(5);
        expect(meta.source.name.length).toBeGreaterThan(3);
      });
      it('has complete sections with chords on every lyric section', () => {
        expect(song.sections.length).toBeGreaterThanOrEqual(2);
        for (const s of song.sections) {
          expect(s.lines.length).toBeGreaterThan(0);
          expect(s.lines.some((l) => l.hasChords), `${s.label} has chords`).toBe(true);
        }
      });
      it('never says "repeat chorus" instead of printing it', () => {
        for (const s of song.sections) for (const l of s.lines) expect(l.text).not.toMatch(/^\s*\(?(repeat|chorus|refrain)\b.*(chorus|refrain|x ?\d)/i);
      });
    });
  }
});
