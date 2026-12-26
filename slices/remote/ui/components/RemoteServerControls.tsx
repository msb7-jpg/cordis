/**
 * @module slices/remote/ui/components/RemoteServerControls
 * @description Controles de energia, inicialização automática e seleção de interface LAN do servidor remoto.
 */

import { Power, Wifi } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Surface } from '@ui/components/ui/surface';
import { Switch } from '@ui/components/ui/switch';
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
  return (
    <Surface tone="base" border="all" radius="xl" padding="md" gap="sm" textSize="xs" className="flex w-full flex-col">
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          <span className="font-medium text-foreground-secondary">Servidor Remoto</span>
          <span className="text-2xs text-muted-foreground">
            {serverConfig.enabled ? 'Ativo na rede local' : 'Desativado'}
          </span>
        </div>
        <Button
          size="icon-lg"
          variant={serverConfig.enabled ? 'positive' : 'secondary'}
          disabled={isUpdatingConfig}
          onClick={() => void onUpdateConfig({ enabled: !serverConfig.enabled })}
          aria-label={serverConfig.enabled ? 'Desligar Servidor Remoto' : 'Ligar Servidor Remoto'}
          title={serverConfig.enabled ? 'Desligar Servidor Remoto' : 'Ligar Servidor Remoto'}
        >
          <Power className="h-5 w-5" />
        </Button>
      </div>

      <Surface border="top" padding="t-sm" className="flex items-center justify-between">
        <span className="text-foreground-soft">Iniciar junto com o aplicativo (Startup)</span>
        <Switch
          checked={serverConfig.autoStart}
          disabled={isUpdatingConfig}
          aria-label="Iniciar junto com o aplicativo"
          onCheckedChange={nextValue => void onUpdateConfig({ autoStart: nextValue })}
        />
      </Surface>

      <Surface border="top" padding="t-sm" gap="sm" className="flex items-center justify-between">
        <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
          <Wifi className="h-3.5 w-3.5" />
          <span>Interface / IP:</span>
        </span>
        <Select
          value={serverConfig.selectedHost}
          disabled={isUpdatingConfig}
          onValueChange={nextHost => void onUpdateConfig({ selectedHost: nextHost })}
        >
          <SelectTrigger variant="recessed" size="sm" className="max-w-64 flex-1" aria-label="Interface / IP">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {availableHosts.map(host => (
              <SelectItem key={host.address} value={host.address}>
                {host.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Surface>
    </Surface>
  );
}
