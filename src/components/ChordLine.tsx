import { memo } from 'react';
import type { SongLine } from '../lib/types';
import { isSupportedChord } from '../lib/transpose';

interface Atom {
  chord: string | null;
  text: string;
}

/**
 * Breaks a line into "units" that must not wrap internally (a word, including any
 * chord changes in the middle of it). Each unit is a row of atoms; an atom is a chord
 * (or none) stacked above the word fragment it belongs to.
 */
export function lineToUnits(line: SongLine): Atom[][] {
  const atoms: Atom[] = [];
  for (const seg of line.segments) {
    const pieces = seg.lyric.match(/\S+\s*|\s+/g) ?? [''];
    pieces.forEach((text, i) => atoms.push({ chord: i === 0 ? seg.chord : null, text }));
  }
  const units: Atom[][] = [];
  let unit: Atom[] = [];
  atoms.forEach((atom, i) => {
    unit.push(atom);
    const endsWord = /\s$/.test(atom.text) || i === atoms.length - 1;
    if (endsWord) {
      units.push(unit);
      unit = [];
    }
  });
  if (unit.length) units.push(unit);
  return units;
}

interface Props {
  line: SongLine;
  showChords: boolean;
  /** Maps an original chord symbol to the one to display (transposition). */
  displayChord: (chord: string) => string;
}

function ChordLineImpl({ line, showChords, displayChord }: Props) {
  if (line.kind === 'comment') {
    return <div className="line line-comment">{line.text}</div>;
  }
  const withChords = showChords && line.hasChords;
  const units = lineToUnits(line);
  return (
    <div className={withChords ? 'line' : 'line no-chords'}>
      {units.map((unit, ui) => (
        <span className="unit" key={ui}>
          {unit.map((atom, ai) => {
            const midWord = ai < unit.length - 1 && !/\s$/.test(atom.text);
            const supported = atom.chord ? isSupportedChord(atom.chord) : true;
            return (
              <span className="atom" key={ai}>
                {withChords && (
                  <span
                    className={supported ? 'chord' : 'chord chord-unsupported'}
                    title={supported ? undefined : 'Chord not recognised: shown as written'}
                  >
                    {atom.chord ? displayChord(atom.chord) : ''}
                  </span>
                )}
                <span className="lyric">
                  <span className="txt">{atom.text}</span>
                  {midWord && withChords && <span className="ext" aria-hidden="true" />}
                </span>
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}

export const ChordLine = memo(ChordLineImpl);
