/*
 * Smoke and layout test for the production build.
 *
 *   npm run build && npm run smoke            (needs the `playwright` package and a Chromium)
 *   SHOTS=1 npm run smoke                      also saves screenshots to ./screenshots
 *
 * Checks, for every song at TV and laptop sizes (and a phone/tablet):
 *   - every line of the song appears exactly once across its pages
 *   - nothing is clipped or needs scrolling inside a page, no horizontal page scroll
 *   - chord symbols on the same row never overlap each other
 *   - the lyrics area never sits under the header or footer controls
 * plus keyboard navigation, transposition, capo, chord toggle, auto-scroll,
 * persistence across reload and working offline after the first load.
 */
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

const ROOT = path.resolve(__dirname, '..');
const PORT = 4179;
const BASE = `http://127.0.0.1:${PORT}/`;
const SHOTS = process.env.SHOTS === '1';
const failures = [];
const fail = (msg) => {
  failures.push(msg);
  console.log('  ✗ ' + msg);
};
const ok = (msg) => console.log('  ✓ ' + msg);

async function waitForServer(url, ms = 15000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('preview server did not start');
}

/** Runs in the page: inspects the current page of the performance view. */
function inspectPage() {
  const out = { lines: [], problems: [] };
  const stage = document.querySelector('.stage');
  const pageEl = document.querySelector('.page');
  const head = document.querySelector('.perf-head').getBoundingClientRect();
  const foot = document.querySelector('.perf-foot').getBoundingClientRect();
  if (!pageEl) return { lines: [], problems: ['no page element'] };
  if (pageEl.scrollHeight > pageEl.clientHeight + 1) out.problems.push(`page overflows vertically by ${pageEl.scrollHeight - pageEl.clientHeight}px`);
  if (pageEl.scrollWidth > pageEl.clientWidth + 1) out.problems.push(`page overflows horizontally by ${pageEl.scrollWidth - pageEl.clientWidth}px`);
  if (document.documentElement.scrollWidth > window.innerWidth + 1) out.problems.push('document scrolls horizontally');
  const s = stage.getBoundingClientRect();
  if (s.top < head.bottom - 1 || s.bottom > foot.top + 1) out.problems.push('stage overlaps header/footer');
  pageEl.querySelectorAll('section[data-sec]').forEach((sec) => {
    sec.querySelectorAll('.line-wrap').forEach((lw) => {
      out.lines.push(`${sec.dataset.sec}:${lw.dataset.line}`);
      const r = lw.getBoundingClientRect();
      if (r.bottom > foot.top + 1 || r.top < head.bottom - 1) out.problems.push(`line ${sec.dataset.sec}:${lw.dataset.line} is under the controls`);
      if (r.right > window.innerWidth + 1 || r.left < -1) out.problems.push(`line ${sec.dataset.sec}:${lw.dataset.line} is off screen horizontally`);
      const chords = [...lw.querySelectorAll('.chord')].filter((c) => c.textContent.trim()).map((c) => {
        const range = document.createRange();
        range.selectNodeContents(c);
        return { text: c.textContent, rect: range.getBoundingClientRect() };
      });
      for (let i = 0; i < chords.length; i++)
        for (let j = i + 1; j < chords.length; j++) {
          const a = chords[i].rect, b = chords[j].rect;
          const sameRow = Math.abs(a.top - b.top) < 2;
          if (sameRow && a.left < b.right - 0.5 && b.left < a.right - 0.5)
            out.problems.push(`chords overlap: ${chords[i].text} / ${chords[j].text} in line ${sec.dataset.sec}:${lw.dataset.line}`);
        }
    });
  });
  return out;
}

async function songLineCount(page) {
  return page.evaluate(() => document.querySelectorAll('.measure .line-wrap').length);
}

async function checkSong(page, slug, label) {
  await page.goto(`${BASE}#/sing/${slug}?from=library`);
  await page.waitForSelector('.page section');
  await page.waitForTimeout(60);
  const expected = await songLineCount(page);
  const seen = [];
  let pages = 0;
  for (let guard = 0; guard < 60; guard++) {
    const r = await page.evaluate(inspectPage);
    pages++;
    for (const p of r.problems) fail(`${label} ${slug} page ${pages}: ${p}`);
    seen.push(...r.lines);
    if (SHOTS && pages === 1) await page.screenshot({ path: path.join(ROOT, 'screenshots', `${label}-${slug}.png`) });
    const nextDisabled = await page.$eval('.nav-main[aria-label="Next page"]', (b) => b.disabled);
    if (nextDisabled) break;
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(30);
  }
  const unique = new Set(seen);
  if (unique.size !== seen.length) fail(`${label} ${slug}: some lines shown twice`);
  if (unique.size !== expected) fail(`${label} ${slug}: showed ${unique.size} of ${expected} lines`);
  return pages;
}

