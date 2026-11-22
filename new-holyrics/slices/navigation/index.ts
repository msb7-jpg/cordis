/**
 * @module @slices/navigation
 * @description Fatia de Navegação, Controle de Telão HDMI, Transições, Calibração de Projetor e Tema Global.
 */

export const SLICE_NAME = 'navigation'

export type {
  AspectRatio,
  TextAlignment,
  ProjectorCalibration,
  ProjectorResolution,
  ProjectorDisplayConfig,
  ThemeBackgroundLayer,
  GlobalThemeConfig,
} from './contracts/projector-contracts'

export {
  AspectRatioSchema,
  TextAlignmentSchema,
  ProjectorCalibrationSchema,
  ProjectorResolutionSchema,
  ProjectorDisplayConfigSchema,
  ThemeBackgroundLayerSchema,
  GlobalThemeConfigSchema,
  DEFAULT_PROJECTOR_CONFIG,
  DEFAULT_GLOBAL_THEME,
  mergeProjectorWithTheme,
  resolveEffectiveProjectionBackground,
} from './contracts/projector-contracts'

export type {
  NavigationStatePayload,
  KeyAction,
} from './contracts/navigation-contracts'

export { sanitizeLine, sanitizeSlideLines } from './daemon/text-sanitizer'
export { useAutoFitText } from './ui/hooks/useAutoFitText'
export { useMultiMonitor } from './ui/hooks/useMultiMonitor'
export type { MonitorDeviceInfo } from './ui/hooks/useMultiMonitor'
export { displayService } from './ui/services/display-service'
export { BackgroundVideoLoop } from './ui/components/BackgroundVideoLoop'
export { ForegroundTextDisplay } from './ui/components/ForegroundTextDisplay'
export { ProjectorScreen } from './ui/components/ProjectorScreen'
export { OutputMonitorPanel } from './ui/components/OutputMonitorPanel'
export { MonitorConfigModal } from './ui/components/MonitorConfigModal'
export { ProjectionThemeModal } from './ui/components/ProjectionThemeModal'
export { OperatorTopBar } from './ui/components/OperatorTopBar'
export { OutputControlsToolbar } from './ui/components/OutputControlsToolbar'

// Broadcast, Stage & Remote
export type {
  StageMonitorState,
  PreacherRemoteState,
  BroadcastSettings,
} from './contracts/broadcast-contracts'

export {
  StageMonitorStateSchema,
  PreacherRemoteStateSchema,
  BroadcastSettingsSchema,
} from './contracts/broadcast-contracts'

export { DisplayRepository, DEFAULT_BROADCAST_SETTINGS } from './daemon/display-repository'
export type { DisplayConfigSnapshot, DisplayConfigListener } from './daemon/display-repository'
export { handleDisplayRoutes } from './daemon/routes/display-router'
