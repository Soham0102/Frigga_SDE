import '@fontsource-variable/inter';
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App.jsx';
import { SESSION_KEY } from './api/hooks.js';
import { ToastProvider } from './context/ToastContext.jsx';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/pages.css';

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // An expired session on any request sends the user back to the sign-in page.
    onError: (error) => {
      if (error.status === 401) queryClient.setQueryData(SESSION_KEY, null);
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Retrying only helps when the server had a problem, not when the request was wrong.
      retry: (failures, error) => failures < 2 && (!error.status || error.status >= 500),
    },
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  </StrictMode>,
);
