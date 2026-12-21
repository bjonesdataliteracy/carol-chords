import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { paginate, pageForSection, firstSectionOnPage, type Page, type SectionMeasure } from '../lib/paginate';
import { CAPO_MAX, FONT_STEP, type DisplaySettings, type SongPref } from '../lib/settings';
import { normalizeOffset, transposeChord, transposeKey } from '../lib/transpose';
import type { Section, Song } from '../lib/types';
import { ChordLine } from './ChordLine';
import { FaintSprig } from './Decor';
import { Icon } from './Icon';
import { KeyboardHelp } from './KeyboardHelp';
import { Btn, ImmersiveControls, PerformanceControls, SettingsPanel } from './PerformanceControls';

interface Props {
  song: Song;
  index: number;
  total: number;
  listLabel: string;
  prevSong?: Song;
  nextSong?: Song;
  onPrevSong: () => void;
  onNextSong: () => void;
  onExit: () => void;
  settings: DisplaySettings;
  updateSettings: (patch: Partial<DisplaySettings>) => void;
  pref: SongPref;
  setPref: (pref: SongPref) => void;
}

/* ---------- small hooks ---------- */

function useViewport() {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return size;
}

function useElementSize(ref: React.RefObject<HTMLElement>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const cs = getComputedStyle(el);
      const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const h = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      setSize((s) => (Math.abs(s.w - w) < 0.5 && Math.abs(s.h - h) < 0.5 ? s : { w, h }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return reduced;
}

type FsDoc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => Promise<void> };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };

function fullscreenElement(): Element | null {
  const d = document as FsDoc;
  return d.fullscreenElement ?? d.webkitFullscreenElement ?? null;
}
function fullscreenSupported(): boolean {
  const el = document.documentElement as FsEl;
  return Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
}

/** Don't steal keys while someone is typing or using a form control. */
function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  if (t.isContentEditable) return true;
  const tag = t.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/* ---------- section rendering ---------- */

function SectionBlock({
  section,
  index,
  from = 0,
  to,
  continued = false,
  showChords,
  displayChord,
}: {
  section: Section;
  index: number;
  from?: number;
  to?: number;
  continued?: boolean;
  showChords: boolean;
  displayChord: (c: string) => string;
}) {
  const lines = section.lines.slice(from, to ?? section.lines.length);
  return (
    <section className={`sec kind-${section.kind}`} data-sec={index}>
      <div className="sec-label">
        {section.label || '\u00a0'}
        {continued && <span className="sec-cont"> (continued)</span>}
      </div>
      {lines.map((line, i) => (
        <div className="line-wrap" data-line={from + i} key={from + i}>
          <ChordLine line={line} showChords={showChords} displayChord={displayChord} />
        </div>
      ))}
    </section>
  );
}

const LEAD_IN_TOP_MS = 5000;
const LEAD_IN_RESUME_MS = 2000;
/** Empty space above the first line in scroll mode, as a fraction of the lyrics area's height. */
const SCROLL_HEADROOM = 0.2;

/* ---------- main view ---------- */

