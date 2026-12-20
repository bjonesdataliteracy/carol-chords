import { useMemo, useState } from 'react';
import { LIBRARY, sortKey } from '../lib/catalog';
import { chordsInSong } from '../lib/parseChordPro';
import type { Category, Song } from '../lib/types';

const BARRE = /^(F|Bm|B|Bb|C#m|F#m|F#|Gm|Cm|Fm|Eb|Ab|Db|G#m|D#m|Bbm)$/;

export function songChords(song: Song): string[] {
  return chordsInSong(song.parsed);
}

/** A factual note on what the chart asks of the guitarist (no subjective rating). */
export function chordNote(song: Song): string {
  const chords = songChords(song);
  const barre = chords.filter((c) => BARRE.test(c.split('/')[0]));
  return barre.length === 0 ? 'Open chords only' : `Barre: ${barre.join(', ')}`;
}

type Filter = 'All' | Category;
const FILTERS: Filter[] = ['All', 'Traditional Carols', 'Festive Favorites'];

interface Props {
  setlist: string[];
  onOpen: (slug: string) => void;
  onAdd: (slug: string) => void;
}

export function SongLibrary({ setlist, onOpen, onAdd }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('All');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LIBRARY.filter((s) => filter === 'All' || s.category === filter).filter((s) => {
      if (!q) return true;
      if (s.title.toLowerCase().includes(q)) return true;
      // search the first lines too, so "silent" or "dashing" both work
      return s.parsed.sections.some((sec) => sec.lines.some((l) => l.text.toLowerCase().includes(q)));
    });
  }, [query, filter]);

  // Alphabetical groups by first letter (ignoring "The").
  const groups = useMemo(() => {
    const map = new Map<string, Song[]>();
    for (const s of results) {
      const letter = sortKey(s.title)[0].toUpperCase();
      map.set(letter, [...(map.get(letter) ?? []), s]);
    }
    return [...map.entries()];
  }, [results]);

  const inSetlist = new Set(setlist);

  return (
    <section className="panel library" aria-labelledby="library-heading">
      <div className="panel-head">
        <h2 id="library-heading">Song library</h2>
        <span className="count">{results.length} songs</span>
      </div>
      <label className="search">
        <span className="visually-hidden">Search songs</span>
        <input
          type="search"
          placeholder="Search titles or lyrics…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="filters" role="group" aria-label="Filter by group">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className={f === filter ? 'chip active' : 'chip'}
            aria-pressed={f === filter}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>
      {groups.length === 0 && <p className="empty">No songs match “{query}”.</p>}
      <div className="song-groups">
        {groups.map(([letter, songs]) => (
          <div className="letter-group" key={letter}>
            <div className="letter" aria-hidden="true">{letter}</div>
            <ul className="song-list">
              {songs.map((s) => (
                <li key={s.slug} className="song-row">
                  <button type="button" className="song-open" onClick={() => onOpen(s.slug)}>
                    <span className="song-title">{s.title}</span>
                    <span className="song-meta">
                      <span className="key-badge" title="Default guitar key">Key {s.key}</span>
                      <span className="song-cat">{s.category === 'Traditional Carols' ? 'Carol' : 'Festive'}</span>
                      <span className="song-chords">{chordNote(s)}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="icon-btn add-btn"
                    onClick={() => onAdd(s.slug)}
                    disabled={inSetlist.has(s.slug)}
                    aria-label={inSetlist.has(s.slug) ? `${s.title} is in the setlist` : `Add ${s.title} to setlist`}
                    title={inSetlist.has(s.slug) ? 'In setlist' : 'Add to setlist'}
                  >
                    {inSetlist.has(s.slug) ? '✓' : '+'}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