(async () => {
  if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) throw new Error('run `npm run build` first');
  if (SHOTS) fs.mkdirSync(path.join(ROOT, 'screenshots'), { recursive: true });
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], {
    cwd: ROOT,
    stdio: 'ignore',
  });
  let browser;
  try {
    await waitForServer(BASE);
    browser = await chromium.launch();
    const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/catalog.json'), 'utf8'));
    const slugs = catalog.songs.map((s) => s.slug);

    const viewports = [
      ['tv1080', 1920, 1080],
      ['laptop720', 1280, 720],
      ['mbp14', 1512, 982],
      ['tablet', 1024, 768],
      ['phone', 390, 844],
    ];
    for (const [label, width, height] of viewports) {
      console.log(`\n${label} (${width}×${height})`);
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      page.on('pageerror', (e) => fail(`${label}: page error ${e.message}`));
      await page.goto(BASE);
      await page.waitForSelector('.start-btn');
      if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) fail(`${label}: selection screen scrolls horizontally`);
      if (SHOTS) await page.screenshot({ path: path.join(ROOT, 'screenshots', `${label}-select.png`), fullPage: true });
      const counts = [];
      for (const slug of slugs) counts.push(`${await checkSong(page, slug, label)}`);
      ok(`all ${slugs.length} songs laid out; pages per song: ${counts.join(' ')}`);

      // Biggest and smallest text sizes on the long songs.
      for (const size of [72, 24]) {
        await page.evaluate((s) => {
          const k = 'cbtf.v1.display';
          const d = JSON.parse(localStorage.getItem(k) || '{}');
          localStorage.setItem(k, JSON.stringify({ showChords: true, mode: 'paged', scrollSpeed: 4, ...d, fontSize: s }));
        }, size);
        for (const slug of ['the-twelve-days-of-christmas', 'o-holy-night', 'hark-the-herald-angels-sing']) {
          await checkSong(page, slug, `${label}@${size}px`);
        }
      }
      await page.evaluate(() => localStorage.clear());
      ok('72px and 24px text checked on long songs');
      await context.close();
    }

    console.log('\nbehaviour (1920×1080)');
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();
    page.on('pageerror', (e) => fail(`page error ${e.message}`));
    await page.goto(BASE);
    await page.click('.start-btn');
    await page.waitForSelector('.page section');
    const title = () => page.$eval('.perf-title h1', (h) => h.textContent);
    if ((await title()) !== 'Jingle Bells') fail('Start Singing should open the first setlist song');
    else ok('Start Singing opens the first song in the setlist');

    const pos = () => page.$eval('.perf-position', (e) => e.textContent);
    const p1 = await pos();
    await page.keyboard.press('ArrowRight');
    const p2 = await pos();
    await page.keyboard.press('ArrowLeft');
    const p3 = await pos();
    if (p1 === p2 || p1 !== p3) fail(`arrow keys should page (${p1} / ${p2} / ${p3})`);
    else ok('→/← change page');
    await page.keyboard.press(' ');
    if ((await pos()) === p1) fail('Space should advance a page');
    else ok('Space advances a page');

    await page.keyboard.press('PageDown');
    await page.waitForTimeout(50);
    if ((await title()) !== 'Deck the Halls') fail('PageDown should go to the next song');
    else ok('PageDown → next song');
    await page.keyboard.press('PageUp');
    await page.waitForTimeout(50);
    if ((await title()) !== 'Jingle Bells') fail('PageUp should go back');
    else ok('PageUp → previous song');
    if (!(await page.$eval('.perf-foot .nav-btn', (b) => b.disabled))) fail('Prev song should be disabled on the first song');
    else ok('Previous song disabled at the start of the setlist');

    const firstChord = () => page.$eval('.page .chord:not(:empty)', (c) => c.textContent);
    const keyText = () => page.$eval('.perf-key', (e) => e.textContent);
    await page.keyboard.press('+');
    await page.keyboard.press('+');
    if ((await firstChord()) !== 'A' || !(await keyText()).includes('A')) fail(`+ + should give A (got ${await firstChord()}, ${await keyText()})`);
    else ok('+ transposes G → A');
    await page.keyboard.press('-');
    await page.keyboard.press('-');
    await page.keyboard.press('-');
    if ((await firstChord()) !== 'F#') fail(`down three should give F# (got ${await firstChord()})`);
    else ok('− transposes down');
    await page.keyboard.press('0');
    if ((await firstChord()) !== 'G') fail('0 should reset to G');
    else ok('0 resets the key');

    // Capo via the settings panel.
    await page.click('button[aria-label="Settings"]');
    await page.click('.settings-panel button[aria-label="Capo up one fret"]');
    await page.click('.settings-panel button[aria-label="Capo up one fret"]');
    const kt = await keyText();
    if (!/G shapes · Capo 2 · sounds in A/.test(kt) || (await firstChord()) !== 'G') fail(`capo 2 should read "G shapes · Capo 2 · sounds in A" and keep G shapes (got ${kt})`);
    else ok('Capo 2 shows G shapes, sounding A; shapes unchanged');
    await page.keyboard.press('Escape');
    if (await page.$('.settings-panel')) fail('Escape should close settings');
    else ok('Escape closes the settings panel');

    await page.keyboard.press('c');
    if ((await page.$$('.page .chord')).length !== 0) fail('C should hide chords');
    else ok('C hides chords');
    await page.keyboard.press('c');
    if ((await page.$$('.page .chord')).length === 0) fail('C should show chords again');
    else ok('C shows chords');

    // Persistence across reload.
    await page.click('button[aria-label="Larger lyrics"]');
    const size1 = await page.$eval('.perform', (e) => e.style.getPropertyValue('--lyric-size'));
    await page.reload();
    await page.waitForSelector('.page section');
    const size2 = await page.$eval('.perform', (e) => e.style.getPropertyValue('--lyric-size'));
    const kt2 = await keyText();
    if (size1 !== size2) fail(`font size should persist (${size1} vs ${size2})`);
    else ok('text size survives reload');
    if (!kt2.includes('Capo 2')) fail('per-song capo should persist');
    else ok('per-song capo survives reload');
    await page.goto(`${BASE}#/sing/silent-night?from=setlist`);
    await page.waitForSelector('.page section');
    if ((await keyText()).includes('Capo')) fail('capo should be per song');
    else ok('key/capo preferences are per song');

    // Scroll mode and auto-scroll.
    await page.goto(`${BASE}#/sing/the-twelve-days-of-christmas?from=setlist`);
    await page.waitForSelector('.page section');
    await page.click('button[aria-label="Switch to continuous scroll"]');
    await page.waitForSelector('.scroller');
    const top0 = await page.$eval('.scroller', (e) => e.scrollTop);
    await page.keyboard.press(' ');
    await page.waitForTimeout(1500);
    const leadText = await page.$eval('.lead-in', (e) => e.textContent).catch(() => '');
    const topLead = await page.$eval('.scroller', (e) => e.scrollTop);
    if (!/Scrolling in [345]/.test(leadText) || topLead !== top0) fail(`auto-scroll should count down before moving (${leadText}, ${topLead})`);
    else ok(`lead-in countdown before scrolling from the top ("${leadText}")`);
    await page.waitForTimeout(5000);
    const top1 = await page.$eval('.scroller', (e) => e.scrollTop);
    await page.keyboard.press(' ');
    await page.waitForTimeout(300);
    const top2 = await page.$eval('.scroller', (e) => e.scrollTop);
    await page.waitForTimeout(600);
    const top3 = await page.$eval('.scroller', (e) => e.scrollTop);
    if (!(top1 > top0) || top3 !== top2) fail(`auto-scroll should move then pause (${top0} ${top1} ${top2} ${top3})`);
    else ok('Space starts and pauses auto-scroll');
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(500);
    if ((await page.$eval('.scroller', (e) => e.scrollTop)) <= top3) fail('↓ should scroll');
    else ok('↓ scrolls in scroll mode');
    // Run to the end at top speed: it must stop by itself.
    await page.evaluate(() => {
      const el = document.querySelector('.scroller');
      el.scrollTop = el.scrollHeight - el.clientHeight - 30;
    });
    await page.keyboard.press(' ');
    await page.waitForTimeout(5500);
    const playing = await page.$eval('.tb-play', (b) => b.getAttribute('aria-pressed'));
    if (playing !== 'false') fail('auto-scroll should stop at the end of the song');
    else ok('auto-scroll stops at the end of the song');
    await page.click('button[aria-label="Switch to pages"]');

    // Keys are ignored while typing in a form field.
    await page.goto(BASE);
    await page.waitForSelector('.search input');
    await page.fill('.search input', 'silent');
    await page.keyboard.press('c');
    const val = await page.$eval('.search input', (e) => e.value);
    if (val !== 'silentc') fail('typing should not be hijacked');
    else ok('typing in search is not hijacked');
    const results = await page.$$eval('.library .song-title', (els) => els.map((e) => e.textContent));
    await page.fill('.search input', 'silent');
    const results2 = await page.$$eval('.library .song-title', (els) => els.map((e) => e.textContent));
    if (!results2.includes('Silent Night')) fail('search should find Silent Night');
    else ok(`search works (${results2.join(', ')})`);
    void results;

    // Setlist editing and restore.
    await page.fill('.search input', '');
    await page.click('.setlist button[aria-label="Remove Jingle Bells from setlist"]');
    if ((await page.$eval('.start-sub', (e) => e.textContent)) !== 'with Deck the Halls') fail('removing first song should update Start');
    else ok('remove from setlist');
    await page.click('.setlist button[aria-label="Move Deck the Halls down"]');
    const order = await page.$$eval('.setlist .song-title', (els) => els.slice(0, 2).map((e) => e.textContent));
    if (order.join('|') !== 'O Christmas Tree|Deck the Halls') fail(`move down failed: ${order}`);
    else ok('reorder setlist');
    await page.click('.library button[aria-label="Add Jingle Bells to setlist"]');
    await page.reload();
    const last = await page.$$eval('.setlist .song-title', (els) => els[els.length - 1].textContent);
    if (last !== 'Jingle Bells') fail('setlist should persist with added song at the end');
    else ok('setlist saved across reload');
    await page.click('text=Restore default setlist');
    const first = await page.$eval('.setlist .song-title', (e) => e.textContent);
    if (first !== 'Jingle Bells') fail('restore default');
    else ok('Restore default setlist');

    // Library song that is not in the setlist plays through the library.
    await page.click('.library button.song-open:has-text("Up on the Housetop")');
    await page.waitForSelector('.page section');
    if (!(await page.$eval('.perf-progress', (e) => e.textContent)).startsWith('Library song')) fail('library-only song should use library order');
    else ok('one click on a library song opens it');

    // Offline: after the first load everything is bundled.
    await page.goto(BASE);
    await page.waitForSelector('.start-btn');
    await context.setOffline(true);
    let offlineOk = true;
    for (const slug of slugs) {
      await page.evaluate((s) => (window.location.hash = `#/sing/${s}?from=library`), slug);
      await page.waitForTimeout(40);
      const t = await page.$eval('.perf-title h1', (h) => h.textContent).catch(() => '');
      const n = (await page.$$('.page .line-wrap')).length;
      if (!t || n === 0) {
        offlineOk = false;
        fail(`offline: ${slug} did not render`);
      }
    }
    await context.setOffline(false);
    if (offlineOk) ok(`all ${slugs.length} songs render with the network off`);

    // localStorage unavailable: app still works with defaults.
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx2.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
    });
    const p2page = await ctx2.newPage();
    p2page.on('pageerror', (e) => fail(`no-storage page error ${e.message}`));
    await p2page.goto(BASE);
    await p2page.click('.start-btn');
    await p2page.waitForSelector('.page section');
    ok('works when localStorage is blocked');
    await ctx2.close();

    // Fullscreen hides the toolbar but keeps keyboard navigation.
    await page.goto(`${BASE}#/sing/jingle-bells?from=setlist`);
    await page.waitForSelector('.page section');
    await page.keyboard.press('f');
    await page.waitForTimeout(300);
    const immersive = await page.$eval('.perform', (e) => e.classList.contains('immersive'));
    const keyControls = await page.$('button[aria-label="Capo up one fret"], button[aria-label="Larger lyrics"]');
    if (!immersive || keyControls || !(await page.$('.toolbar-immersive'))) fail('F should enter full screen (or focus mode) with only the compact toolbar');
    else ok('F enters full screen / focus mode with a compact toolbar');
    // Auto-scroll is controllable from full screen.
    await page.click('.toolbar-immersive button[aria-label="Switch to continuous scroll"]');
    await page.waitForSelector('.scroller');
    await page.click('.toolbar-immersive button[aria-label="Faster auto-scroll"]');
    await page.click('.toolbar-immersive button[aria-label="Start auto-scroll"]');
    await page.waitForTimeout(6500);
    const fsTop = await page.$eval('.scroller', (e) => e.scrollTop);
    await page.click('.toolbar-immersive button[aria-label="Pause auto-scroll"]');
    if (!(fsTop > 0)) fail('auto-scroll controls should work in full screen');
    else ok('play / pause and speed work in full screen');
    await page.click('.toolbar-immersive button[aria-label="Switch to pages"]');
    await page.waitForSelector('.page section');
    await page.keyboard.press('PageDown');
    await page.waitForTimeout(50);
    if ((await title()) !== 'Deck the Halls') fail('navigation should work in full screen');
    else ok('song navigation works in full screen');
    await context.close();
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
  console.log(failures.length ? `\n${failures.length} problem(s) found` : '\nAll smoke checks passed');
  process.exit(failures.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
