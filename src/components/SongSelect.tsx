import { useState } from 'react';
import { SONGS_BY_SLUG } from '../lib/catalog';
import { AboutPanel } from './AboutPanel';
import { CornerGarland, StarDivider } from './Decor';
import { Setlist } from './Setlist';
import { SongLibrary } from './SongLibrary';
import { KeyboardHelp } from './KeyboardHelp';

interface Props {
  setlist: string[];
  setSetlist: (next: string[]) => void;
  onRestoreDefault: () => void;
  isDefaultSetlist: boolean;
  onStart: () => void;
  onOpenSetlistSong: (index: number) => void;
  onOpenLibrarySong: (slug: string) => void;
}

export function SongSelect(props: Props) {
  const { setlist, setSetlist } = props;
  const [about, setAbout] = useState(false);
  const [help, setHelp] = useState(false);
  const first = setlist.length > 0 ? SONGS_BY_SLUG[setlist[0]] : undefined;

  return (
    <div className="select-screen">
      <CornerGarland className="garland garland-left" />
      <CornerGarland className="garland garland-right" flip />
      <header className="hero">
        <h1>Christmas by the Fire</h1>
        <p className="subtitle">A family carol sing-along</p>
        <StarDivider />
        <button type="button" className="btn-primary start-btn" onClick={props.onStart} disabled={!first}>
          Start Singing
          {first && <span className="start-sub">with {first.title}</span>}
        </button>
      </header>
      <main className="select-grid">
        <Setlist
          setlist={setlist}
          onChange={setSetlist}
          onOpen={props.onOpenSetlistSong}
          onRestore={props.onRestoreDefault}
          isDefault={props.isDefaultSetlist}
        />
        <SongLibrary
          setlist={setlist}
          onOpen={props.onOpenLibrarySong}
          onAdd={(slug) => setSetlist(setlist.includes(slug) ? setlist : [...setlist, slug])}
        />
      </main>
      <footer className="select-footer">
        <button type="button" className="btn-quiet" onClick={() => setHelp(true)}>
          Keyboard &amp; TV tips
        </button>
        <span aria-hidden="true">·</span>
        <button type="button" className="btn-quiet" onClick={() => setAbout(true)}>
          About &amp; sources
        </button>
      </footer>
      {about && <AboutPanel onClose={() => setAbout(false)} />}
      {help && <KeyboardHelp onClose={() => setHelp(false)} />}
    </div>
  );
}
