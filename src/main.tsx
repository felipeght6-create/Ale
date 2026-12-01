import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

try {
  registerSW({
    immediate: true,
    onRegisterError() {
      // Ignore registration error in restricted preview iframes
    },
  });
} catch {
  // Safe fallback if service worker registration is blocked
}

createRoot(document.getElementById('root')!).render(<App />);
