/**
 * @module slices/remote/ui/components/RemotePairingModal
 * @description Modal de Controle Remoto Mobile com QR Code real (ISO/IEC 18004), seleção de IP/interface,
 * controle de ligar/desligar servidor e inicialização automática.
 */

import { X, QrCode, Smartphone, RefreshCw, ExternalLink, Copy, Check } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import type { RemoteRole, RemoteServerConfig } from '../../contracts/remote-contracts';
import { useRemotePairing } from '../hooks/useRemotePairing';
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

function roleTabClass(isSelected: boolean): string {
  return isSelected
    ? 'bg-zinc-800 text-zinc-100 ring-1 ring-zinc-600'
    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800';
}

interface RemoteQrCodeBoxProps {
  qrMatrix: boolean[][];
  enabled: boolean;
}

function RemoteQrCodeBox({ qrMatrix, enabled }: RemoteQrCodeBoxProps) {
  const qrSize = qrMatrix.length || 21;
  return (
    <div
      className={`rounded-2xl border border-white/15 bg-white p-4 shadow-xl ${enabled ? '' : 'opacity-40 grayscale'}`}
    >
      <svg width="184" height="184" viewBox={`0 0 ${qrSize} ${qrSize}`} shapeRendering="crispEdges">
        {qrMatrix.map((row: boolean[], rowIdx: number) =>
          row.map((cell: boolean, colIdx: number) =>
            cell ? (
              <rect key={`${rowIdx}-${colIdx}`} x={colIdx} y={rowIdx} width={1} height={1} fill="#0F172A" />
            ) : null,
          ),
        )}
      </svg>
    </div>
  );
}

interface RemoteRoleSelectorProps {
  selectedRole: RemoteRole;
  onSelectRole: (role: RemoteRole) => void;
}

function RemoteRoleSelector({ selectedRole, onSelectRole }: RemoteRoleSelectorProps) {
  return (
    <div className="grid w-full grid-cols-2 gap-1 rounded-lg bg-zinc-950/80 p-0.5 border border-zinc-800">
      <button
        type="button"
        onClick={() => onSelectRole('preacher')}
        className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${roleTabClass(selectedRole === 'preacher')}`}
      >
        <Smartphone className="h-3.5 w-3.5" />
        <span>Púlpito do Pastor</span>
      </button>
      <button
        type="button"
        onClick={() => onSelectRole('operator')}
        className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${roleTabClass(selectedRole === 'operator')}`}
      >
        <QrCode className="h-3.5 w-3.5" />
        <span>Operador Volante</span>
      </button>
    </div>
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
    copied,
    isUpdatingConfig,
    activeUrl,
    qrMatrix,
    handleCopy,
    handleRotateTokens,
    handleUpdateConfig,
  } = useRemotePairing(isOpen);

  if (!isOpen || !pairingInfo) return null;

  const serverConfig = pairingInfo.config ?? DEFAULT_SERVER_CONFIG;
  const availableHosts = pairingInfo.availableHosts ?? DEFAULT_HOSTS;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-zinc-400" />
            <h2 className="text-sm font-semibold text-white">Controle Remoto Mobile</h2>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex flex-col items-center gap-4 p-5 overflow-y-auto">
          <RemoteServerControls
            serverConfig={serverConfig}
            availableHosts={availableHosts}
            isUpdatingConfig={isUpdatingConfig}
            onUpdateConfig={handleUpdateConfig}
          />

          <RemoteRoleSelector selectedRole={selectedRole} onSelectRole={setSelectedRole} />

          <RemoteQrCodeBox qrMatrix={qrMatrix} enabled={serverConfig.enabled} />

          <div className="flex flex-col items-center gap-1 text-center">
            <p className="mt-1 font-mono text-xs text-zinc-300 break-all">{activeUrl}</p>
          </div>

          <div className="flex w-full flex-wrap items-center justify-center gap-2 pt-1">
            <Button variant="secondary" onClick={() => void handleCopy()}>
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Link Copiado' : 'Copiar URL'}</span>
            </Button>

            <Button
              variant="outline"
              disabled={!serverConfig.enabled}
              onClick={() => window.open(activeUrl, '_blank', 'noopener,noreferrer')}
            >
              <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
              <span>Abrir em Nova Aba</span>
            </Button>

            <Button variant="ghost" onClick={() => void handleRotateTokens()} title="Gerar novo token de segurança">
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Renovar Token</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
