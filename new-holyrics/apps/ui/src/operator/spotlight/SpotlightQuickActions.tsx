/**
 * @module @ui/operator/spotlight/SpotlightQuickActions
 * @description Grupo de comandos de corte rápido de emergência para o Spotlight.
 */

import { EyeOff, FileText, Snowflake } from 'lucide-react'
import { Command } from 'cmdk'
import { Kbd } from '@ui/components/ui/kbd'

export interface SpotlightQuickActionsProps {
  onExecuteOutputControl: (target: 'blackout' | 'clearText' | 'freeze') => void
}

/**
 * Renderiza o grupo de controles rápidos de saída dentro da Command Palette.
 *
 * @param props - Propriedades com callback de execução.
 * @param props.onExecuteOutputControl - Callback disparado com o alvo de controle de saída.
 * @returns Elemento JSX com os itens cmdk.
 */
export function SpotlightQuickActions({
  onExecuteOutputControl,
}: SpotlightQuickActionsProps) {
  return (
    <Command.Group heading="Ações Rápidas">
      <Command.Item
        value="action_blackout"
        onSelect={() => onExecuteOutputControl('blackout')}
        className="flex items-center justify-between rounded-lg px-3 py-2 text-xs cursor-pointer select-none transition data-[selected=true]:bg-zinc-800/80 data-[selected=true]:text-zinc-50 text-zinc-300"
      >
        <div className="flex items-center gap-2.5">
          <EyeOff className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
          <span className="font-medium">Alternar Blackout (Telão Preto)</span>
        </div>
        <Kbd>F1</Kbd>
      </Command.Item>

      <Command.Item
        value="action_clear_text"
        onSelect={() => onExecuteOutputControl('clearText')}
        className="flex items-center justify-between rounded-lg px-3 py-2 text-xs cursor-pointer select-none transition data-[selected=true]:bg-zinc-800/80 data-[selected=true]:text-zinc-50 text-zinc-300"
      >
        <div className="flex items-center gap-2.5">
          <FileText className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
          <span className="font-medium">Ocultar Texto / Preservar Fundo</span>
        </div>
        <Kbd>F2</Kbd>
      </Command.Item>

      <Command.Item
        value="action_freeze"
        onSelect={() => onExecuteOutputControl('freeze')}
        className="flex items-center justify-between rounded-lg px-3 py-2 text-xs cursor-pointer select-none transition data-[selected=true]:bg-zinc-800/80 data-[selected=true]:text-zinc-50 text-zinc-300"
      >
        <div className="flex items-center gap-2.5">
          <Snowflake className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
          <span className="font-medium">Congelar Projeção (Freeze)</span>
        </div>
        <Kbd>F4</Kbd>
      </Command.Item>
    </Command.Group>
  )
}
