import { createRoot } from 'react-dom/client';
import { ToastProvider } from '@channel-lift/ui';
import { App } from './App';
import { StoreProvider } from './store';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StoreProvider>
    <ToastProvider>
      <App />
    </ToastProvider>
  </StoreProvider>,
);
