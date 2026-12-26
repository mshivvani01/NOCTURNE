import { useRef } from 'react';
import { useDialogFocus } from '../hooks/useDialogFocus';
import type { SettingsStore } from '../services/settings';

interface Props {
  settings: SettingsStore;
  onComplete: () => void;
}

/** First-launch graphical onboarding for the local-only public beta. */
export function OnboardingModal({ settings, onComplete }: Props) {
  const dialogRef = useRef<HTMLElement>(null);
  useDialogFocus(dialogRef);

  const useOffline = (): void => {
    settings.update({ autoDiscovery: false, englishOnly: true, onboardingCompleted: true });
    onComplete();
  };

  return (
    <div className="import-backdrop" role="presentation">
      <section className="import-panel" role="dialog" aria-modal="true" aria-label="Welcome to NOCTURNE" ref={dialogRef} tabIndex={-1}>
        <h2>Welcome to NOCTURNE 6.1.1 Public Beta</h2>
        <p className="import-note">
          NOCTURNE turns imported English lyrics into a live starfield constellation. Open Spotify Desktop, play a song and import its authorized lyrics; NOCTURNE follows playback.
        </p>
        <ul className="import-note">
          <li>NOCTURNE reads playback information through Windows media controls (SMTC).</li>
          <li>Online lookup is disabled in this public beta while provider permissions are reviewed. No playback metadata is sent to lyrics services.</li>
          <li>No Spotify password, API key, or account credentials are required.</li>
          <li>English-only filtering is performed locally on your device.</li>
          <li>Import a timed .lrc file from Settings.</li>
        </ul>
        <div className="import-actions">
          <button type="button" className="import-btn is-quiet" onClick={useOffline}>
            Use Offline Mode Only
          </button>
        </div>
      </section>
    </div>
  );
}
