/**
 * @module slices/remote/ui/components/RemoteServerControls
 * @description Controles de energia, inicialização automática e seleção de interface LAN do servidor remoto.
 */

import { Power, Wifi } from 'lucide-react';
import type { RemoteServerConfig } from '../../contracts/remote-contracts';

interface RemoteServerControlsProps {
  serverConfig: RemoteServerConfig;
  availableHosts: Array<{ label: string; address: string }>;
  isUpdatingConfig: boolean;
  onUpdateConfig: (partial: Partial<RemoteServerConfig>) => Promise<void>;
}

/**
 * Painel de controles de ativação, startup e interface de rede do servidor de controle remoto.
 */
export function RemoteServerControls({
  serverConfig,
  availableHosts,
  isUpdatingConfig,
  onUpdateConfig,
}: RemoteServerControlsProps) {
  const powerButtonClass = serverConfig.enabled
    ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.6)] hover:bg-emerald-500/30'
    : 'border-zinc-800 bg-zinc-800 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800';

  const switchTrackClass = serverConfig.autoStart ? 'border-sky-400/60 bg-zinc-800' : 'border-zinc-800 bg-zinc-950';
  const switchThumbClass = serverConfig.autoStart
    ? 'translate-x-5 bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.6)]'
    : 'translate-x-1 bg-zinc-400';

  return (
    <div className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3.5 text-xs flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          <span className="font-medium text-zinc-200">Servidor Remoto</span>
          <span className="text-[10px] text-zinc-400">
            {serverConfig.enabled ? 'Ativo na rede local' : 'Desativado'}
          </span>
        </div>
        <button
          type="button"
          disabled={isUpdatingConfig}
          onClick={() => void onUpdateConfig({ enabled: !serverConfig.enabled })}
          title={serverConfig.enabled ? 'Desligar Servidor Remoto' : 'Ligar Servidor Remoto'}
          className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all ${powerButtonClass}`}
        >
          <Power className="h-5 w-5" />
        </button>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-zinc-800">
        <span className="text-zinc-300">Iniciar junto com o aplicativo (Startup)</span>
        <button
          type="button"
          role="switch"
          aria-checked={serverConfig.autoStart}
          disabled={isUpdatingConfig}
          onClick={() => void onUpdateConfig({ autoStart: !serverConfig.autoStart })}
          className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${switchTrackClass}`}
        >
          <span className={`inline-block h-3.5 w-3.5 rounded-full transition-transform ${switchThumbClass}`} />
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-800">
        <span className="flex items-center gap-1.5 text-zinc-400 shrink-0">
          <Wifi className="h-3.5 w-3.5 text-zinc-400" />
          <span>Interface / IP:</span>
        </span>
        <select
          value={serverConfig.selectedHost}
          disabled={isUpdatingConfig}
          onChange={event => void onUpdateConfig({ selectedHost: event.target.value })}
          className="flex-1 max-w-[260px] rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-600"
        >
          {availableHosts.map(host => (
            <option key={host.address} value={host.address}>
              {host.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
