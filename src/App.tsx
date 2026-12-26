import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ConstellationCanvas } from './components/ConstellationCanvas';
import { FlowingBorderLight } from './components/FlowingBorderLight';
import { DiagnosticsPanel } from './components/DiagnosticsPanel';
import { LibraryPanel } from './components/LibraryPanel';
import { LyricsImportPanel } from './components/LyricsImportPanel';
import { NowPlaying } from './components/NowPlaying';
import { PlaybackBar } from './components/PlaybackBar';
import { OnboardingModal } from './components/OnboardingModal';
import { SettingsPanel } from './components/SettingsPanel';
import { StarNode } from './components/StarNode';
import { TitleBar } from './components/TitleBar';
import { PlaybackController } from './engine/playbackController';
import { useConstellation } from './hooks/useConstellation';
import { useLyricsTimeline } from './hooks/useLyricsTimeline';
import { useMusicSession } from './hooks/useMusicSession';
import { useWindowMaximized } from './hooks/useWindowState';
import { DEMO_TRACK, demoLyricsProvider } from './providers/demo';
import { dispatchEscape } from './services/escapeLayers';

// Dev panel exists only in development; the branch (and its import) is removed from production builds.
const DevPanel = import.meta.env.DEV ? lazy(() => import('./components/DevPanel')) : null;

const CLOSE_FADE_MS = 700;
const CHROME_IDLE_MS = 2500;
type Phase = 'running' | 'closing' | 'closed';

