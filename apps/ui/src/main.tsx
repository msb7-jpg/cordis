import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './core/query/query-client';
import { wsStore } from './core/sync/ws-client';
import { installNativeContextMenuGuard } from './core/platform/native-context-menu';
import { installReloadGuard } from './core/platform/reload-guard';
import { confirmDialog } from './core/dialog/dialog-store';
import { AppErrorBoundary } from './core/errors/AppErrorBoundary';
import { installGlobalErrorHandlers } from './core/errors/global-error-handlers';
import { mediaPlaybackStore } from '@slices/media/ui/store/media-playback-store';
import { useSettingsSelect } from '@slices/navigation/ui/queries/settings-queries';
import { MotionProvider } from './components/ui/motion/MotionProvider';
import { App } from './App';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './index.css';

// Conecta o WebSocket no boot da aplicação
wsStore.connect();

// Suprime menu de contexto padrão do navegador/WebView fora de campos editáveis
installNativeContextMenuGuard();

// Captura falhas assíncronas e erros globais fora do ciclo de render do React
installGlobalErrorHandlers();

// Protege o operador contra recarregamento acidental durante áudio ou projeção ao vivo
installReloadGuard({
  isActive: () => mediaPlaybackStore.getSnapshot().isAudioPlaying || wsStore.getSnapshot().mode !== 'EMPTY',
  blockShortcuts: Boolean(import.meta.env.PROD),
  onReloadRequest: () => {
    const isAudioPlaying = mediaPlaybackStore.getSnapshot().isAudioPlaying;
    const description = isAudioPlaying
      ? 'O áudio de fundo em reprodução será interrompido imediatamente. A projeção no telão continua ativa até o console reconectar.'
      : 'A projeção no telão continua ativa, mas modais abertos e rascunhos da tela do operador serão reiniciados.';
    return confirmDialog({
      title: 'Recarregar console do operador?',
      description,
      icon: 'refresh',
      confirmLabel: 'Recarregar mesmo assim',
      cancelLabel: 'Continuar ao vivo',
      destructive: isAudioPlaying,
    });
  },
});

function RootMotionBoundary({ children }: { children: React.ReactNode }) {
  const reduceMotionUi = Boolean(useSettingsSelect(settings => settings.performance.reduceMotionUi).data);
  const disableProjectorTx = Boolean(
    useSettingsSelect(settings => settings.performance.disableProjectorTransitions).data,
  );
  if (typeof document !== 'undefined') {
    if (disableProjectorTx) document.documentElement.dataset.disableProjectorTransitions = 'true';
    else delete document.documentElement.dataset.disableProjectorTransitions;
  }
  return <MotionProvider reduceMotion={reduceMotionUi}>{children}</MotionProvider>;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppErrorBoundary scope="Aplicação">
      <QueryClientProvider client={queryClient}>
        <RootMotionBoundary>
          <App />
        </RootMotionBoundary>
      </QueryClientProvider>
    </AppErrorBoundary>
  </React.StrictMode>,
);
