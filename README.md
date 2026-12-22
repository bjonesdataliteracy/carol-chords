<div align="center">

<img src="docs/images/fireplace-banner.webp" alt="Pixel-art living room: Christmas by the Fire showing Silent Night with gold chords on a TV above a crackling fireplace, stockings, a decorated tree and presents" width="900">

# Christmas by the Fire

*A family carol sing-along*

**Big lyrics. Gold chords. One laptop, one TV, everyone singing.**

### [▶&nbsp; Open the songbook](https://bjonesdataliteracy.github.io/carol-chords/)

![Songs](https://img.shields.io/badge/carols-19-F5CF78?style=flat-square&labelColor=10261F)
![Public domain](https://img.shields.io/badge/songs-public%20domain-BECBC3?style=flat-square&labelColor=10261F)
![Offline](https://img.shields.io/badge/works-offline-BECBC3?style=flat-square&labelColor=10261F)
![No tracking](https://img.shields.io/badge/tracking-none-A6333F?style=flat-square&labelColor=10261F)
![MIT](https://img.shields.io/badge/license-MIT-F5CF78?style=flat-square&labelColor=10261F)

</div>

---

## What it is

**Christmas by the Fire** is a digital songbook for a living-room sing-along. Whoever plays guitar runs it on a laptop, and the family reads the lyrics on the TV through AirPlay or HDMI mirroring.

- 🎄 **19 public-domain carols**, from *Silent Night* to *The Twelve Days of Christmas*, with chords placed above the right syllables
- 🎸 **Guitar-friendly:** transpose to any key and set a capo; it shows "G shapes · Capo 2 · sounds in A" and favours easy open chords
- 📖 **Pages that never cut a line:** each page holds whole verses and choruses, sized for the screen
- 📜 **Or scroll mode,** with auto-scroll, a countdown so you can pick up the guitar, and adjustable speed
- ⌨️ **Keyboard and clicker control:** arrows turn pages, Page Up/Down change songs, F for full screen
- 📝 **Your setlist,** reordered and saved in the browser
- 🔌 **No accounts, ads, audio, tracking or server.** Everything is bundled, so it keeps working if the Wi-Fi drops

## Quick start

**Just want to sing?** Open **https://bjonesdataliteracy.github.io/carol-chords/** in Safari or Chrome. Nothing to install.

**Want to run your own copy?**

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
git clone https://github.com/bjonesdataliteracy/carol-chords.git
cd carol-chords
npm install
npm run build
npm run preview      # then open http://localhost:4173
```

Then mirror your screen to the TV, press **Start Singing**, and press **F** for full screen. That's it. 🎶

> Editing songs? Use `npm run dev` (http://localhost:5173) to see changes as you save.

## A look around

<p align="center"><img src="docs/images/performance-pages.png" alt="The Twelve Days of Christmas on the TV: large ivory lyrics with gold chords above the syllables, two verses side by side" width="100%"><br><sub><b>On the TV.</b> Big ivory lyrics, gold chords above the right syllables, two verses side by side when they fit.</sub></p>

<table>
<tr>
<td width="50%"><img src="docs/images/song-selection.png" alt="Song selection screen with Start Singing button, setlist and song library"><br><sub><b>Pick tonight's songs.</b> Reorder the setlist, search the library by title or lyric.</sub></td>
<td width="50%"><img src="docs/images/performance-scroll.png" alt="Silent Night in scroll mode with a 'Scrolling in 4' countdown"><br><sub><b>Scroll mode.</b> Press play, get a countdown, then the lyrics roll at your speed.</sub></td>
</tr>
</table>

<p align="center"><img src="docs/images/phone.png" alt="O Holy Night on a phone, lyrics wrapping neatly with chords above" width="260"><br><sub>It works on phones and tablets too.</sub></p>

## The setlist

|  | Traditional carols |  | Festive favorites |
| --- | --- | --- | --- |
| ✨ | Joy to the World | 🔔 | Jingle Bells |
| ✨ | O Come, All Ye Faithful | 🔔 | Deck the Halls |
| ✨ | Hark! The Herald Angels Sing | 🔔 | O Christmas Tree |
| ✨ | Angels We Have Heard on High | 🔔 | We Wish You a Merry Christmas |
| ✨ | The First Noel | 🔔 | The Twelve Days of Christmas |
| ✨ | Away in a Manger | 🔔 | Auld Lang Syne |
| ✨ | O Little Town of Bethlehem | 🔔 | Up on the Housetop |
| ✨ | We Three Kings |  |  |
| ✨ | God Rest Ye Merry, Gentlemen |  |  |
| ✨ | Good King Wenceslas |  |  |
| ✨ | O Holy Night |  |  |
| ✨ | Silent Night |  |  |

Keys, sources and edits for every song are listed in [Songs included](#songs-included) below and in [`src/data/catalog.json`](src/data/catalog.json).

---

## Use it

**Song selection screen**
- **Start Singing** opens the first song in tonight's setlist.
- **Tonight's setlist**: reorder with ↑ ↓, remove with ×, and add from the library with **+**. **Restore default setlist** brings back the 18-song plan. The setlist is saved in the browser.
- **Song library**: alphabetical and grouped by letter. Filter by *Traditional Carols* or *Festive Favorites*, or search titles and lyrics. One click opens a song.
- **Keyboard & TV tips** and **About & sources** are at the bottom.

**Performance view**
- **Header:** title, key (shape key and sounding key when a capo is used), and position ("Setlist song 3 of 18").
- **Pages mode (default):** each page holds whole verses or choruses, never cut off. A section is split only between complete lines, and only when it alone is taller than the screen. Pages re-flow when the window, text size, chords or key change, keeping your place. Wide screens use two columns when the lines fit.
- **Scroll mode:** continuous lyrics with optional auto-scroll. After you press play there is a countdown (5 seconds from the top of a song, 2 seconds when resuming) so you can pick up the guitar, and the song starts a fifth of the way down the screen so the first lines stay visible while it gets going. It starts paused, the speed is adjustable, and it stops at the end of the song. Nothing moves until you start it, and with *reduce motion* turned on, jumps between sections are instant instead of animated.
- **Toolbar:**
  - Key − / + / reset, and capo − / +. The chord shapes stay the same; the header shows e.g. "G shapes · Capo 2 · sounds in A".
  - Lyric size (24–72, default 42; scaled to the screen), chords on/off, Pages/Scroll, full screen, and ⚙ settings.
  - On narrower screens the key, capo and size controls move into ⚙.
- **Footer:** Prev song · Back (page) · Next (page) · Next song · Songs. Buttons are disabled at the start and end.
- **Saved settings:** key and capo are remembered **per song**. Text size, chords and mode are remembered globally. If browser storage is blocked, defaults are used.

**Keyboard** (ignored while typing in the search box)

| Key | Action |
| --- | --- |
| → / ← | Next / previous page (next / previous section in scroll mode) |
| Page Down / Page Up | Next / previous song (most presentation clickers send these) |
| Space | Next page; in scroll mode, start/pause auto-scroll |
| ↑ / ↓ | Scroll a little (scroll mode) |
| + / − / 0 | Transpose up / down / reset key |
| C | Show / hide chords |
| F | Full screen |
| Esc | Close settings or help, or leave full screen |

Swiping left or right on a touch screen turns the page.

## Put it on the TV from a MacBook

1. Open the app in Safari or Chrome on the Mac.
2. **AirPlay:** Control Center → Screen Mirroring → choose the TV. **HDMI:** plug in, then System Settings → Displays → choose the TV → *Use as: Mirror for Built-in Display*.
3. Press **F** for full screen. Key, capo and text controls hide; a small toolbar keeps Pages/Scroll, auto-scroll play/pause and speed, and exit full screen. Arrows, Page Up/Down and Space keep working.
4. If the text is too large or small on the TV, use **A / A** in the toolbar (or ⚙). The lyrics are sized from the window, so 1280×720 and 1920×1080 look the same, just sharper.

The app does not cast by itself; it relies on the Mac's own mirroring.

## Host it online (optional)

This repo publishes itself to GitHub Pages: `.github/workflows/deploy.yml` runs the tests, builds the app and deploys it every time `main` changes. To do the same on a fork, turn it on once under **Settings → Pages → Build and deployment → Source: GitHub Actions**.

`npm run build` makes plain static files in `dist/` with relative paths, so they also work on any other static host, such as Vercel, Netlify or your own web server.

## Songs included

Default setlist, in order (18 songs):

| # | Song | Key | Chart |
| --- | --- | --- | --- |
| 1 | Jingle Bells | G | upstream, reviewed |
| 2 | Deck the Halls | D | upstream, reviewed |
| 3 | O Christmas Tree | G | upstream, reviewed |
| 4 | We Wish You a Merry Christmas | G | upstream, reviewed |
| 5 | Joy to the World | G | upstream, reviewed |
| 6 | O Come, All Ye Faithful | G | upstream, reviewed |
| 7 | Hark! The Herald Angels Sing | G | upstream, reviewed |
| 8 | Angels We Have Heard on High | D | upstream, reviewed |
| 9 | The First Noel | D | upstream, transposed C → D |
| 10 | Away in a Manger | G | original chart (from the public-domain hymn harmony) |
| 11 | O Little Town of Bethlehem | G | original chart (from the public-domain hymn harmony) |
| 12 | We Three Kings | Em | upstream, reviewed |
| 13 | God Rest Ye Merry, Gentlemen | Em | upstream, reviewed |
| 14 | Good King Wenceslas | G | upstream, reviewed |
| 15 | O Holy Night | C | original chart |
| 16 | Silent Night | G | upstream, reviewed |
| 17 | The Twelve Days of Christmas | D | upstream, reviewed |
| 18 | Auld Lang Syne | G | upstream, reviewed |

Also in the library: **Up on the Housetop** (D, upstream, transposed C → D).

Every chorus is written out in full wherever it is sung; there are no "repeat chorus" notes. Each song's entry in `src/data/catalog.json` records:
- its words and music credits, and its source file and URL at the pinned commit
- the arrangement credit and a rights statement
- every edit made to the upstream chart

## Sources and credits

- **Chord charts:** [cardinote/christmas-chords-lyrics](https://github.com/cardinote/christmas-chords-lyrics), commit `9d66c51ce7481a56de6b12ce314607e8060929b5`. MIT License, © 2020 Cardinote Inc. The untouched upstream files, its LICENSE and README are kept in `third_party/cardinote-christmas-chords-lyrics/`. Only the original ChordPro text was used, never PDFs.
- **Away in a Manger** (tune MUELLER) and **O Little Town of Bethlehem** (tune ST. LOUIS): the chords were worked out from the four-part hymn harmony in the CC0 / public-domain [Mutopia Project](https://www.mutopiaproject.org/) scores. They are linked in the catalog and were not bundled.
- **O Holy Night:** an original chart written for this songbook from the public-domain melody (Adam, 1847; English by John S. Dwight, 1855).
- **References only, not bundled:** Bells Christmas Music and David Stone's lead sheets. The About panel links to them; none of their files are included.
- **Rights:** all words and melodies are public domain. Song rights are kept separate from the code licence. The app code is MIT (`LICENSE`), and all third-party terms are in `src/data/THIRD_PARTY_NOTICES.md` (also served as `THIRD_PARTY_NOTICES.md`).
- **Art and fonts:** the pixel-art banner at the top of this README was made with Claude Design for this project. The decorations in the app are original inline SVG. Fonts are system fonts: Georgia for titles, the system sans-serif for lyrics. No web fonts are loaded.

## Add a song

1. Add a ChordPro file to `src/data/songs/<slug>.cho`:
   ```
   {title: Song Title}
   {key: G}

   {start_of_verse: Verse 1}
   [G]Words with [C]chords in [D7]brackets
   {end_of_verse}

   {start_of_chorus: Chorus}
   [G]Chorus line…
   {end_of_chorus}

   {repeat: Chorus}
   ```
   - `{repeat: Label}` (an extension) inserts a full copy of the section with that label. Plain `{chorus}` repeats the last chorus.
   - Verses without a label are numbered automatically.
   - Supported chords: roots A–G with # or b, minor, 7, maj7, m7, sus2/4, add9, 6, 9, dim, aug, and slash basses. Anything else is flagged by the tests.
2. Add an entry to `songs` in `src/data/catalog.json`. Copy an existing one and fill in `slug`, `title`, `file`, `category`, `key`, `credits`, `source` and `rights`. Optionally add the slug to `defaultSetlist`.
3. Run `npm test`. The catalog test fails if the file has parse warnings, unsupported chords, missing rights or credits, a section without chords, or a "repeat chorus" instruction.

Only add songs that are public domain or that you have permission to use.

## Tests

```bash
npm test          # unit tests (vitest)
npm run build     # type-check + production build
npm run smoke     # browser smoke test of the built app (needs Playwright + Chromium)
```

- **Unit tests** (107): ChordPro parsing, transposition across all 12 semitones, pagination, and a check of every bundled chart.
  - Transposition covers accidental spelling by key, minor/7th/sus/extension/slash chords, and examples such as G→A, Em→F♯m, D7→E7 and G/B→A/C♯ at +2.
- **Smoke test** (`scripts/smoke.cjs`): uses Playwright with the system Chromium (`npm i -D playwright && npx playwright install chromium` if you don't have it).
  - **Layout:** every song at 1920×1080, 1280×720, 1512×982 (MacBook), 1024×768 (tablet) and 390×844 (phone), plus 24 px and 72 px text on the longest songs. It pages through each song and checks:
    - every line appears exactly once
    - nothing overflows or is clipped
    - no horizontal scroll
    - no overlapping chords
    - no lyrics under the controls
  - **Behaviour:** arrow keys, Space, PageUp/PageDown, transpose, capo, chord toggle, Esc, full screen, auto-scroll (starts, pauses, stops at the end), typing in search, and setlist edits.
  - **Persistence and offline:** settings persist across a reload, every song renders with the network off, and the app works with storage blocked. `SHOTS=1 npm run smoke` saves screenshots to `screenshots/`.

Results at the time of writing: all 107 unit tests pass, the build succeeds, and the smoke test passes with no problems.

## Known limitations

- **Original charts (Away in a Manger, O Little Town, O Holy Night):** these were checked carefully against the hymn harmony and melody, but they have not been played through by a person yet. O Little Town simplifies some of the hymn's passing chromatic chords. In O Holy Night verse 2, the chord placement under the refrain is approximate. Have a quick strum through before the guests arrive.
- **Upstream charts:** a few lines have no chord marked where the previous chord simply continues (for example parts of Joy to the World).
- **Songs left out:** The Holly and the Ivy, Go Tell It on the Mountain, I Saw Three Ships, Jolly Old St. Nicholas and Once in Royal David's City are not included, because their charts could not be verified with confidence.
- **Offline:** the app is fully bundled, but it has no service worker. Offline means after it has loaded in an open tab (or via `npm run preview` on the Mac). It does not reopen from a cold browser start without a connection.
- **Full screen:** Safari on iPhone does not support the Fullscreen API. There, **F** switches to a focus mode that hides the toolbar instead.

## Contributing

Song fixes and new public-domain carols are welcome. Follow [Add a song](#add-a-song), run `npm test`, and open a pull request. Please include where the chords came from, and only add songs that are public domain or that you have permission to share.

## License

The app code is released under the [MIT License](LICENSE), © 2026 Ben Jones. The songs are public domain. The chord charts based on [cardinote/christmas-chords-lyrics](https://github.com/cardinote/christmas-chords-lyrics) are used under its MIT License (© 2020 Cardinote Inc.). Full credits and notices are in [`src/data/THIRD_PARTY_NOTICES.md`](src/data/THIRD_PARTY_NOTICES.md).

<div align="center">

```
                         .            *            .         __
             *                       /.\               *    |==|
                    .               /..'\           .       |==|
                                    /'.'\                    ||
      _______________________      /.''.'\                   ||
     |  ___________________  |     /.'.'.\        ~ ~      _||_
     | |      (    )       | |    /'.''.'.\     carols    /    \
     | |     ) (  ) (      | |    /.'.'.'.\       ~ ~     \ () /
     | |    (  ) \/ ( )    | |   /'.'.''.'.\              /    \
     | |   _/\/\/\/\/\_    | |   ^^^^[_]^^^^             \____/
     |_|__[____________]___|_|
   ==============================================================

           C H R I S T M A S   B Y   T H E   F I R E
                  ~ a family carol sing-along ~
```

<sub>Made for singing together. Merry Christmas! 🎄🔥</sub>
</div>
