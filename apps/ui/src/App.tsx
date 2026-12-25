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
import { useOperatorToastBridge } from './core/hooks/useOperatorToastBridge';
import { Toaster } from './components/ui/sonner';
import { TooltipLayer } from './core/tooltip/TooltipLayer';
import { StageView } from '@slices/stage/ui/components/StageView';
import { PreacherRemoteView } from '@slices/remote/ui/components/PreacherRemoteView';
import { OperatorRemoteView } from '@slices/remote/ui/components/OperatorRemoteView';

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

  if (path === APP_ROUTE.PROJECTOR) {
    return (
      <ProjectorView
        state={state}
        stageState={stageState}
        projectorConfig={projectorConfig}
        globalTheme={globalTheme}
        dispatch={dispatch}
      />
    );
  }

  if (path === APP_ROUTE.STAGE) {
    return <StageView state={state} stageState={stageState} />;
  }

  if (path === APP_ROUTE.REMOTE_PREACHER) {
    return (
      <RemoteTokenGate requiredRole="preacher">
        {remoteDispatch => (
          <PreacherRemoteView
            state={state}
            stageState={stageState}
            projectorConfig={projectorConfig}
            globalTheme={globalTheme}
            dispatch={remoteDispatch}
          />
        )}
      </RemoteTokenGate>
    );
  }

  if (path === APP_ROUTE.REMOTE_OPERATOR) {
    return (
      <RemoteTokenGate requiredRole="operator">
        {remoteDispatch => (
          <OperatorRemoteView
            state={state}
            stageState={stageState}
            projectorConfig={projectorConfig}
            globalTheme={globalTheme}
            dispatch={remoteDispatch}
          />
        )}
      </RemoteTokenGate>
    );
  }

  return (
    <>
      <OperatorView
        state={state}
        stageState={stageState}
        projectorConfig={projectorConfig}
        globalTheme={globalTheme}
        connected={connected}
        dispatch={dispatch}
      />
      <DialogHost />
      <Toaster />
      <TooltipLayer />
    </>
  );
}
