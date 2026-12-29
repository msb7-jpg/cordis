/**
 * @module slices/automation
 * @description Fatia de Automação Reativa Baseada em Grafo (DAG) do Cordis.
 */

export { ObsClient } from './daemon/obs-client';
export { LumikitClient } from './daemon/lumikit-client';
export { AutomationRepository } from './daemon/automation-repository';
export { DagRunner } from './daemon/dag-runner';
export { handleAutomationRoutes } from './daemon/routes/automation-router';
