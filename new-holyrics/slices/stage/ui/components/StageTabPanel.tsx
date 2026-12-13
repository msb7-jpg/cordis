/**
 * @module @slices/stage/ui/components/StageTabPanel
 * @description Aba de controle do Monitor de Palco e Recado Exclusivo ao Púlpito.
 */

import { useState, useEffect } from 'react'
import { ExternalLink, MessageSquare, CheckCircle2, EyeOff, Play } from 'lucide-react'
import { Button } from '@ui/components/ui/button'
import { Input } from '@ui/components/ui/input'
import { Badge } from '@ui/components/ui/badge'
import type { LiveStageState, PastorMessage } from '../../contracts/stage-contracts'
import { stageService } from '../services/stage-service'

export interface StageTabPanelProps {
  stageState: LiveStageState
}

/**
 * Painel de controle do Monitor de Palco (`/stage`), caixa alta e recado privado ao púlpito.
 *
 * @param props - Propriedades da aba de palco.
 * @param props.stageState - Estado sincronizado atual do palco.
 * @returns Elemento JSX da aba Palco.
 */
export function StageTabPanel({ stageState }: StageTabPanelProps) {
  const [pastorNote, setPastorNote] = useState(stageState.pastorMessage?.message || '')
  const [level, setLevel] = useState<PastorMessage['level']>(
    stageState.pastorMessage?.level || 'warning',
  )
  const [isSending, setIsSending] = useState(false)

  useEffect(() => {
    setPastorNote(stageState.pastorMessage?.message || '')
    if (stageState.pastorMessage?.level) {
      setLevel(stageState.pastorMessage.level)
    }
  }, [stageState.pastorMessage])

  const handleSendPastorMessage = async () => {
    const trimmed = pastorNote.trim()
    setIsSending(true)
    try {
      await stageService.setPastorMessage(trimmed || null, level)
    } finally {
      setIsSending(false)
    }
  }

  const handleClearPastorMessage = async () => {
    setIsSending(true)
    try {
      setPastorNote('')
      await stageService.setPastorMessage(null)
    } finally {
      setIsSending(false)
    }
  }

  const activeMessage = stageState.pastorMessage

  return (
    <div className="flex flex-col gap-4">
      {/* Atalho e Opções do Monitor de Palco */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-xs font-semibold text-zinc-100">Monitor de Retorno (`/stage`)</h3>
          <p className="text-[11px] text-zinc-400">
            Exibe slide atual, próximo slide, relógio, cronômetro e recados exclusivos no púlpito.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={stageState.uppercaseMode ? 'activeInfo' : 'secondary'}
            size="sm"
            onClick={() => void stageService.setUppercaseMode(!stageState.uppercaseMode)}
            title="Alternar letras em maiúsculas no monitor de palco"
          >
            <span>{stageState.uppercaseMode ? 'Caixa Alta: Ativa' : 'Caixa Alta: Off'}</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open('/stage', '_blank', 'noopener,noreferrer')}
          >
            <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
            <span>Abrir Monitor</span>
          </Button>
        </div>
      </div>

      {/* Recado Exclusivo ao Pastor no Púlpito */}
      <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-amber-400 uppercase tracking-wider">
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Recado Exclusivo para o Pastor</span>
          </div>
          {activeMessage ? (
            <Badge variant="live">VISÍVEL NO PALCO</Badge>
          ) : (
            <Badge variant="default">OCULTO</Badge>
          )}
        </div>

        {/* Feedback visual destacado quando um recado está ativo no palco */}
        {activeMessage && (
          <div
            data-testid="active-pastor-message-banner"
            className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                  Recado sendo exibido agora ({activeMessage.level})
                </p>
                <p className="truncate text-xs font-medium text-zinc-100">
                  {activeMessage.message}
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="danger"
              disabled={isSending}
              onClick={() => void handleClearPastorMessage()}
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span>Remover</span>
            </Button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-400 mr-1">Prioridade:</span>
          {(
            [
              { id: 'info', label: 'Informativo' },
              { id: 'warning', label: 'Atenção' },
              { id: 'urgent', label: 'Urgente' },
            ] as const
          ).map((item) => (
            <Button
              key={item.id}
              size="sm"
              variant={level === item.id ? 'activeInfo' : 'secondary'}
              onClick={() => setLevel(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Input
            className="flex-1 min-w-0"
            value={pastorNote}
            onChange={(event) => setPastorNote(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                void handleSendPastorMessage()
              }
            }}
            placeholder="Digite um recado visível apenas no palco e púlpito..."
          />
          <Button
            className="shrink-0 whitespace-nowrap px-4"
            disabled={isSending}
            onClick={() => void handleSendPastorMessage()}
          >
            <Play className="h-3.5 w-3.5" />
            <span>Projetar</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
