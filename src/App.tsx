import { useCallback, useEffect, useMemo, useState } from 'react';
import { PerformanceView } from './components/PerformanceView';
import { SongSelect } from './components/SongSelect';
import { DEFAULT_SETLIST, LIBRARY, SONGS_BY_SLUG } from './lib/catalog';
import { isStringArray, useDisplaySettings, usePersistentState, useSongPrefs, type SongPref } from './lib/settings';
import type { Song } from './lib/types';

type ListName = 'setlist' | 'library';
type Route = { screen: 'select' } | { screen: 'sing'; slug: string; list: ListName };

function parseHash(): Route {
  const m = /^#\/sing\/([a-z0-9-]+)(?:\?from=(setlist|library))?$/.exec(window.location.hash);
  if (m && SONGS_BY_SLUG[m[1]]) return { screen: 'sing', slug: m[1], list: (m[2] as ListName) ?? 'setlist' };
  return { screen: 'select' };
}

function routeToHash(r: Route): string {
  return r.screen === 'select' ? '#/' : `#/sing/${r.slug}?from=${r.list}`;
}

const DEFAULT_PREF: SongPref = { transpose: 0, capo: 0 };

export function App() {
  const [route, setRouteState] = useState<Route>(parseHash);
  const [storedSetlist, setSetlist] = usePersistentState<string[]>('setlist', () => DEFAULT_SETLIST, isStringArray);
  const setlist = useMemo(() => storedSetlist.filter((s) => s in SONGS_BY_SLUG), [storedSetlist]);
  const [settings, updateSettings] = useDisplaySettings();
  const [prefs, setPrefs] = useSongPrefs();

  const navigate = useCallback((r: Route) => {
    setRouteState(r);
    const hash = routeToHash(r);
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
  }, []);

  useEffect(() => {
    const on = () => setRouteState(parseHash());
    window.addEventListener('popstate', on);
    window.addEventListener('hashchange', on);
    return () => {
      window.removeEventListener('popstate', on);
      window.removeEventListener('hashchange', on);
    };
  }, []);

  useEffect(() => {
    document.title = route.screen === 'sing' ? `${SONGS_BY_SLUG[route.slug].title} · Christmas by the Fire` : 'Christmas by the Fire';
  }, [route]);

  const isDefaultSetlist = setlist.length === DEFAULT_SETLIST.length && setlist.every((s, i) => s === DEFAULT_SETLIST[i]);

  if (route.screen === 'sing') {
    const song = SONGS_BY_SLUG[route.slug];
    // Play through the setlist when the song is in it; otherwise through the alphabetical library.
    const inSetlist = route.list === 'setlist' && setlist.includes(song.slug);
    const list: Song[] = inSetlist ? setlist.map((s) => SONGS_BY_SLUG[s]) : LIBRARY;
    const index = Math.max(0, list.findIndex((s) => s.slug === song.slug));
    const listName: ListName = inSetlist ? 'setlist' : 'library';
    const prevSong = list[index - 1];
    const nextSong = list[index + 1];
    const defaultPref: SongPref = { ...DEFAULT_PREF, capo: song.capo ?? 0 };
    return (
      <PerformanceView
        song={song}
        index={index}
        total={list.length}
        listLabel={inSetlist ? 'Song' : 'Library song'}
        prevSong={prevSong}
        nextSong={nextSong}
        onPrevSong={() => prevSong && navigate({ screen: 'sing', slug: prevSong.slug, list: listName })}
        onNextSong={() => nextSong && navigate({ screen: 'sing', slug: nextSong.slug, list: listName })}
        onExit={() => navigate({ screen: 'select' })}
        settings={settings}
        updateSettings={updateSettings}
        pref={prefs[song.slug] ?? defaultPref}
        setPref={(p) => setPrefs((all) => ({ ...all, [song.slug]: p }))}
      />
    );
  }

  return (
    <SongSelect
      setlist={setlist}
      setSetlist={setSetlist}
      isDefaultSetlist={isDefaultSetlist}
      onRestoreDefault={() => setSetlist(DEFAULT_SETLIST)}
      onStart={() => setlist[0] && navigate({ screen: 'sing', slug: setlist[0], list: 'setlist' })}
      onOpenSetlistSong={(i) => navigate({ screen: 'sing', slug: setlist[i], list: 'setlist' })}
      onOpenLibrarySong={(slug) =>
        navigate({ screen: 'sing', slug, list: setlist.includes(slug) ? 'setlist' : 'library' })
      }
    />
  );
}
