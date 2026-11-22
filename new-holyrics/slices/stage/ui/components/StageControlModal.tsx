/**
 * @module @slices/stage/ui/components/StageControlModal
 * @description Modal dedicado no Console do Operador para Palco/Recados, Cronômetros ou Alertas Lower Thirds.
 */

import { X, Tv, Timer, Bell } from 'lucide-react'
import { Button } from '@ui/components/ui/button'
import type { LiveStageState } from '../../contracts/stage-contracts'
import { StageTabPanel } from './StageTabPanel'
import { TimerTabPanel } from './TimerTabPanel'
import { AlertsTabPanel } from './AlertsTabPanel'

export type StageModalTab = 'stage' | 'timer' | 'alerts'

export interface StageControlModalProps {
  isOpen: boolean
  initialTab?: StageModalTab
  stageState: LiveStageState
  onClose: () => void
}

const SECTION_META: Record<
  StageModalTab,
  { title: string; icon: typeof Tv }
> = {
  stage: { title: 'Palco & Recados', icon: Tv },
  timer: { title: 'Cronômetros & Contagem', icon: Timer },
  alerts: { title: 'Alertas Lower Third', icon: Bell },
}

/**
 * Modal contextual exibindo diretamente a seção selecionada (Palco, Cronômetros ou Alertas).
 *
 * @param props - Propriedades do modal.
 * @param props.isOpen - Indica se o modal está aberto.
 * @param props.initialTab - Seção exibida ao abrir o modal.
 * @param props.stageState - Estado reativo atual do palco, cronômetro e alertas.
 * @param props.onClose - Callback para fechar o modal.
 * @returns Elemento JSX do modal ou null se fechado.
 */
export function StageControlModal({
  isOpen,
  initialTab = 'stage',
  stageState,
  onClose,
}: StageControlModalProps) {
  if (!isOpen) return null

  const { title, icon: HeaderIcon } = SECTION_META[initialTab]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl overflow-hidden">
        {/* Cabeçalho Contextual */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5 bg-zinc-900">
          <div className="flex items-center gap-2.5">
            <HeaderIcon className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
            <h2 className="text-sm font-semibold text-white">{title}</h2>
          </div>

          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Conteúdo da Seção */}
        <div className="p-5 overflow-y-auto">
          {initialTab === 'stage' && <StageTabPanel stageState={stageState} />}
          {initialTab === 'timer' && <TimerTabPanel stageState={stageState} />}
          {initialTab === 'alerts' && <AlertsTabPanel stageState={stageState} />}
        </div>
      </div>
    </div>
  )
}
