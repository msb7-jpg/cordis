/**
 * @module slices/remote/ui/components/RemotePairingModal
 * @description Modal de Controle Remoto Mobile com QR Code real (ISO/IEC 18004), seleção de IP/interface,
 * controle de ligar/desligar servidor e inicialização automática.
 */

import { useSignal } from '@preact/signals-react';
import { QrCode, Smartphone, ExternalLink, Tv } from '@ui/components/ui/icons';
import { BroadcastStyleModal } from '@slices/navigation/ui/components/BroadcastStyleModal';
import { CopyButton } from '@ui/components/ui/copy-button';
import { confirmDialog } from '@ui/core/dialog/dialog-store';
import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { AnimatedHeight } from '@ui/components/ui/motion/animated-height';
import { BlurReveal, PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { RefreshButton } from '@ui/components/ui/refresh-button';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import type { RemoteServerConfig } from '../../contracts/remote-contracts';
import { useRemotePairing } from '../hooks/useRemotePairing';
import { RemoteScreensPanel } from './RemoteScreensPanel';
import { RemoteServerControls } from './RemoteServerControls';

interface RemotePairingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEFAULT_SERVER_CONFIG: RemoteServerConfig = {
  enabled: true,
  autoStart: true,
  selectedHost: 'auto',
};

const DEFAULT_HOSTS = [{ label: 'Automático (LAN)', address: 'auto' }];

function RemoteQrCodeBox({ qrMatrix, qrKey, enabled }: { qrMatrix: boolean[][]; qrKey: string; enabled: boolean }) {
  const qrSize = qrMatrix.length || 21;
  return (
    <Surface tone="contrast" border="subtle" radius="2xl" padding="sm" shadow="lg" dimmed={!enabled}>
      <BlurReveal contentKey={qrKey}>
        <svg width="160" height="160" viewBox={`0 0 ${qrSize} ${qrSize}`} shapeRendering="crispEdges">
          {qrMatrix.map((row: boolean[], rowIdx: number) =>
            row.map((cell: boolean, colIdx: number) =>
              cell ? (
                <rect
                  key={`${rowIdx}-${colIdx}`}
                  x={colIdx}
                  y={rowIdx}
                  width={1}
                  height={1}
                  fill="var(--color-canvas)"
                />
              ) : null,
            ),
          )}
        </svg>
      </BlurReveal>
    </Surface>
  );
}

/**
 * Modal de pareamento e configuração do Controle Remoto Mobile.
 */
export function RemotePairingModal({ isOpen, onClose }: RemotePairingModalProps) {
  const {
    pairingInfo,
    selectedRole,
    setSelectedRole,
    isUpdatingConfig,
    isRotatingTokens,
    activeUrl,
    qrMatrix,
    handleRotateTokens,
    handleUpdateConfig,
  } = useRemotePairing(isOpen);

  const serverConfig = pairingInfo?.config ?? DEFAULT_SERVER_CONFIG;
  const availableHosts = pairingInfo?.availableHosts ?? DEFAULT_HOSTS;
  const isScreensTab = selectedRole === 'screens';
  const editingCaptionStyle = useSignal(false);

  if (editingCaptionStyle.value) {
    return (
      <BroadcastStyleModal
        isOpen={isOpen}
        onClose={() => {
          editingCaptionStyle.value = false;
        }}
      />
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md" height="content" align="top" testId="remote-pairing-modal">
      <ModalHeader
        icon={<QrCode className="h-4 w-4" strokeWidth={1.75} />}
        title="Controle Remoto Mobile"
        onClose={onClose}
      />

      <ModalBody padding="md">
        <AnimatedHeight>
          {!pairingInfo ? (
            <div className="flex flex-col items-center justify-center gap-3 py-6">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-40 w-40" />
              <Skeleton className="h-4 w-64" />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <RemoteServerControls
                serverConfig={serverConfig}
                availableHosts={availableHosts}
                isUpdatingConfig={isUpdatingConfig}
                onUpdateConfig={handleUpdateConfig}
              />

              <SegmentedControl layout="grid" columns={3} tone="recessed">
                <SegmentedControlItem active={selectedRole === 'preacher'} onClick={() => setSelectedRole('preacher')}>
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Púlpito</span>
                </SegmentedControlItem>
                <SegmentedControlItem active={selectedRole === 'operator'} onClick={() => setSelectedRole('operator')}>
                  <QrCode className="h-3.5 w-3.5" />
                  <span>Operador</span>
                </SegmentedControlItem>
                <SegmentedControlItem active={selectedRole === 'screens'} onClick={() => setSelectedRole('screens')}>
                  <Tv className="h-3.5 w-3.5" />
                  <span>Telas</span>
                </SegmentedControlItem>
              </SegmentedControl>

              <PresencePanel
                contentKey={isScreensTab ? 'screens' : 'qr'}
                direction="up"
                speed="micro"
                mode="enter-only"
                className="w-full"
              >
                {isScreensTab ? (
                  <RemoteScreensPanel
                    pairingInfo={pairingInfo}
                    serverEnabled={serverConfig.enabled}
                    onEditCaptionStyle={() => {
                      editingCaptionStyle.value = true;
                    }}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2.5">
                    <RemoteQrCodeBox qrMatrix={qrMatrix} qrKey={activeUrl} enabled={serverConfig.enabled} />
                    <p className="break-all text-center font-mono text-xs text-foreground-soft">{activeUrl}</p>
                  </div>
                )}
              </PresencePanel>

              {!isScreensTab && (
                <div className="flex w-full flex-wrap items-center justify-center gap-2 pt-1">
                  <CopyButton value={activeUrl} label="Copiar URL" copiedLabel="Copiado" size="default" />

                  <Button
                    variant="outline"
                    disabled={!serverConfig.enabled}
                    onClick={() => window.open(activeUrl, '_blank', 'noopener,noreferrer')}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Abrir em Nova Aba</span>
                  </Button>

                  <RefreshButton
                    variant="ghost"
                    spinOnClick={false}
                    isLoading={isRotatingTokens}
                    disabled={isRotatingTokens}
                    onClick={() => {
                      void confirmDialog({
                        title: 'Renovar Token de Acesso',
                        description:
                          'Gerar um novo token desconectará imediatamente todos os celulares e tablets pareados. Deseja continuar?',
                        confirmLabel: 'Renovar Token',
                        destructive: true,
                      }).then(confirmed => {
                        if (confirmed) void handleRotateTokens();
                      });
                    }}
                    title="Gerar novo token de segurança (desconecta dispositivos atuais)"
                  >
                    <span>Renovar Token</span>
                  </RefreshButton>
                </div>
              )}
            </div>
          )}
        </AnimatedHeight>
      </ModalBody>
    </Modal>
  );
}
