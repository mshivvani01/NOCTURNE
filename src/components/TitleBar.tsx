interface Props {
  maximized: boolean;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  /** Slightly brighter while the pointer is moving / the demo is not playing. */
  emphasized: boolean;
}

const stroke = { stroke: 'currentColor', strokeWidth: 1, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;

/**
 * Custom title bar. Only the bar's empty strip is a drag region; every button is explicitly no-drag,
 * so clicks always reach the buttons and the rest of the window can never be dragged by accident.
 * (A double-click on the drag strip maximizes/restores, as Windows users expect.)
 */
export function TitleBar({ maximized, onMinimize, onToggleMaximize, onClose, emphasized }: Props) {
  const maxLabel = maximized ? 'Restore' : 'Maximize';
  return (
    <header className={`titlebar${emphasized ? ' is-active' : ''}`}>
      <div className="titlebar-drag" aria-hidden="true">
        <span className="titlebar-brand">NOCTURNE</span>
      </div>
      <div className="window-controls" role="group" aria-label="Window controls">
        <button type="button" className="wc-button" aria-label="Minimize" title="Minimize" onClick={onMinimize}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2 6h8" {...stroke} />
          </svg>
        </button>
        <button type="button" className="wc-button" aria-label={maxLabel} title={maxLabel} onClick={onToggleMaximize} data-state={maximized ? 'maximized' : 'normal'}>
          {maximized ? (
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M4 4V2.5h5.5V8H8" {...stroke} />
              <rect x="2.5" y="4" width="5.5" height="5.5" rx="0.5" {...stroke} />
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <rect x="2.5" y="2.5" width="7" height="7" rx="0.5" {...stroke} />
            </svg>
          )}
        </button>
        <button type="button" className="wc-button wc-close" aria-label="Close NOCTURNE" title="Close (Esc)" onClick={onClose}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" {...stroke} />
          </svg>
        </button>
      </div>
    </header>
  );
}
