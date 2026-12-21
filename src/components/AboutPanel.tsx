import { LIBRARY, UPSTREAM } from '../lib/catalog';
import { Modal } from './Modal';

const MIT = `MIT License

Copyright (c) 2020 Cardinote Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

export function AboutPanel({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="About & sources" onClose={onClose} wide>
      <p>
        <strong>Christmas by the Fire</strong> is a digital songbook for singing carols together: big lyrics,
        guitar chords, no audio, no accounts. Everything is bundled, so it keeps working offline once loaded.
      </p>
      <h3>Rights at a glance</h3>
      <ul className="plain">
        <li>
          <strong>Songs:</strong> every lyric, translation and melody here is in the public domain. Song rights are
          separate from the app code and are listed per song below.
        </li>
        <li>
          <strong>Chord charts:</strong> 16 start from{' '}
          <a href={UPSTREAM.url} target="_blank" rel="noreferrer">
            {UPSTREAM.name}
          </a>{' '}
          (MIT License, commit <code>{UPSTREAM.commit.slice(0, 7)}</code>), reviewed and edited; 3 are original to this
          songbook.
        </li>
        <li>
          <strong>App code and artwork:</strong> MIT License. No web fonts or third-party images are used.
        </li>
      </ul>

      <h3>Songs</h3>
      <div className="credits">
        {LIBRARY.map((s) => (
          <details key={s.slug} className="credit">
            <summary>
              <span className="credit-title">{s.title}</span>
              <span className="credit-src">{s.source.url ? 'cardinote (MIT), edited' : 'original chart'}</span>
            </summary>
            <dl>
              {s.credits.words && (
                <>
                  <dt>Words</dt>
                  <dd>{s.credits.words}</dd>
                </>
              )}
              {s.credits.translation && (
                <>
                  <dt>English</dt>
                  <dd>{s.credits.translation}</dd>
                </>
              )}
              {s.credits.music && (
                <>
                  <dt>Music</dt>
                  <dd>
                    {s.credits.music}
                    {s.tune ? ` · tune ${s.tune}` : ''}
                  </dd>
                </>
              )}
              <dt>Chords</dt>
              <dd>{s.credits.arrangement}</dd>
              <dt>Source</dt>
              <dd>
                {s.source.url ? (
                  <a href={s.source.url} target="_blank" rel="noreferrer">
                    {s.source.name} · {s.source.file}
                  </a>
                ) : (
                  s.source.name
                )}
                {s.references?.map((r) => (
                  <div key={r.url}>
                    Reference:{' '}
                    <a href={r.url} target="_blank" rel="noreferrer">
                      {r.name}
                    </a>
                    {r.note ? ` (${r.note})` : ''}
                  </div>
                ))}
              </dd>
              <dt>Rights</dt>
              <dd>{s.rights}</dd>
              {s.changes && s.changes.length > 0 && (
                <>
                  <dt>Edits</dt>
                  <dd>
                    <ul className="plain">
                      {s.changes.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </dd>
                </>
              )}
              {s.notes && (
                <>
                  <dt>Notes</dt>
                  <dd>{s.notes}</dd>
                </>
              )}
            </dl>
          </details>
        ))}
      </div>

      <h3>Further reading (not bundled)</h3>
      <ul className="plain">
        <li>
          <a href="https://www.chem.utoronto.ca/dstone/Carols/" target="_blank" rel="noreferrer">
            David Stone’s Christmas Carol Lead Sheets
          </a>{' '}
          — traditional lyrics and guitar-friendly arrangements (the author asks that they not be repackaged).
        </li>
        <li>
          <a href="https://www.bellschristmasmusic.com/christmas-songs-easy-chords.html" target="_blank" rel="noreferrer">
            Bells Christmas Music — easy chords
          </a>{' '}
          — a useful cross-reference for simple chord choices.
        </li>
        <li>
          <a href={UPSTREAM.url} target="_blank" rel="noreferrer">
            cardinote/christmas-chords-lyrics
          </a>{' '}
          — printable PDFs with chord diagrams.
        </li>
      </ul>

      <h3>Upstream license</h3>
      <pre className="license">{MIT}</pre>
    </Modal>
  );
}
