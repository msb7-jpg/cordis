/**
 * @module ui/operator/spotlight/SpotlightQuickActions
 * @description Grupo de comandos de corte rápido de emergência para o Spotlight.
 */

import { EyeOff, FileText, Image as ImageIcon, Snowflake } from '@ui/components/ui/icons';
import { Command } from 'cmdk';
import { Kbd } from '@ui/components/ui/kbd';

type SpotlightOutputControl = 'blackout' | 'clearText' | 'showWallpaper' | 'freeze';

/**
 * Propriedades do grupo de ações rápidas de saída no Spotlight.
 */
interface SpotlightQuickActionsProps {
  onExecuteOutputControl: (target: SpotlightOutputControl) => void;
}

/**
 * Renderiza o grupo de controles rápidos de saída dentro da Command Palette.
 */
export function SpotlightQuickActions({ onExecuteOutputControl }: SpotlightQuickActionsProps) {
  return (
    <Command.Group heading="Ações Rápidas">
      <Command.Item
        value="action_blackout"
        onSelect={() => onExecuteOutputControl('blackout')}
        className="flex cursor-pointer select-none items-center justify-between rounded-lg px-3 py-2 text-xs text-foreground-soft transition data-[selected=true]:bg-elevated/80 data-[selected=true]:text-foreground"
      >
        <div className="flex items-center gap-2.5">
          <EyeOff className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
          <span className="font-medium">Alternar Blackout (Telão Preto)</span>
        </div>
        <Kbd>F1</Kbd>
      </Command.Item>

      <Command.Item
        value="action_clear_text"
        onSelect={() => onExecuteOutputControl('clearText')}
        className="flex cursor-pointer select-none items-center justify-between rounded-lg px-3 py-2 text-xs text-foreground-soft transition data-[selected=true]:bg-elevated/80 data-[selected=true]:text-foreground"
      >
        <div className="flex items-center gap-2.5">
          <FileText className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
          <span className="font-medium">Ocultar Texto / Preservar Fundo</span>
        </div>
        <Kbd>F2</Kbd>
      </Command.Item>

      <Command.Item
        value="action_wallpaper"
        onSelect={() => onExecuteOutputControl('showWallpaper')}
        className="flex cursor-pointer select-none items-center justify-between rounded-lg px-3 py-2 text-xs text-foreground-soft transition data-[selected=true]:bg-elevated/80 data-[selected=true]:text-foreground"
      >
        <div className="flex items-center gap-2.5">
          <ImageIcon className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
          <span className="font-medium">Mostrar Papel de Parede</span>
        </div>
        <Kbd>F3</Kbd>
      </Command.Item>

      <Command.Item
        value="action_freeze"
        onSelect={() => onExecuteOutputControl('freeze')}
        className="flex cursor-pointer select-none items-center justify-between rounded-lg px-3 py-2 text-xs text-foreground-soft transition data-[selected=true]:bg-elevated/80 data-[selected=true]:text-foreground"
      >
        <div className="flex items-center gap-2.5">
          <Snowflake className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
          <span className="font-medium">Congelar Projeção</span>
        </div>
        <Kbd>F4</Kbd>
      </Command.Item>
    </Command.Group>
  );
}
