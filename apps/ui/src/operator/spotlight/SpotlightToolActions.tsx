/**
 * @module ui/operator/spotlight/SpotlightToolActions
 * @description Grupo de comandos de `Ferramentas` dentro da Command Palette (`SpotlightDialog`).
 */

import { Command } from 'cmdk';
import { Kbd } from '@ui/components/ui/kbd';
import type { SpotlightToolEntry } from './spotlight-tool-actions';

/** Propriedades do grupo de ferramentas pesquisáveis do Spotlight. */
interface SpotlightToolActionsProps {
  entries: SpotlightToolEntry[];
  onExecute: (action: () => void) => void;
}

/**
 * Renderiza o grupo de ações de ferramentas filtradas na Command Palette.
 */
export function SpotlightToolActions({ entries, onExecute }: SpotlightToolActionsProps) {
  if (entries.length === 0) return null;

  return (
    <Command.Group heading="Ferramentas">
      {entries.map(entry => {
        const Icon = entry.icon;
        return (
          <Command.Item
            key={entry.key}
            value={`tool_${entry.key}`}
            onSelect={() => onExecute(entry.onSelect)}
            className="flex cursor-pointer select-none items-center justify-between rounded-lg px-3 py-2 text-xs text-foreground-soft transition data-[selected=true]:bg-elevated/80 data-[selected=true]:text-foreground"
          >
            <div className="flex items-center gap-2.5">
              <Icon className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
              <span className="font-medium">{entry.label}</span>
            </div>
            {entry.shortcut && <Kbd>{entry.shortcut}</Kbd>}
          </Command.Item>
        );
      })}
    </Command.Group>
  );
}
