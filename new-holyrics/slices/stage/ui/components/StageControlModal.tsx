/**
 * @module @slices/stage/ui/components/StageControlModal
 * @description Modal com abas dedicadas no Console do Operador para Palco/Recados, Cronômetros e Alertas Lower Thirds.
 */

import { useState, useEffect } from 'react'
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

/**
 * Modal de gerenciamento organizado em abas para Palco, Cronômetros e Alertas Lower Thirds.
 *
 * @param props - Propriedades do modal.
 * @param props.isOpen - Indica se o modal está aberto.
 * @param props.initialTab - Aba inicial selecionada ao abrir o modal.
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
  const [activeTab, setActiveTab] = useState<StageModalTab>(initialTab)

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab)
    }
  }, [isOpen, initialTab])

  if (!isOpen) return null

  const tabs: Array<{
    id: StageModalTab
    label: string
    icon: typeof Tv
    isActiveLive: boolean
  }> = [
    {
      id: 'stage',
      label: 'Palco & Recados',
      icon: Tv,
      isActiveLive: Boolean(stageState.pastorMessage),
    },
    {
      id: 'timer',
      label: 'Cronômetros',
      icon: Timer,
      isActiveLive: stageState.timer.isRunning,
    },
    {
      id: 'alerts',
      label: 'Alertas Lower Third',
      icon: Bell,
      isActiveLive: Boolean(stageState.activeAlert),
    },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl overflow-hidden">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5 bg-zinc-900">
          <div className="flex items-center gap-2.5">
            <Timer className="h-4 w-4 text-zinc-400" />
            <h2 className="text-sm font-semibold text-white">
              Palco, Cronômetros & Alertas
            </h2>
          </div>

          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Navegação em Abas */}
        <div className="border-b border-zinc-800 bg-zinc-950 px-5 pt-3 pb-2.5">
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-zinc-800 bg-zinc-900 p-1">
            {tabs.map((tabItem) => {
              const Icon = tabItem.icon
              const isSelected = activeTab === tabItem.id
              return (
                <button
                  key={tabItem.id}
                  type="button"
                  onClick={() => setActiveTab(tabItem.id)}
                  className={`flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span className="truncate">{tabItem.label}</span>
                  {tabItem.isActiveLive && (
                    <span
                      className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0"
                      title="Ativo no momento"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Conteúdo da Aba Selecionada */}
        <div className="p-5 overflow-y-auto">
          {activeTab === 'stage' && <StageTabPanel stageState={stageState} />}
          {activeTab === 'timer' && <TimerTabPanel stageState={stageState} />}
          {activeTab === 'alerts' && <AlertsTabPanel stageState={stageState} />}
        </div>
      </div>
    </div>
  )
}
