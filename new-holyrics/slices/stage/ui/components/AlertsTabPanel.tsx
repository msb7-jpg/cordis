/**
 * @module @slices/stage/ui/components/AlertsTabPanel
 * @description Aba de disparo e gerenciamento de Alertas Lower Third no telão e broadcast.
 */

import { useState } from 'react'
import { Bell, Trash2, CheckCircle2, Play } from 'lucide-react'
import { Button } from '@ui/components/ui/button'
import { Input } from '@ui/components/ui/input'
import { Badge } from '@ui/components/ui/badge'
import type { AlertStyle, LiveStageState } from '../../contracts/stage-contracts'
import { stageService } from '../services/stage-service'

export interface AlertsTabPanelProps {
  stageState: LiveStageState
}

/**
 * Painel dedicado ao disparo e controle de fila de alertas Lower Third.
 *
 * @param props - Propriedades da aba de alertas.
 * @param props.stageState - Estado sincronizado atual de alertas ativos e fila.
 * @returns Elemento JSX com formulário e status ativo dos alertas.
 */
export function AlertsTabPanel({ stageState }: AlertsTabPanelProps) {
  const [alertLabel, setAlertLabel] = useState('BERÇÁRIO / AVISO')
  const [alertMessage, setAlertMessage] = useState('')
  const [alertStyle, setAlertStyle] = useState<AlertStyle>('classic')
  const [alertDuration, setAlertDuration] = useState(15)
  const [alertError, setAlertError] = useState<string | null>(null)
  const [alertSuccess, setAlertSuccess] = useState(false)

  const handleTriggerAlert = async () => {
    if (!alertMessage.trim()) {
      setAlertError('Digite a mensagem do alerta para disparar.')
      setAlertSuccess(false)
      return
    }
    if (!Number.isFinite(alertDuration) || alertDuration < 3 || alertDuration > 600) {
      setAlertError('A duração do alerta deve estar entre 3 e 600 segundos.')
      setAlertSuccess(false)
      return
    }
    setAlertError(null)
    try {
      await stageService.triggerAlert({
        label: alertLabel,
        message: alertMessage.trim(),
        style: alertStyle,
        durationSeconds: alertDuration,
      })
      setAlertMessage('')
      setAlertSuccess(true)
      setTimeout(() => setAlertSuccess(false), 2500)
    } catch (error) {
      setAlertSuccess(false)
      setAlertError(error instanceof Error ? error.message : 'Falha ao projetar alerta.')
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold text-zinc-300 uppercase tracking-wider">
          <Bell className="h-3.5 w-3.5" />
          <span>Alertas & Lower Thirds</span>
        </div>
        {stageState.activeAlert ? (
          <Badge variant="live">
            VISÍVEL NO TELÃO
            {stageState.alertQueue.length > 0 ? ` (+${stageState.alertQueue.length})` : ''}
          </Badge>
        ) : (
          <Badge variant="default">INATIVO</Badge>
        )}
      </div>

      {stageState.activeAlert && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                {stageState.activeAlert.label}
              </p>
              <p className="truncate text-xs font-medium text-zinc-100">
                {stageState.activeAlert.message}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="danger"
            onClick={() => void stageService.dismissAlert(true)}
            title="Ocultar alerta imediatamente"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Limpar</span>
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label className="text-zinc-400">Categoria / Rótulo</label>
        <Input
          value={alertLabel}
          onChange={(event) => setAlertLabel(event.target.value)}
          placeholder="Ex: BERÇÁRIO, ESTACIONAMENTO..."
        />

        <label className="text-zinc-400">Mensagem de Alerta</label>
        <Input
          value={alertMessage}
          onChange={(event) => {
            setAlertMessage(event.target.value)
            if (alertError) setAlertError(null)
          }}
          placeholder="Ex: Pais do pequeno Davi, comparecer ao berçário"
          className={alertError ? 'border-rose-500/80 focus-visible:ring-rose-500/40' : undefined}
        />
        {alertError && <p className="text-[11px] font-medium text-rose-400">{alertError}</p>}
        {alertSuccess && (
          <p className="text-[11px] font-medium text-emerald-400">Alerta disparado no telão.</p>
        )}

        <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
          <div>
            <label className="mb-1 block text-zinc-400">Estilo</label>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'classic', label: 'Clássico' },
                  { id: 'urgent', label: 'Urgente' },
                  { id: 'minimal', label: 'Discreto' },
                ] as const
              ).map((styleOption) => (
                <Button
                  key={styleOption.id}
                  size="sm"
                  variant={alertStyle === styleOption.id ? 'activeInfo' : 'secondary'}
                  onClick={() => setAlertStyle(styleOption.id)}
                >
                  {styleOption.label}
                </Button>
              ))}
            </div>
          </div>
          <div className="w-28 shrink-0">
            <label className="mb-1 block text-zinc-400">Duração (seg)</label>
            <Input
              type="number"
              value={String(alertDuration)}
              onChange={(event) => setAlertDuration(Number(event.target.value) || 15)}
            />
          </div>
        </div>

        {/* Barra de Ação e Atalhos Rápidos */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-3">
          <div className="flex flex-wrap gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setAlertLabel('BERÇÁRIO')
                setAlertMessage('Solicitamos a presença dos pais de ')
              }}
            >
              + Berçário
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setAlertLabel('ESTACIONAMENTO')
                setAlertStyle('urgent')
                setAlertMessage('Proprietário do veículo placa ')
              }}
            >
              + Veículo
            </Button>
          </div>
          <Button
            className="shrink-0 whitespace-nowrap px-4"
            onClick={() => void handleTriggerAlert()}
          >
            <Play className="h-3.5 w-3.5" />
            <span>Projetar</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
