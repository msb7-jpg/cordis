/**
 * @module ui/App
 * @description Orquestrador de roteamento raiz da aplicação cliente React 19.
 */

import {
  useScreenState,
  useStageState,
  useProjectorConfig,
  useGlobalTheme,
  useWsConnected,
  useCommandDispatch,
} from './core/sync/ws-hooks';
import { OperatorView } from './operator/OperatorView';
import { ProjectorView } from './projector/ProjectorView';
import { RemoteTokenGate } from './remote/RemoteTokenGate';
import { DialogHost } from './core/dialog/DialogHost';
import { AppErrorBoundary } from './core/errors/AppErrorBoundary';
import { useOperatorToastBridge } from './core/hooks/useOperatorToastBridge';
import { Toaster } from './components/ui/sonner';
import { TooltipLayer } from './core/tooltip/TooltipLayer';
import { TourHost } from './core/tour/TourHost';
import { StageView } from '@slices/stage/ui/components/shell/StageView';
import { PreacherRemoteView } from '@slices/remote/ui/components/preacher/PreacherRemoteView';
import { OperatorRemoteView } from '@slices/remote/ui/components/operator/OperatorRemoteView';

const APP_ROUTE = {
  PROJECTOR: '/projector',
  STAGE: '/stage',
  BROADCAST: '/broadcast',
  REMOTE_PREACHER: '/remote/preacher',
  REMOTE_OPERATOR: '/remote/operator',
} as const;

const BROADCAST_PATHS: ReadonlySet<string> = new Set([APP_ROUTE.BROADCAST, `${APP_ROUTE.BROADCAST}/`]);
const SUB_APP_PATHS: ReadonlySet<string> = new Set([
  APP_ROUTE.PROJECTOR,
  APP_ROUTE.STAGE,
  APP_ROUTE.BROADCAST,
  `${APP_ROUTE.BROADCAST}/`,
  APP_ROUTE.REMOTE_PREACHER,
  APP_ROUTE.REMOTE_OPERATOR,
]);

/**
 * Componente raiz da aplicação cliente React 19.
 */
export function App() {
  const state = useScreenState();
  const stageState = useStageState();
  const projectorConfig = useProjectorConfig();
  const globalTheme = useGlobalTheme();
  const connected = useWsConnected();
  const dispatch = useCommandDispatch();
  const path = window.location.pathname;
  useOperatorToastBridge(!SUB_APP_PATHS.has(path));

  if (BROADCAST_PATHS.has(path)) {
    return (
      <main className="flex h-screen flex-col items-center justify-center gap-2 bg-canvas p-6 text-center text-foreground">
        <p className="text-sm font-semibold">Overlay de Transmissão (/broadcast)</p>
        <p className="max-w-md text-xs text-muted-foreground">
          Em desenvolvimento, abra o servidor do overlay em <span className="font-mono">http://localhost:5174</span>. No
          aplicativo empacotado, o daemon serve este endereço automaticamente.
        </p>
      </main>
    );
  }

  const viewProps = { state, stageState, projectorConfig, globalTheme };

  if (path === APP_ROUTE.PROJECTOR) {
    return (
      <AppErrorBoundary scope="Telão de Projeção">
        <ProjectorView {...viewProps} dispatch={dispatch} />
      </AppErrorBoundary>
    );
  }

  if (path === APP_ROUTE.STAGE) {
    return (
      <AppErrorBoundary scope="Retorno de Palco">
        <StageView state={state} stageState={stageState} />
      </AppErrorBoundary>
    );
  }

  if (path === APP_ROUTE.REMOTE_PREACHER) {
    return (
      <AppErrorBoundary scope="Controle Remoto">
        <RemoteTokenGate requiredRole="preacher">
          {remoteDispatch => <PreacherRemoteView {...viewProps} dispatch={remoteDispatch} />}
        </RemoteTokenGate>
      </AppErrorBoundary>
    );
  }

  if (path === APP_ROUTE.REMOTE_OPERATOR) {
    return (
      <AppErrorBoundary scope="Controle Remoto">
        <RemoteTokenGate requiredRole="operator">
          {remoteDispatch => <OperatorRemoteView {...viewProps} dispatch={remoteDispatch} />}
        </RemoteTokenGate>
      </AppErrorBoundary>
    );
  }

  return (
    <>
      <AppErrorBoundary scope="Console do Operador">
        <OperatorView {...viewProps} connected={connected} dispatch={dispatch} />
      </AppErrorBoundary>
      <DialogHost />
      <Toaster />
      <TooltipLayer />
      <TourHost />
    </>
  );
}
