import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { testConnection } from './lib/firebase.ts';
import './index.css';

// Google Maps Platform demo-key quota defense (dispatches global event before React mounts)
declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

const dispatchGmpQuotaExceeded = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const prevGmAuthFailure = window.gm_authFailure;
window.gm_authFailure = () => {
  dispatchGmpQuotaExceeded();
  if (typeof prevGmAuthFailure === 'function') {
    prevGmAuthFailure();
  }
};

const origConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  origConsoleError(...args);
  try {
    const text = args
      .map((item) => (item instanceof Error ? item.message : typeof item === 'string' ? item : ''))
      .join(' ');
    if (/OverQuotaMapError|QuotaExceededError|Google Maps.*quota/i.test(text)) {
      dispatchGmpQuotaExceeded();
    }
  } catch {
    // Ignore console parsing errors
  }
};

void testConnection();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
