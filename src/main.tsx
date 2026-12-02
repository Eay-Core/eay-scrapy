import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HashRouter } from 'react-router';
import { EngineProvider } from './hooks/engine/EngineContext';
import { PreferencesProvider } from './hooks/usePreferences';
import { ToastProvider } from './hooks/useToast';
import App from './App';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <HashRouter>
        <PreferencesProvider>
          <ToastProvider>
            <EngineProvider>
              <App />
            </EngineProvider>
          </ToastProvider>
        </PreferencesProvider>
      </HashRouter>
    </QueryClientProvider>
  </StrictMode>,
);
