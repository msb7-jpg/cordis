/**
 * @module slices/stage/ui/components/StageTabPanel
 * @description Aba de controle do Monitor de Palco e Recado Exclusivo ao Púlpito.
 */

import { ExternalLink, MessageSquare, CheckCircle2, EyeOff, Play } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Badge } from '@ui/components/ui/badge';
import type { LiveStageState } from '../../contracts/stage-contracts';
import { stageService } from '../services/stage-service';
import { usePastorNoteForm } from '../hooks/usePastorNoteForm';

/**
 * Propriedades da aba de controle do Monitor de Palco e recados ao pastor.
 */
interface StageTabPanelProps {
  stageState: LiveStageState;
}

const ENTER_KEY = 'Enter' as const;

const PRIORITY_OPTIONS = [
  { id: 'info', label: 'Informativo' },
  { id: 'warning', label: 'Atenção' },
  { id: 'urgent', label: 'Urgente' },
] as const;

/**
 * Painel de controle do Monitor de Palco (`/stage`), caixa alta e recado privado ao púlpito.
 */
export function StageTabPanel({ stageState }: StageTabPanelProps) {
  const activeMessage = stageState.pastorMessage;
  const { pastorNote, level, isSending, setPastorNote, setLevel, sendMessage, clearMessage } =
    usePastorNoteForm(activeMessage);

  return (
    <div className="flex flex-col gap-4">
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
          <Button variant="outline" size="sm" onClick={() => window.open('/stage', '_blank', 'noopener,noreferrer')}>
            <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
            <span>Abrir Monitor</span>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-amber-400 uppercase tracking-wider">
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Recado Exclusivo para o Pastor</span>
          </div>
          {activeMessage ? <Badge variant="live">VISÍVEL NO PALCO</Badge> : <Badge variant="default">OCULTO</Badge>}
        </div>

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
                <p className="truncate text-xs font-medium text-zinc-100">{activeMessage.message}</p>
              </div>
            </div>
            <Button size="sm" variant="danger" disabled={isSending} onClick={() => void clearMessage()}>
              <EyeOff className="h-3.5 w-3.5" />
              <span>Remover</span>
            </Button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-400 mr-1">Prioridade:</span>
          {PRIORITY_OPTIONS.map(item => (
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
            onChange={event => setPastorNote(event.target.value)}
            onKeyDown={event => {
              if (event.key === ENTER_KEY) {
                void sendMessage();
              }
            }}
            placeholder="Digite um recado visível apenas no palco e púlpito..."
          />
          <Button className="shrink-0 whitespace-nowrap px-4" disabled={isSending} onClick={() => void sendMessage()}>
            <Play className="h-3.5 w-3.5" />
            <span>Projetar</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
