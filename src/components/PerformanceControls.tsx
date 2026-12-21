import type { ReactNode } from 'react';
import { CAPO_MAX, FONT_MAX, FONT_MIN, type DisplaySettings } from '../lib/settings';
import { formatOffset } from '../lib/transpose';
import { Icon } from './Icon';

/** Keeps mouse clicks from leaving focus on a button, so Space/arrows keep driving the show. */
const noFocusOnClick = (e: React.MouseEvent) => e.preventDefault();

export function Btn(props: {
  onClick: () => void;
  label: string;
  children: ReactNode;
  disabled?: boolean;
  pressed?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type="button"
      className={`tb-btn ${props.className ?? ''}`}
      onClick={props.onClick}
      onMouseDown={noFocusOnClick}
      disabled={props.disabled}
      aria-label={props.label}
      aria-pressed={props.pressed}
      title={props.title ?? props.label}
    >
      {props.children}
    </button>
  );
}

export interface ControlsProps {
  shapeKey: string;
  transpose: number;
  capo: number;
  onTranspose: (delta: number) => void;
  onResetKey: () => void;
  onCapo: (delta: number) => void;
  settings: DisplaySettings;
  onFont: (delta: number) => void;
  onToggleChords: () => void;
  onMode: (mode: DisplaySettings['mode']) => void;
  playing: boolean;
  onTogglePlay: () => void;
  onSpeed: (delta: number) => void;
  fullscreen: boolean;
  onFullscreen: () => void;
  onSettings: () => void;
  settingsOpen: boolean;
}

function KeyGroup(p: ControlsProps) {
  return (
    <div className="tb-group" role="group" aria-label="Chord key">
      <Btn onClick={() => p.onTranspose(-1)} label="Transpose chord shapes down a semitone" title="Key down (−)">
        −
      </Btn>
      <span className="tb-value" aria-live="polite">
        <span className="tb-cap">Key</span> {p.shapeKey}
        {p.transpose !== 0 && <span className="tb-off"> {formatOffset(p.transpose)}</span>}
      </span>
      <Btn onClick={() => p.onTranspose(1)} label="Transpose chord shapes up a semitone" title="Key up (+)">
        +
      </Btn>
      <Btn onClick={p.onResetKey} label="Reset to original key" title="Reset key (0)" disabled={p.transpose === 0}>
        <Icon name="reset" />
      </Btn>
    </div>
  );
}

function CapoGroup(p: ControlsProps) {
  return (
    <div className="tb-group" role="group" aria-label="Capo">
      <Btn onClick={() => p.onCapo(-1)} label="Capo down one fret" disabled={p.capo <= 0}>
        −
      </Btn>
      <span className="tb-value">
        <span className="tb-cap">Capo</span> {p.capo}
      </span>
      <Btn onClick={() => p.onCapo(1)} label="Capo up one fret" disabled={p.capo >= CAPO_MAX}>
        +
      </Btn>
    </div>
  );
}

function TextGroup(p: ControlsProps) {
  return (
    <div className="tb-group" role="group" aria-label="Lyric size">
      <Btn onClick={() => p.onFont(-1)} label="Smaller lyrics" disabled={p.settings.fontSize <= FONT_MIN}>
        <span className="a-small">A</span>
      </Btn>
      <span className="tb-value tb-narrow">{p.settings.fontSize}</span>
      <Btn onClick={() => p.onFont(1)} label="Larger lyrics" disabled={p.settings.fontSize >= FONT_MAX}>
        <span className="a-large">A</span>
      </Btn>
    </div>
  );
}

function ScrollGroup(p: ControlsProps) {
  if (p.settings.mode !== 'scroll') return null;
  return (
    <div className="tb-group" role="group" aria-label="Auto-scroll">
      <Btn
        onClick={p.onTogglePlay}
        label={p.playing ? 'Pause auto-scroll' : 'Start auto-scroll'}
        title={p.playing ? 'Pause auto-scroll (Space)' : 'Start auto-scroll (Space)'}
        pressed={p.playing}
        className="tb-play"
      >
        <Icon name={p.playing ? 'pause' : 'play'} />
      </Btn>
      <Btn onClick={() => p.onSpeed(-1)} label="Slower auto-scroll" disabled={p.settings.scrollSpeed <= 1}>
        −
      </Btn>
      <span className="tb-value tb-narrow" title="Auto-scroll speed">
        <span className="tb-cap">Speed</span> {p.settings.scrollSpeed}
      </span>
      <Btn onClick={() => p.onSpeed(1)} label="Faster auto-scroll" disabled={p.settings.scrollSpeed >= 10}>
        +
      </Btn>
    </div>
  );
}

