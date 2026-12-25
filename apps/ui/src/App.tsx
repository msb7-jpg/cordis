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
import { StageView } from '@slices/stage/ui/components/StageView';
import { PreacherRemoteView } from '@slices/remote/ui/components/PreacherRemoteView';
import { OperatorRemoteView } from '@slices/remote/ui/components/OperatorRemoteView';

const APP_ROUTE = {
  PROJECTOR: '/projector',
  STAGE: '/stage',
  REMOTE_PREACHER: '/remote/preacher',
  REMOTE_OPERATOR: '/remote/operator',
} as const;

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
  const isOperatorRoute =
    path !== APP_ROUTE.PROJECTOR &&
    path !== APP_ROUTE.STAGE &&
    path !== APP_ROUTE.REMOTE_PREACHER &&
    path !== APP_ROUTE.REMOTE_OPERATOR;
  useOperatorToastBridge(isOperatorRoute);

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
    </>
  );
}
