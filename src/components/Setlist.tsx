import { SONGS_BY_SLUG } from '../lib/catalog';

interface Props {
  setlist: string[];
  onChange: (next: string[]) => void;
  onOpen: (index: number) => void;
  onRestore: () => void;
  isDefault: boolean;
}

export function Setlist({ setlist, onChange, onOpen, onRestore, isDefault }: Props) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= setlist.length) return;
    const next = [...setlist];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };
  const removeAt = (i: number) => onChange(setlist.filter((_, j) => j !== i));

  return (
    <section className="panel setlist" aria-labelledby="setlist-heading">
      <div className="panel-head">
        <h2 id="setlist-heading">Tonight’s setlist</h2>
        <span className="count">{setlist.length} songs</span>
      </div>
      {setlist.length === 0 ? (
        <p className="empty">The setlist is empty. Add songs from the library with “+”, or restore the default.</p>
      ) : (
        <ol className="setlist-items">
          {setlist.map((slug, i) => {
            const song = SONGS_BY_SLUG[slug];
            if (!song) return null;
            return (
              <li key={slug} className="set-row">
                <span className="set-num" aria-hidden="true">{i + 1}</span>
                <button type="button" className="song-open" onClick={() => onOpen(i)}>
                  <span className="song-title">{song.title}</span>
                  <span className="song-meta">
                    <span className="key-badge">Key {song.key}</span>
                  </span>
                </button>
                <span className="set-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => move(i, i - 1)}
                    disabled={i === 0}
                    aria-label={`Move ${song.title} up`}
                    title="Move up"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => move(i, i + 1)}
                    disabled={i === setlist.length - 1}
                    aria-label={`Move ${song.title} down`}
                    title="Move down"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="icon-btn remove-btn"
                    onClick={() => removeAt(i)}
                    aria-label={`Remove ${song.title} from setlist`}
                    title="Remove"
                  >
                    ×
                  </button>
                </span>
              </li>
            );
          })}
        </ol>
      )}
      <div className="panel-foot">
        <button type="button" className="btn-quiet" onClick={onRestore} disabled={isDefault}>
          Restore default setlist
        </button>
      </div>
    </section>
  );
}