export default function App() {
  const constellation = useConstellation();
  const { timeline, snapshot, revealed, controls } = useLyricsTimeline(constellation);
  const controller = useMemo(() => new PlaybackController(timeline), [timeline]);
  const maximized = useWindowMaximized();
  const { session, state: music, services } = useMusicSession(timeline, constellation, controls);
  const [importOpen, setImportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(() => !services.settings.get().onboardingCompleted);
  const [visualSettings, setVisualSettings] = useState(() => services.settings.get());

  const [phase, setPhase] = useState<Phase>('running');
  const [canvasError, setCanvasError] = useState<string | null>(null);
  const [pointerActive, setPointerActive] = useState(true);

  const phaseRef = useRef<Phase>('running');
  const importRef = useRef(false);
  importRef.current = importOpen;
  const settingsRef = useRef(false);
  settingsRef.current = settingsOpen;
  const libraryRef = useRef(false);
  libraryRef.current = libraryOpen;
  const diagnosticsRef = useRef(false);
  diagnosticsRef.current = diagnosticsOpen;
  const onboardingRef = useRef(false);
  onboardingRef.current = onboardingOpen;
  const musicRef = useRef(false);
  musicRef.current = music.source === 'music';
  const closeTimer = useRef<number>(0);

  const finishClose = useCallback(() => {
    if (phaseRef.current === 'closed') return;
    phaseRef.current = 'closed';
    setPhase('closed'); // stops the animation loop
    if (window.nocturne) window.nocturne.requestClose();
    else window.close();
  }, []);

  const requestClose = useCallback(() => {
    if (phaseRef.current !== 'running') return;
    phaseRef.current = 'closing';
    setPhase('closing');
    timeline.pause(); // pauses only NOCTURNE's own demo clock; nothing else is touched
    // Safety net in case the fade-out callback never fires (e.g. window hidden).
    closeTimer.current = window.setTimeout(finishClose, CLOSE_FADE_MS + 500);
  }, [finishClose, timeline]);

  // Keyboard: Esc closes (existing behaviour). Space toggles play/pause unless a control has focus
  // (a focused button handles Space itself, so it is never triggered twice).
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        // A nested step inside a panel (delete confirmation, edit form, duplicate view) is dismissed first.
        if (dispatchEscape()) {
          window.nocturne?.notifyEscapeHandled(); // cancels the main-process watchdog: nothing may quit after this
          return;
        }
        if (importRef.current) {
          window.nocturne?.notifyEscapeHandled();
          setImportOpen(false);
          return;
        }
        if (diagnosticsRef.current) {
          window.nocturne?.notifyEscapeHandled();
          setDiagnosticsOpen(false);
          return;
        }
        if (libraryRef.current) {
          window.nocturne?.notifyEscapeHandled();
          setLibraryOpen(false);
          return;
        }
        if (settingsRef.current) {
          window.nocturne?.notifyEscapeHandled();
          setSettingsOpen(false);
          return;
        }
        if (onboardingRef.current) {
          window.nocturne?.notifyEscapeHandled();
          setOnboardingOpen(false);
          return;
        }
        requestClose();
      } else if (e.key === 'F11') {
        e.preventDefault();
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => undefined);
        } else {
          void document.documentElement.requestFullscreen?.().catch(() => undefined);
        }
      } else if ((e.key === ' ' || e.code === 'Space') && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) {
        const t = e.target as HTMLElement | null;
        if (t && (t.tagName === 'BUTTON' || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
        if (phaseRef.current !== 'running' || musicRef.current || importRef.current || settingsRef.current || libraryRef.current || diagnosticsRef.current || onboardingRef.current) return; // the player, not NOCTURNE, owns play/pause in music mode
        e.preventDefault();
        controller.toggle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestClose, controller]);

  useEffect(() => services.settings.subscribe((next) => setVisualSettings(next)), [services.settings]);

  // Pointer activity brightens the window chrome and shows the cursor; both relax after a few idle seconds.
  useEffect(() => {
    let timer = 0;
    const onMove = (): void => {
      setPointerActive(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setPointerActive(false), CHROME_IDLE_MS);
    };
    timer = window.setTimeout(() => setPointerActive(false), CHROME_IDLE_MS);
    window.addEventListener('mousemove', onMove);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('mousemove', onMove);
    };
  }, []);

  // Load the demo sequence (no auto-start: the user presses Play). Source = built-in demo provider, never music.
  useEffect(() => {
    let alive = true;
    void demoLyricsProvider.getSequence(DEMO_TRACK).then((seq) => {
      const st = session.getState();
      if (alive && seq && st.source === 'demo' && st.media.presence !== 'active') controls.load(seq);
    });
    return () => {
      alive = false;
    };
  }, [controls, session]);

  // Final cleanup on unmount / window teardown.
  useEffect(
    () => () => {
      window.clearTimeout(closeTimer.current);
      timeline.dispose();
    },
    [timeline],
  );

  const handleInitError = useCallback((message: string) => setCanvasError(message), []);

  const playing = snapshot.state === 'playing';
  const chromeActive = pointerActive || !playing;
  const cinematicIdle = visualSettings.cinematicMode && playing && !pointerActive;
  const musicMode = music.source === 'music';
  // 3.2.0: while Spotify (or any SMTC player) has a track, the built-in demo is never offered as if it were that song's lyrics.
  const trackActive = music.media.presence === 'active' && Boolean(music.media.info?.title);
  const showPrompt = !musicMode && !trackActive && snapshot.state === 'idle' && revealed.length === 0;

  return (
    <motion.main
      className={`stage${playing && !pointerActive ? ' cursor-hidden' : ''}${cinematicIdle ? ' cinematic-idle' : ''}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: phase === 'running' ? 1 : 0 }}
      transition={{ duration: phase === 'running' ? 1.6 : CLOSE_FADE_MS / 1000, ease: 'easeInOut' }}
      onAnimationComplete={() => {
        if (phaseRef.current === 'closing') finishClose();
      }}
    >
      <ConstellationCanvas engine={constellation} timeline={timeline} running={phase !== 'closed'} onInitError={handleInitError} />
      <FlowingBorderLight
        enabled={phase !== 'closed' && visualSettings.borderGlowEnabled}
        intensity={visualSettings.borderIntensity}
        speed={visualSettings.borderSpeed}
        cornerEmphasis={visualSettings.cornerEmphasis}
        playing={playing}
      />
      {canvasError && (
        <p className="canvas-error" role="alert">
          {canvasError}
        </p>
      )}
      {showPrompt && !canvasError && <p className="stage-prompt">Press play to begin the demo</p>}
      <ul className="sr-only" aria-live="polite" aria-label="Constellation words">
        {revealed.map((text, i) => (
          <StarNode key={`${i}-${text}`} text={text} />
        ))}
      </ul>
      <TitleBar
        maximized={maximized}
        emphasized={chromeActive}
        onMinimize={() => window.nocturne?.minimizeWindow()}
        onToggleMaximize={() => window.nocturne?.toggleMaximizeWindow()}
        onClose={requestClose}
      />
      <NowPlaying
        state={music}
        emphasized={chromeActive}
        onChoose={(c) => void session.chooseCandidate(c)}
        onImport={() => setImportOpen(true)}
        onSettings={() => setSettingsOpen(true)}
        onReturnToDemo={() => session.returnToDemo()}
      />
      {!musicMode && !trackActive && <PlaybackBar controller={controller} snapshot={snapshot} emphasized={chromeActive} />}
      {settingsOpen && !importOpen && !libraryOpen && !diagnosticsOpen && (
        <SettingsPanel
          services={services}
          onImport={() => setImportOpen(true)}
          onLibrary={() => setLibraryOpen(true)}
          onDiagnostics={() => setDiagnosticsOpen(true)}
          onClose={() => setSettingsOpen(false)}
        />
      )}
      {libraryOpen && !importOpen && <LibraryPanel services={services} onImport={() => setImportOpen(true)} onClose={() => setLibraryOpen(false)} />}
      {diagnosticsOpen && <DiagnosticsPanel session={session} state={music} services={services} onClose={() => setDiagnosticsOpen(false)} />}
      {importOpen && <LyricsImportPanel current={music.media.info} onSave={(req) => session.importLyrics(req)} onClose={() => setImportOpen(false)} />}
      {onboardingOpen && !settingsOpen && !importOpen && !libraryOpen && !diagnosticsOpen && (
        <OnboardingModal settings={services.settings} onComplete={() => setOnboardingOpen(false)} />
      )}
      {DevPanel && (
        <Suspense fallback={null}>
          <DevPanel snapshot={snapshot} controls={controls} />
        </Suspense>
      )}
    </motion.main>
  );
}
