/**
 * @module slices/stage/ui/components/StageTabPanel
 * @description Aba de controle do Monitor de Palco e Recado Exclusivo ao Púlpito.
 */

import { ExternalLink, EyeOff, Tv } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { CollapsibleRegion } from '@ui/components/ui/motion/presence-primitives';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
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
    <Surface divided textSize="xs" className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-xs font-semibold text-foreground">
            Monitor de Retorno <span className="font-mono font-normal text-muted-foreground">(/stage)</span>
          </h3>
          <p className="text-caption text-muted-foreground">
            Visível apenas no palco e púlpito (slide atual, próximo, relógio e recados).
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
      </div>

      <div className="flex flex-col gap-4 pt-5">
        <p className="text-caption text-muted-foreground">
          Recado exclusivo para o pastor — não aparece no telão do público.
        </p>

        <CollapsibleRegion isOpen={Boolean(activeMessage)}>
          {activeMessage && (
            <Surface
              tone="positive"
              border="left"
              padding="bar-sm"
              gap="md"
              data-testid="active-pastor-message-banner"
              className="flex items-center justify-between"
            >
              <p className="min-w-0 truncate text-xs font-medium text-live-foreground">{activeMessage.message}</p>
              <Button
                size="icon-sm"
                variant="ghost"
                disabled={isSending}
                onClick={() => void clearMessage()}
                aria-label="Ocultar recado do palco"
                title="Ocultar recado do palco"
              >
                <EyeOff className="h-3.5 w-3.5" />
              </Button>
            </Surface>
          )}
        </CollapsibleRegion>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-caption text-muted-foreground">Prioridade:</span>
          <SegmentedControl tone="recessed">
            {PRIORITY_OPTIONS.map(item => (
              <SegmentedControlItem key={item.id} active={level === item.id} onClick={() => setLevel(item.id)}>
                {item.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>

        <div className="flex items-center gap-4 pt-2">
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
          <Button
            size="lg"
            className="shrink-0"
            disabled={isSending || !pastorNote.trim()}
            onClick={() => void sendMessage()}
          >
            <Tv className="h-3.5 w-3.5" />
            <span>Projetar</span>
          </Button>
        </div>
      </div>
    </Surface>
  );
}
