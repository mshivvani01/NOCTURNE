import { useDialogFocus } from '../hooks/useDialogFocus';
import { useEffect, useState, useRef } from 'react';
import type { RemoteProviderStatus } from '../../electron/lyrics/lyricsProtocol';
import type { LyricsServices } from '../hooks/useMusicSession';
import { renderStats } from '../engine/frameMeter';
import { buildDiagnostics, reportToText } from '../services/diagnosticsReport';
import type { Val } from '../services/diagnosticsReport';
import type { MusicSession, MusicViewState } from '../services/musicSession';

interface Props {
  session: MusicSession;
  state: MusicViewState;
  services: LyricsServices;
  onClose: () => void;
}

const REFRESH_MS = 1000;

function Section({ title, data }: { title: string; data: Record<string, Val> }) {
  return (
    <>
      <h3 className="set-h">{title}</h3>
      <dl className="diag-list">
        {Object.entries(data).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{String(v)}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** Diagnostics (2.0.0): a read-only view of real state. Unmeasured values show as "unavailable"; nothing is invented. */
export function DiagnosticsPanel({ session, state, services, onClose }: Props) {
  const dialogRef = useRef<HTMLElement>(null);
  useDialogFocus(dialogRef);
  const [tick, setTick] = useState(0);
  const [providers, setProviders] = useState<RemoteProviderStatus[] | null>(null);
  const [copied, setCopied] = useState<'idle' | 'ok' | 'failed'>('idle');
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [appVersion, setAppVersion] = useState('unavailable');

  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), REFRESH_MS);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    let alive = true;
    const info = window.nocturne?.getAppInfo?.();
    if (info) {
      void info.then((i) => {
        if (alive && typeof i.version === 'string') setAppVersion(i.version);
      }).catch(() => undefined);
    }
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    let alive = true;
    void services.remote.refreshProviders().then((p) => {
      if (alive) setProviders(p);
    });
    return () => {
      alive = false;
    };
  }, [services.remote]);

  void tick; // re-render each second so ages and positions stay current
  const diag = session.getDiagnostics();
  const input = {
    state,
    clock: diag.clock,
    lastSmtcUpdateAt: diag.lastSmtcUpdateAt,
    now: performance.now(),
    providers: providers?.map((p) => ({ id: p.id, displayName: p.displayName, configured: p.configured, state: p.state, authorization: p.authorization })) ?? null,
    render: (() => {
      const m = renderStats.meter.snapshot(performance.now());
      return { running: renderStats.running, fps: m.fps, worstFrameMs: m.worstFrameMs, idle: renderStats.idle, visibleWords: renderStats.visibleWords, particles: renderStats.particles };
    })(),
    appVersion,
  };
  const screen = buildDiagnostics(input, { includeTrack: true });

  const copyRedacted = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(reportToText(buildDiagnostics(input, { includeTrack: false })));
      setCopied('ok');
    } catch {
      setCopied('failed');
    }
  };

  const exportReport = async (): Promise<void> => {
    if (!window.nocturne?.saveDiagnosticsReport) return setExportMsg('Saving a report is only available in the NOCTURNE desktop app.');
    const res = (await window.nocturne.saveDiagnosticsReport(reportToText(buildDiagnostics(input, { includeTrack: false })))) as { ok?: boolean; canceled?: boolean; error?: string };
    setExportMsg(res.canceled ? null : res.ok ? 'Redacted report saved.' : (res.error ?? 'The report could not be saved.'));
  };

  const clearDiagnostics = (): void => {
    renderStats.meter.reset(); // restarts the frame-rate measurement; media and clock state are live values, not history
    setCopied('idle');
    setExportMsg(null);
    setTick((n) => n + 1);
  };

  return (
    <div className="import-backdrop" role="presentation">
      <section className="import-panel lib-panel" role="dialog" aria-modal="true" aria-label="Diagnostics" ref={dialogRef} tabIndex={-1}>
        <h2>Diagnostics</h2>
        <p className="import-note">Live values from this session. “Clear” restarts the frame-rate measurement; it does not erase media or clock state. “unavailable” means a value is not measured or not exposed by the player.</p>
        <Section title="Media session" data={screen.media} />
        <Section title="Playback clock" data={screen.clock} />
        <Section title="Lyrics" data={screen.lyrics} />
        <Section title="Constellation" data={screen.constellation} />
        {screen.providers.length === 0 ? (
          <Section title="Providers" data={{ registered: providers === null ? 'checking…' : 'none in this build' }} />
        ) : (
          screen.providers.map((p, i) => <Section key={String(p.id)} title={`Provider ${i + 1}`} data={p} />)
        )}
        <div className="import-actions set-actions">
          <button type="button" className="import-btn is-quiet" onClick={() => setTick((n) => n + 1)}>
            Refresh
          </button>
          <button type="button" className="import-btn is-quiet" onClick={clearDiagnostics}>
            Clear
          </button>
          <button type="button" className="import-btn is-quiet" onClick={() => void copyRedacted()}>
            {copied === 'ok' ? 'Copied' : 'Copy summary'}
          </button>
          <button type="button" className="import-btn is-quiet" onClick={() => void exportReport()}>
            Export redacted report…
          </button>
        </div>
        {copied === 'failed' && <p className="import-note">The clipboard is not available here.</p>}
        {exportMsg && (
          <p className="import-note" role="status">
            {exportMsg}
          </p>
        )}
        <p className="import-note">The copied and exported report leaves out the song title, artist and album, lyrics text, file paths and any credentials.</p>
        <div className="import-actions">
          <button type="button" className="import-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </section>
    </div>
  );
}
