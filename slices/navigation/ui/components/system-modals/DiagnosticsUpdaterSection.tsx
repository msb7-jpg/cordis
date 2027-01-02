/**
 * @module slices/navigation/ui/components/DiagnosticsUpdaterSection
 * @description Seção de verificação e instalação de atualizações desktop no modal de diagnóstico.
 */

import { Download } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { RefreshButton } from '@ui/components/ui/refresh-button';
import { Surface } from '@ui/components/ui/surface';
import type { AppUpdaterStatus } from '../../hooks/useAppUpdater';

/** Controles de atualização desktop repassados ao modal de diagnóstico. */
interface DiagnosticsUpdaterControls {
  isDesktopApp: boolean;
  status: AppUpdaterStatus;
  availableVersion: string | null;
  progressPercent: number | null;
  errorMessage: string | null;
  checkForUpdates: () => Promise<void>;
  installUpdate: () => Promise<void>;
}

const UPDATER_STATUS = {
  CHECKING: 'checking',
  AVAILABLE: 'available',
  UP_TO_DATE: 'up-to-date',
  DOWNLOADING: 'downloading',
  ERROR: 'error',
} as const;

/** Propriedades da seção de atualizações do modal de diagnóstico. */
export interface DiagnosticsUpdaterSectionProps {
  updater?: DiagnosticsUpdaterControls;
}

/**
 * Renderiza o bloco de status e ações de atualização do aplicativo desktop (Tauri Updater).
 */
export function DiagnosticsUpdaterSection({ updater }: DiagnosticsUpdaterSectionProps) {
  if (!updater || !updater.isDesktopApp) return null;
  const isBusy = updater.status === UPDATER_STATUS.CHECKING || updater.status === UPDATER_STATUS.DOWNLOADING;

  return (
    <Surface border="top" padding="t-md" gap="xs" className="flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
          <Download className="h-3.5 w-3.5" />
          Atualizações (GitHub Releases)
        </span>
        {updater.status === UPDATER_STATUS.UP_TO_DATE && (
          <Badge variant="positive" size="xs">
            Atualizado
          </Badge>
        )}
        {updater.status === UPDATER_STATUS.AVAILABLE && (
          <span className="text-caption font-medium text-live-foreground">
            {updater.availableVersion
              ? `Atualização disponível (v${updater.availableVersion})`
              : 'Atualização disponível'}
          </span>
        )}
      </div>

      {updater.status === UPDATER_STATUS.ERROR && updater.errorMessage && (
        <span className="text-caption break-words text-destructive-foreground">{updater.errorMessage}</span>
      )}

      <div className="flex items-center gap-2 pt-1">
        <RefreshButton
          size="xs"
          variant="secondary"
          disabled={isBusy}
          isLoading={updater.status === UPDATER_STATUS.CHECKING}
          iconClassName="h-3 w-3"
          onClick={() => void updater.checkForUpdates()}
        >
          <span>{updater.status === UPDATER_STATUS.CHECKING ? 'Verificando...' : 'Verificar Atualizações'}</span>
        </RefreshButton>

        {(updater.status === UPDATER_STATUS.AVAILABLE || updater.status === UPDATER_STATUS.DOWNLOADING) && (
          <Button size="xs" variant="default" disabled={isBusy} onClick={() => void updater.installUpdate()}>
            <Download className="h-3 w-3" />
            <span>
              {updater.status === UPDATER_STATUS.DOWNLOADING
                ? `Baixando ${updater.progressPercent ?? 0}%`
                : 'Atualizar agora'}
            </span>
          </Button>
        )}
      </div>
    </Surface>
  );
}