export function PerformanceView(props: Props) {
  const { song, settings, updateSettings, pref, setPref } = props;
  const sections = song.parsed.sections;

  const shapeKey = transposeKey(song.key, pref.transpose);
  const soundingKey = transposeKey(shapeKey, pref.capo);
  const displayChord = useCallback(
    (c: string) => transposeChord(c, pref.transpose, shapeKey),
    [pref.transpose, shapeKey],
  );

  const viewport = useViewport();
  const reducedMotion = usePrefersReducedMotion();
  // Font size is specified for a 1080p screen and scales with the window.
  const scale = Math.min(2, Math.max(0.5, Math.min(viewport.w / 1920, viewport.h / 1080)));
  const lyricPx = Math.max(15, Math.round(settings.fontSize * scale));

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stage = useElementSize(stageRef);

  const [pages, setPages] = useState<Page[]>([{ columns: [[]] }]);
  const [layout, setLayout] = useState({ cols: 1, colWidth: 0, gap: 0 });
  const [pageIndex, setPageIndex] = useState(0);
  const anchorSection = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [scrollSection, setScrollSection] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(fullscreenElement()));
  const [focusMode, setFocusMode] = useState(false); // fallback when the Fullscreen API is unavailable
  const [toast, setToast] = useState<{ msg: string; id: number } | null>(null);

  const showToast = useCallback((msg: string) => setToast({ msg, id: Date.now() }), []);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 1700);
    return () => window.clearTimeout(t);
  }, [toast]);

  // New song: back to the top.
  useEffect(() => {
    setPageIndex(0);
    anchorSection.current = 0;
    setPlaying(false);
    setScrollSection(0);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [song.slug]);

  /* ----- measure and paginate (pages mode) ----- */
  useLayoutEffect(() => {
    const m = measureRef.current;
    if (!m || stage.w <= 0 || stage.h <= 0) return;
    const gap = Math.round(lyricPx * 1.8);
    m.style.width = 'max-content';
    const widest = Math.ceil(m.getBoundingClientRect().width) + 2;
    const twoCols = stage.w >= widest * 2 + gap && stage.w >= 900;
    const cols = twoCols ? 2 : 1;
    const colWidth = Math.min(widest, cols === 2 ? (stage.w - gap) / 2 : stage.w);
    m.style.width = `${colWidth}px`;
    const measures: SectionMeasure[] = [];
    m.querySelectorAll<HTMLElement>('section[data-sec]').forEach((secEl) => {
      const label = secEl.querySelector<HTMLElement>('.sec-label');
      const lines = [...secEl.querySelectorAll<HTMLElement>('.line-wrap')].map((l) => l.getBoundingClientRect().height);
      measures.push({
        header: label ? label.getBoundingClientRect().height : 0,
        lines,
        gap: parseFloat(getComputedStyle(secEl).marginBottom) || 0,
      });
    });
    const next = paginate(measures, Math.floor(stage.h) - 2, cols);
    setLayout({ cols, colWidth, gap });
    setPages(next);
    setPageIndex(Math.min(pageForSection(next, anchorSection.current), next.length - 1));
  }, [song.slug, sections, stage.w, stage.h, lyricPx, settings.showChords, pref.transpose, settings.mode]);

  const pageCount = pages.length;
  const page = pages[Math.min(pageIndex, pageCount - 1)];

  const currentPage = Math.min(pageIndex, pageCount - 1);
  const goPage = useCallback(
    (delta: number) => {
      const n = Math.max(0, Math.min(pageCount - 1, currentPage + delta));
      if (n === currentPage) {
        if (delta > 0) showToast(props.nextSong ? 'End of song · Page Down for the next song' : 'End of the setlist');
        else showToast('Start of song');
        return;
      }
      anchorSection.current = firstSectionOnPage(pages[n]);
      setPageIndex(n);
    },
    [pageCount, pages, currentPage, showToast, props.nextSong],
  );

  /* ----- scroll mode ----- */
  const lineHeightPx = lyricPx * (settings.showChords ? 2.25 : 1.45);

  // Lead-in: a short countdown before auto-scroll moves, so the host can pick up the guitar.
  // Longer from the top of a song, shorter when resuming. Speed changes do not restart it.
  const scrollStartAt = useRef(0);
  const [leadIn, setLeadIn] = useState(0);
  useEffect(() => {
    if (!playing) {
      setLeadIn(0);
      return;
    }
    const el = scrollRef.current;
    const atTop = !el || el.scrollTop < 4;
    scrollStartAt.current = performance.now() + (atTop ? LEAD_IN_TOP_MS : LEAD_IN_RESUME_MS);
    const tick = () => setLeadIn(Math.max(0, Math.ceil((scrollStartAt.current - performance.now()) / 1000)));
    tick();
    const t = window.setInterval(tick, 200);
    return () => window.clearInterval(t);
  }, [playing]);

  useEffect(() => {
    if (!playing || settings.mode !== 'scroll') return;
    const el = scrollRef.current;
    if (!el) return;
    let last = performance.now();
    let carry = 0;
    let raf = 0;
    const pxPerSec = lineHeightPx * settings.scrollSpeed * 0.06;
    const step = (now: number) => {
      if (now < scrollStartAt.current) {
        last = now;
        raf = requestAnimationFrame(step);
        return;
      }
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      carry += pxPerSec * dt;
      const whole = Math.floor(carry);
      if (whole >= 1) {
        el.scrollTop += whole;
        carry -= whole;
      }
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        setPlaying(false);
        showToast('End of song');
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, settings.mode, settings.scrollSpeed, lineHeightPx, showToast]);

  useEffect(() => {
    if (settings.mode !== 'scroll') setPlaying(false);
  }, [settings.mode]);

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const secs = [...el.querySelectorAll<HTMLElement>('section[data-sec]')];
    let current = 0;
    for (const s of secs) if (s.offsetTop - el.offsetTop <= el.scrollTop + 8) current = Number(s.dataset.sec);
    setScrollSection(current);
    anchorSection.current = current;
  }, []);

  // Keep your place when switching from pages to scroll.
  useLayoutEffect(() => {
    if (settings.mode !== 'scroll') return;
    const el = scrollRef.current;
    const target = el?.querySelector<HTMLElement>(`section[data-sec="${anchorSection.current}"]`);
    if (el && target) el.scrollTop = anchorSection.current === 0 ? 0 : target.offsetTop - el.offsetTop;
  }, [settings.mode]);

  const scrollToSection = useCallback(
    (delta: number) => {
      const el = scrollRef.current;
      if (!el) return;
      const secs = [...el.querySelectorAll<HTMLElement>('section[data-sec]')];
      const top = el.scrollTop;
      // The first section counts as the very top, so going back to it shows the headroom again.
      const tops = secs.map((s, i) => (i === 0 ? 0 : s.offsetTop - el.offsetTop));
      let target: number | undefined;
      if (delta > 0) target = tops.find((t) => t > top + 4);
      else target = [...tops].reverse().find((t) => t < top - 4);
      if (target === undefined) {
        showToast(delta > 0 ? 'Last section' : 'Start of song');
        return;
      }
      el.scrollTo({ top: target, behavior: reducedMotion ? 'auto' : 'smooth' });
    },
    [reducedMotion, showToast],
  );

  const scrollByAmount = useCallback(
    (dir: number) => {
      const el = scrollRef.current;
      if (!el) return;
      el.scrollBy({ top: dir * el.clientHeight * 0.3, behavior: reducedMotion ? 'auto' : 'smooth' });
    },
    [reducedMotion],
  );

  /* ----- actions ----- */
  const transpose = useCallback(
    (delta: number) => {
      const t = normalizeOffset(pref.transpose + delta);
      setPref({ ...pref, transpose: t });
      showToast(`Chord shapes in ${transposeKey(song.key, t)}`);
    },
    [pref, setPref, showToast, song.key],
  );
  const resetKey = useCallback(() => {
    setPref({ ...pref, transpose: 0 });
    showToast(`Original key: ${song.key}`);
  }, [pref, setPref, showToast, song.key]);
  const changeCapo = useCallback(
    (delta: number) => {
      const capo = Math.max(0, Math.min(CAPO_MAX, pref.capo + delta));
      setPref({ ...pref, capo });
      showToast(capo === 0 ? 'No capo' : `Capo ${capo} · sounds in ${transposeKey(shapeKey, capo)}`);
    },
    [pref, setPref, showToast, shapeKey],
  );
  const changeFont = useCallback(
    (delta: number) => {
      updateSettings({ fontSize: settings.fontSize + delta * FONT_STEP });
    },
    [settings.fontSize, updateSettings],
  );
  const toggleChords = useCallback(() => {
    updateSettings({ showChords: !settings.showChords });
    showToast(settings.showChords ? 'Lyrics only' : 'Chords shown');
  }, [settings.showChords, updateSettings, showToast]);
  const togglePlay = useCallback(() => {
    setPlaying((p) => !p);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const d = document as FsDoc;
    if (fullscreenElement()) {
      (d.exitFullscreen ?? d.webkitExitFullscreen)?.call(d);
      return;
    }
    if (focusMode) {
      setFocusMode(false);
      return;
    }
    if (fullscreenSupported()) {
      const el = document.documentElement as FsEl;
      const req = el.requestFullscreen ?? el.webkitRequestFullscreen;
      Promise.resolve(req?.call(el)).catch(() => {
        setFocusMode(true);
        showToast('Full screen unavailable: showing focus mode (Esc to leave)');
      });
    } else {
      setFocusMode(true);
      showToast('Full screen unavailable: showing focus mode (Esc to leave)');
    }
  }, [focusMode, showToast]);

  useEffect(() => {
    const on = () => setIsFullscreen(Boolean(fullscreenElement()));
    document.addEventListener('fullscreenchange', on);
    document.addEventListener('webkitfullscreenchange', on);
    return () => {
      document.removeEventListener('fullscreenchange', on);
      document.removeEventListener('webkitfullscreenchange', on);
    };
  }, []);

  /* ----- keyboard ----- */
  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => {});
  keyHandler.current = (e: KeyboardEvent) => {
    if (e.defaultPrevented) return;
    if (isTypingTarget(e.target)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return; // leave browser shortcuts (zoom, tabs) alone
    if (helpOpen) return; // the help dialog handles Escape itself
    const onButton = e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement;
    const scrollMode = settings.mode === 'scroll';
    const handled = () => e.preventDefault();

    switch (e.key) {
      case 'ArrowRight':
        handled();
        if (scrollMode) scrollToSection(1);
        else goPage(1);
        return;
      case 'ArrowLeft':
        handled();
        if (scrollMode) scrollToSection(-1);
        else goPage(-1);
        return;
      case 'ArrowDown':
      case 'ArrowUp':
        if (scrollMode) {
          handled();
          scrollByAmount(e.key === 'ArrowDown' ? 1 : -1);
        }
        return;
      case 'PageDown':
        handled();
        if (!e.repeat) {
          if (props.nextSong) props.onNextSong();
          else showToast('This is the last song');
        }
        return;
      case 'PageUp':
        handled();
        if (!e.repeat) {
          if (props.prevSong) props.onPrevSong();
          else showToast('This is the first song');
        }
        return;
      case ' ':
      case 'Spacebar':
        if (onButton) return; // let Space press the focused button as usual
        handled();
        if (e.repeat) return;
        if (scrollMode) togglePlay();
        else goPage(1);
        return;
      case 'Escape':
        if (settingsOpen) {
          handled();
          setSettingsOpen(false);
        } else if (focusMode) {
          handled();
          setFocusMode(false);
        }
        return;
    }
    if (e.repeat) return;
    switch (e.key) {
      case 'f':
      case 'F':
        handled();
        toggleFullscreen();
        return;
      case '+':
      case '=':
        handled();
        transpose(1);
        return;
      case '-':
      case '_':
        handled();
        transpose(-1);
        return;
      case '0':
        handled();
        resetKey();
        return;
      case 'c':
      case 'C':
        handled();
        toggleChords();
        return;
      case '?':
        handled();
        setHelpOpen(true);
        return;
    }
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keyHandler.current(e);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  /* ----- touch swipe (pages mode) ----- */
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = touchStart.current;
    touchStart.current = null;
    if (!s || settings.mode !== 'paged') return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) goPage(dx < 0 ? 1 : -1);
  };

  /* ----- derived labels ----- */
  const pageLabels = useMemo(() => {
    if (!page) return '';
    const names: string[] = [];
    for (const col of page.columns)
      for (const b of col) {
        const l = sections[b.section]?.label;
        if (l && !names.includes(l)) names.push(l);
      }
    return names.join(' · ');
  }, [page, sections]);

  const positionText =
    settings.mode === 'paged'
      ? `${pageLabels}${pageLabels ? ' — ' : ''}Page ${Math.min(pageIndex, pageCount - 1) + 1} of ${pageCount}`
      : `${sections[scrollSection]?.label ?? ''}${playing ? ' — auto-scrolling' : ''}`;

  const keyText =
    pref.capo > 0
      ? `${shapeKey} shapes · Capo ${pref.capo} · sounds in ${soundingKey}`
      : `Key of ${shapeKey}${pref.transpose !== 0 ? ` (original ${song.key})` : ''}`;

  const immersive = isFullscreen || focusMode;
  const style = {
    '--lyric-size': `${lyricPx}px`,
    '--ui-scale': String(scale),
  } as CSSProperties;

  const controls = {
    shapeKey,
    transpose: pref.transpose,
    capo: pref.capo,
    onTranspose: transpose,
    onResetKey: resetKey,
    onCapo: changeCapo,
    settings,
    onFont: changeFont,
    onToggleChords: toggleChords,
    onMode: (mode: DisplaySettings['mode']) => updateSettings({ mode }),
    playing,
    onTogglePlay: togglePlay,
    onSpeed: (d: number) => updateSettings({ scrollSpeed: settings.scrollSpeed + d }),
    fullscreen: immersive,
    onFullscreen: toggleFullscreen,
    onSettings: () => setSettingsOpen((o) => !o),
    settingsOpen,
  };

  const pageWidth = layout.cols * layout.colWidth + (layout.cols - 1) * layout.gap;

  return (
    <div
      ref={rootRef}
      className={`perform${immersive ? ' immersive' : ''}${settings.showChords ? '' : ' lyrics-only'}${reducedMotion ? ' reduced-motion' : ''}`}
      style={style}
    >
      <FaintSprig className="sprig sprig-left" />
      <FaintSprig className="sprig sprig-right" flip />

      <header className="perf-head">
        <div className="perf-title">
          <h1>{song.title}</h1>
          <p className="perf-meta">
            <span className="perf-key">{keyText}</span>
            <span className="perf-progress">
              {props.listLabel} {props.index + 1} of {props.total}
            </span>
          </p>
        </div>
        {immersive ? <ImmersiveControls {...controls} /> : <PerformanceControls {...controls} />}
      </header>

      {settingsOpen && !immersive && (
        <SettingsPanel
          {...controls}
          onHelp={() => {
            setSettingsOpen(false);
            setHelpOpen(true);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      <div className="stage" ref={stageRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {settings.mode === 'paged' ? (
          <div
            className="page"
            key={`${song.slug}-${pageIndex}`}
            style={{
              width: pageWidth > 0 ? `${pageWidth}px` : undefined,
              gridTemplateColumns: `repeat(${layout.cols}, ${layout.colWidth > 0 ? `${layout.colWidth}px` : '1fr'})`,
              columnGap: `${layout.gap}px`,
            }}
            aria-live="polite"
          >
            {page?.columns.map((col, ci) => (
              <div className="col" key={ci}>
                {col.map((b) =>
                  sections[b.section] ? (
                  <SectionBlock
                    key={`${b.section}-${b.from}`}
                    section={sections[b.section]}
                    index={b.section}
                    from={b.from}
                    to={b.to}
                    continued={b.continued}
                    showChords={settings.showChords}
                    displayChord={displayChord}
                  />
                  ) : null,
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="scroller" ref={scrollRef} onScroll={onScroll} tabIndex={-1}>
            <div className="scroll-content" style={{ width: layout.colWidth > 0 ? `${Math.max(layout.colWidth, 0)}px` : undefined }}>
              {/* Headroom so the first line starts below the top of the screen and stays visible while auto-scroll gets going. */}
              <div className="scroll-headroom" aria-hidden="true" style={{ height: `${Math.round(stage.h * SCROLL_HEADROOM)}px` }} />
              {sections.map((s, i) => (
                <SectionBlock key={s.id} section={s} index={i} showChords={settings.showChords} displayChord={displayChord} />
              ))}
              <div className="scroll-end">— end of {song.title} —</div>
            </div>
          </div>
        )}
      </div>

      {/* Hidden copy used only to measure line heights for pagination. */}
      <div className="measure" ref={measureRef} aria-hidden="true">
        {sections.map((s, i) => (
          <SectionBlock key={s.id} section={s} index={i} showChords={settings.showChords} displayChord={displayChord} />
        ))}
      </div>

      <footer className="perf-foot">
        <Btn onClick={props.onPrevSong} label={props.prevSong ? `Previous song: ${props.prevSong.title}` : 'No previous song'} disabled={!props.prevSong} className="nav-btn" title="Previous song (Page Up)">
          <Icon name="prevSong" />
          <span className="nav-text">Prev song</span>
        </Btn>
        <Btn
          onClick={() => (settings.mode === 'scroll' ? scrollToSection(-1) : goPage(-1))}
          label="Previous page"
          disabled={settings.mode === 'paged' && pageIndex <= 0}
          className="nav-btn nav-main"
          title="Previous page (←)"
        >
          <Icon name="prev" />
          <span className="nav-text">Back</span>
        </Btn>
        <div className="perf-position" aria-live="polite">
          {positionText}
        </div>
        <Btn
          onClick={() => (settings.mode === 'scroll' ? scrollToSection(1) : goPage(1))}
          label="Next page"
          disabled={settings.mode === 'paged' && pageIndex >= pageCount - 1}
          className="nav-btn nav-main"
          title="Next page (→ or Space)"
        >
          <span className="nav-text">Next</span>
          <Icon name="next" />
        </Btn>
        <Btn onClick={props.onNextSong} label={props.nextSong ? `Next song: ${props.nextSong.title}` : 'No next song'} disabled={!props.nextSong} className="nav-btn" title="Next song (Page Down)">
          <span className="nav-text">{props.nextSong ? `Next: ${props.nextSong.title}` : 'Next song'}</span>
          <Icon name="nextSong" />
        </Btn>
        <Btn onClick={props.onExit} label="Song list" className="nav-btn" title="Back to the song list">
          <Icon name="list" />
          <span className="nav-text">Songs</span>
        </Btn>
      </footer>

      {playing && leadIn > 0 && settings.mode === 'scroll' && (
        <div className="lead-in" role="status">
          Scrolling in {leadIn}…
        </div>
      )}
      {toast && (
        <div className="toast" role="status" key={toast.id}>
          {toast.msg}
        </div>
      )}
      {helpOpen && <KeyboardHelp onClose={() => setHelpOpen(false)} />}
    </div>
  );
}
