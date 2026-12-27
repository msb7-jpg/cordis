/**
 * @module slices/remote/ui/hooks/useRemotePairing
 * @description Headless controller para o modal de pareamento e configuração do Controle Remoto Mobile.
 */

import { useEffect } from 'react';
import { useComputed, useSignal } from '@preact/signals-react';
import { encode } from 'uqr';
import type { RemotePairingInfo, RemoteRole, RemoteServerConfig } from '../../contracts/remote-contracts';
import { remoteService } from '../services/remote-service';

function buildFallbackPairingInfo(): RemotePairingInfo {
  return {
    lanIp: window.location.hostname || 'localhost',
    port: 4040,
    preacherToken: 'prc_local',
    operatorToken: 'opr_local',
    preacherUrl: `${window.location.origin}/remote/preacher?token=prc_local`,
    operatorUrl: `${window.location.origin}/remote/operator?token=opr_local`,
    stageUrl: `${window.location.origin}/stage`,
    broadcastUrl: 'http://localhost:3002',
    availableHosts: [
      { label: 'Automático (LAN)', address: 'auto' },
      { label: 'Todas as Interfaces (0.0.0.0)', address: '0.0.0.0' },
    ],
    config: { enabled: true, autoStart: true, selectedHost: 'auto' },
  };
}

/** Aba selecionável no modal de Controle Remoto (inclui Telão Remoto para OBS). */
export type RemotePairingTab = RemoteRole | 'projector';

function resolveProjectorRemoteUrl(info: RemotePairingInfo): string {
  try {
    return `${new URL(info.operatorUrl).origin}/projector`;
  } catch {
    return `${window.location.origin}/projector`;
  }
}

/**
 * Gerencia carregamento de pareamento, geração da matriz QR e mutações de configuração do servidor remoto.
 *
 * @param isOpen - Indica se o modal de pareamento está visível.
 * @returns Estado reativo e manipuladores para o modal de pareamento.
 */
export function useRemotePairing(isOpen: boolean) {
  const pairingInfo = useSignal<RemotePairingInfo | null>(null);
  const selectedRole = useSignal<RemotePairingTab>('preacher');
  const isUpdatingConfig = useSignal(false);

  useEffect(() => {
    if (!isOpen) return;
    remoteService
      .getPairingInfo()
      .then(info => {
        pairingInfo.value = info;
      })
      .catch(() => {
        pairingInfo.value = buildFallbackPairingInfo();
      });
  }, [isOpen, pairingInfo]);

  const activeUrl = useComputed(() => {
    const info = pairingInfo.value;
    if (!info) return '';
    if (selectedRole.value === 'projector') return resolveProjectorRemoteUrl(info);
    return selectedRole.value === 'preacher' ? info.preacherUrl : info.operatorUrl;
  });

  const qrMatrix = useComputed<boolean[][]>(() => {
    const url = activeUrl.value;
    if (!url) return [];
    return encode(url).data;
  });

  const handleRotateTokens = async () => {
    const updated = await remoteService.rotateTokens();
    pairingInfo.value = updated;
  };

  const handleUpdateConfig = async (partial: Partial<RemoteServerConfig>) => {
    isUpdatingConfig.value = true;
    try {
      const updated = await remoteService.updateConfig(partial);
      pairingInfo.value = updated;
    } finally {
      isUpdatingConfig.value = false;
    }
  };

  return {
    pairingInfo: pairingInfo.value,
    selectedRole: selectedRole.value,
    setSelectedRole: (role: RemotePairingTab) => {
      selectedRole.value = role;
    },
    isUpdatingConfig: isUpdatingConfig.value,
    activeUrl: activeUrl.value,
    qrMatrix: qrMatrix.value,
    handleRotateTokens,
    handleUpdateConfig,
  };
}
