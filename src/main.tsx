import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/global.css';
import './styles/constellation.css';
import './styles/animations.css';

window.addEventListener('error', (e) => console.error('[NOCTURNE] uncaught error', e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => console.error('[NOCTURNE] unhandled rejection', e.reason));

const container = document.getElementById('root');
if (!container) throw new Error('NOCTURNE: #root element not found');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
