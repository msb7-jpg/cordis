/**
 * @module slices/stage/ui/components/StageTabPanel
 * @description Aba de controle do Monitor de Palco e Recado Exclusivo ao Púlpito.
 */

import { ExternalLink, MessageSquare, CheckCircle2, EyeOff, Tv } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Surface } from '@ui/components/ui/surface';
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
      <Surface
        tone="base"
        border="all"
        radius="xl"
        padding="md"
        gap="md"
        className="flex flex-wrap items-center justify-between"
      >
        <div className="flex flex-col gap-0.5">
          <h3 className="text-xs font-semibold text-foreground">
            Monitor de Retorno <span className="font-mono font-normal text-muted-foreground">(/stage)</span>
          </h3>
          <p className="text-caption text-muted-foreground">
            Exibe slide atual, próximo slide, relógio, cronômetro e recados exclusivos no púlpito.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={stageState.uppercaseMode ? 'subtle' : 'secondary'}
            size="sm"
            onClick={() => void stageService.setUppercaseMode(!stageState.uppercaseMode)}
            title="Alternar letras em maiúsculas no monitor de palco"
          >
            <span>{stageState.uppercaseMode ? 'Caixa Alta: Ativa' : 'Caixa Alta: Off'}</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.open('/stage', '_blank', 'noopener,noreferrer')}>
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Abrir Monitor</span>
          </Button>
        </div>
      </Surface>

      <Surface tone="base" border="all" radius="xl" padding="md" gap="md" textSize="xs" className="flex flex-col">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold uppercase tracking-wider text-foreground-soft">
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Recado Exclusivo para o Pastor</span>
          </div>
          {activeMessage ? <Badge variant="positive">VISÍVEL NO PALCO</Badge> : <Badge variant="default">OCULTO</Badge>}
        </div>

        {activeMessage && (
          <Surface
            tone="positive"
            border="positive"
            radius="lg"
            padding="x-md"
            gap="md"
            data-testid="active-pastor-message-banner"
            className="flex items-center justify-between"
          >
            <div className="flex min-w-0 items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="font-mono text-2xs uppercase tracking-wider text-live-soft">
                  Recado sendo exibido agora ({activeMessage.level})
                </p>
                <p className="truncate text-xs font-medium text-foreground">{activeMessage.message}</p>
              </div>
            </div>
            <Button size="sm" variant="destructive" disabled={isSending} onClick={() => void clearMessage()}>
              <EyeOff className="h-3.5 w-3.5" />
              <span>Remover</span>
            </Button>
          </Surface>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-caption text-muted-foreground">Prioridade:</span>
          {PRIORITY_OPTIONS.map(item => (
            <Button
              key={item.id}
              size="sm"
              variant={level === item.id ? 'subtle' : 'secondary'}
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
          <Button size="lg" className="shrink-0" disabled={isSending} onClick={() => void sendMessage()}>
            <Tv className="h-3.5 w-3.5" />
            <span>Projetar</span>
          </Button>
        </div>
      </Surface>
    </div>
  );
}
