/**
 * @module slices/navigation
 * @description Fatia de Navegação, Controle de Telão HDMI, Transições, Calibração de Projetor e Tema Global.
 */

export { CliConfigRepository } from './daemon/cli-config-repository';
export { DisplayRepository } from './daemon/display-repository';
export { SettingsRepository } from './daemon/settings-repository';
export { handleDisplayRoutes } from './daemon/routes/display-router';
export { handleSettingsRoutes } from './daemon/routes/settings-router';