/** The compact toolbar in the performance header. Less-used controls collapse into Settings on small screens. */
export function PerformanceControls(p: ControlsProps) {
  return (
    <div className="toolbar" role="toolbar" aria-label="Song controls">
      <div className="tb-wide">
        <KeyGroup {...p} />
        <CapoGroup {...p} />
        <TextGroup {...p} />
      </div>
      <Btn
        onClick={p.onToggleChords}
        label={p.settings.showChords ? 'Hide chords' : 'Show chords'}
        title="Show/hide chords (C)"
        pressed={p.settings.showChords}
        className="tb-text tb-wide-inline"
      >
        Chords
      </Btn>
      <Btn
        onClick={() => p.onMode(p.settings.mode === 'paged' ? 'scroll' : 'paged')}
        label={p.settings.mode === 'paged' ? 'Switch to continuous scroll' : 'Switch to pages'}
        title={p.settings.mode === 'paged' ? 'Switch to continuous scroll' : 'Switch to pages'}
        className="tb-text tb-wide-inline"
      >
        {p.settings.mode === 'paged' ? 'Pages' : 'Scroll'}
      </Btn>
      <ScrollGroup {...p} />
      <Btn onClick={p.onFullscreen} label={p.fullscreen ? 'Exit full screen' : 'Full screen'} title="Full screen (F)">
        <Icon name={p.fullscreen ? 'compress' : 'expand'} />
      </Btn>
      <Btn onClick={p.onSettings} label="Settings" pressed={p.settingsOpen}>
        <Icon name="gear" />
      </Btn>
    </div>
  );
}

/** Minimal controls shown in full screen: scroll mode, auto-scroll and a way out. */
export function ImmersiveControls(p: ControlsProps) {
  return (
    <div className="toolbar toolbar-immersive" role="toolbar" aria-label="Full-screen controls">
      <Btn
        onClick={() => p.onMode(p.settings.mode === 'paged' ? 'scroll' : 'paged')}
        label={p.settings.mode === 'paged' ? 'Switch to continuous scroll' : 'Switch to pages'}
        title={p.settings.mode === 'paged' ? 'Switch to continuous scroll' : 'Switch to pages'}
        className="tb-text"
      >
        {p.settings.mode === 'paged' ? 'Pages' : 'Scroll'}
      </Btn>
      <ScrollGroup {...p} />
      <Btn onClick={p.onFullscreen} label="Exit full screen" title="Exit full screen (F or Esc)">
        <Icon name="compress" />
      </Btn>
    </div>
  );
}

/** Everything in one panel: used on small screens and for capo/help on any screen. */
export function SettingsPanel(p: ControlsProps & { onHelp: () => void; onClose: () => void }) {
  return (
    <div className="settings-panel" role="dialog" aria-label="Settings">
      <div className="sp-row">
        <span className="sp-label">Chord key</span>
        <KeyGroup {...p} />
      </div>
      <div className="sp-row">
        <span className="sp-label">Capo</span>
        <CapoGroup {...p} />
      </div>
      <div className="sp-row">
        <span className="sp-label">Lyric size</span>
        <TextGroup {...p} />
      </div>
      <div className="sp-row">
        <span className="sp-label">Chords</span>
        <div className="tb-group seg" role="group" aria-label="Chords">
          <Btn onClick={() => !p.settings.showChords && p.onToggleChords()} label="Show chords" pressed={p.settings.showChords} className="tb-text">
            Show
          </Btn>
          <Btn onClick={() => p.settings.showChords && p.onToggleChords()} label="Lyrics only" pressed={!p.settings.showChords} className="tb-text">
            Lyrics only
          </Btn>
        </div>
      </div>
      <div className="sp-row">
        <span className="sp-label">View</span>
        <div className="tb-group seg" role="group" aria-label="View mode">
          <Btn onClick={() => p.onMode('paged')} label="Pages" pressed={p.settings.mode === 'paged'} className="tb-text">
            Pages
          </Btn>
          <Btn onClick={() => p.onMode('scroll')} label="Continuous scroll" pressed={p.settings.mode === 'scroll'} className="tb-text">
            Scroll
          </Btn>
        </div>
      </div>
      {p.settings.mode === 'scroll' && (
        <div className="sp-row">
          <span className="sp-label">Auto-scroll</span>
          <ScrollGroup {...p} />
        </div>
      )}
      <div className="sp-row sp-actions">
        <Btn onClick={p.onHelp} label="Keyboard shortcuts" className="tb-text">
          <Icon name="help" /> Shortcuts
        </Btn>
        <Btn onClick={p.onClose} label="Close settings" className="tb-text">
          Done
        </Btn>
      </div>
    </div>
  );
}
