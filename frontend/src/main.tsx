import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import ErrorBoundary from './components/ui/ErrorBoundary'

// Catch any unhandled runtime exceptions in browser console
window.addEventListener('error', (event) => {
  console.error('[Tapak Global Error]', event.error || event.message);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[Tapak Unhandled Rejection]', event.reason);
});

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
} else {
  console.error('[Tapak] Root element #root tidak ditemukan di DOM!');
}
