import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './core/query/query-client';
import { wsStore } from './core/sync/ws-client';
import { installNativeContextMenuGuard } from './core/platform/native-context-menu';
import { MotionProvider } from './components/ui/motion/MotionProvider';
import { App } from './App';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './index.css';

// Conecta o WebSocket no boot da aplicação
wsStore.connect();

// Suprime menu de contexto padrão do navegador/WebView fora de campos editáveis
installNativeContextMenuGuard();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MotionProvider>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </MotionProvider>
  </React.StrictMode>,
);
