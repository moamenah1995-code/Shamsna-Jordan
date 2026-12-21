import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import './index.css';

// Tier 1 Google Maps Quota & Auth Failure Listener
(window as unknown as Record<string, unknown>).__gmpAuthFailed = false;
(window as unknown as Record<string, unknown>).gm_authFailure = () => {
  (window as unknown as Record<string, unknown>).__gmpAuthFailed = true;
  window.dispatchEvent(new CustomEvent('gmp-auth-failure'));
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const origError = console.error;
console.error = (...args: unknown[]) => {
  origError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
  if (
    msg.includes('InvalidKeyMapError') ||
    msg.includes('RefererNotAllowedMapError') ||
    msg.includes('ApiNotActivatedMapError')
  ) {
    (window as unknown as Record<string, unknown>).__gmpAuthFailed = true;
    window.dispatchEvent(new CustomEvent('gmp-auth-failure'));
  }
};

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Non-critical offline/cache enhancement
    });
  });
}
