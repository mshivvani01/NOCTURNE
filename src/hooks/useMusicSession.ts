import { useEffect, useMemo, useState } from 'react';
import type { ConstellationEngine } from '../engine/constellationEngine';
import type { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import { createIpcMediaProvider } from '../providers/media/ipcMediaProvider';
import { IpcRemoteProvider } from '../providers/lyrics/ipcRemoteProvider';
import { LocalLibraryProvider } from '../providers/lyrics/localLibraryProvider';
import { LyricsCache } from '../services/lyrics/lyricsCache';
import { LyricsLibrary } from '../services/lyrics/lyricsLibrary';
import type { KeyValueStorage } from '../services/lyrics/lyricsLibrary';
import { LyricsResolver } from '../services/lyrics/lyricsResolver';
import { MusicSession } from '../services/musicSession';
import type { MusicViewState } from '../services/musicSession';
import { SettingsStore } from '../services/settings';
import { DEFAULT_SEQUENCE } from '../data/demoLyrics';
import type { TimelineControls } from './useLyricsTimeline';

function safeStorage(): KeyValueStorage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export interface LyricsServices {
  library: LyricsLibrary;
  cache: LyricsCache;
  settings: SettingsStore;
  remote: IpcRemoteProvider;
}

/** Wires the music session to the timeline and keeps React state in sync (discrete events only, never per frame). */
export function useMusicSession(timeline: LyricsTimelineEngine, constellation: ConstellationEngine, controls: TimelineControls) {
  const { session, services } = useMemo(() => {
    const storage = safeStorage();
    const library = new LyricsLibrary(storage);
    const settings = new SettingsStore(storage);
    const cache = new LyricsCache(storage);
    const remote = new IpcRemoteProvider(undefined, () => settings.get().disabledProviders, () => ({ autoAcceptScore: settings.get().autoAcceptThreshold }));
    // Public beta: local lyrics only, regardless of old preferences or cached remote results.
    if (settings.get().autoDiscovery) settings.update({ autoDiscovery: false });
    const resolver = new LyricsResolver([new LocalLibraryProvider(library)], {
      englishOnly: () => settings.get().englishOnly,
    });
    const s = new MusicSession({
      timeline,
      provider: createIpcMediaProvider(),
      resolver,
      library,
      settings,
      loadDemo: () => {
        controls.load(DEFAULT_SEQUENCE);
      },
    });
    return { session: s, services: { library, cache, settings, remote } satisfies LyricsServices };
  }, [timeline, controls]);

  const [state, setState] = useState<MusicViewState>(() => session.getState());

  useEffect(() => {
    const off = session.subscribe(setState);
    session.start();
    const onOnline = (): void => session.retryIfUnavailable(); // recover automatically when connectivity returns
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('online', onOnline);
      off();
      session.dispose();
    };
  }, [session]);

  // Emphasis (current word / fading trail / upcoming hints) is for music only; the demo keeps its original look.
  useEffect(() => {
    constellation.setEmphasis(state.source === 'music');
    constellation.setStableLayout(state.source === 'music');
  }, [constellation, state.source]);

  return { session, state, services };
}
