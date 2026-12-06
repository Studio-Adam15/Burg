import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Tier 1 global Google Maps quota / auth error listeners for Demo Key handling
declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

window.gm_authFailure = () => {
  window.dispatchEvent(new Event('gmp-quota-exceeded'));
};

const origConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  if (
    args.some(
      (a) =>
        typeof a === 'string' &&
        /OverQuotaMapError|QuotaExceededError/.test(a)
    )
  ) {
    window.dispatchEvent(new Event('gmp-quota-exceeded'));
  }
  origConsoleError(...args);
};

createRoot(document.getElementById('root')!).render(<App />);
