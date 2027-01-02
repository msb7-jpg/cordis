/**
 * @module slices/stage/ui/components/StageTabPanel
 * @description Aba de controle do Monitor de Palco e Recado Exclusivo ao Púlpito.
 */

import { ExternalLink, EyeOff, Tv } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Field, Label } from '@ui/components/ui/label';
import { CollapsibleRegion } from '@ui/components/ui/motion/presence-primitives';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Surface } from '@ui/components/ui/surface';
import type { LiveStageState } from '../../../contracts/stage-contracts';
import { stageService } from '../../services/stage-service';
import { usePastorNoteForm } from '../../hooks/usePastorNoteForm';
import { StageTabLayout } from './StageTabLayout';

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
  const { pastorNote, level, isSending, noteError, setPastorNote, setLevel, sendMessage, clearMessage } =
    usePastorNoteForm(activeMessage);

  return (
    <StageTabLayout
      secondaryActions={
        <>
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
        </>
      }
      primaryAction={
        <Button size="default" disabled={isSending} onClick={() => void sendMessage()}>
          <Tv className="h-3.5 w-3.5" />
          <span>{isSending ? 'Enviando...' : 'Projetar'}</span>
        </Button>
      }
    >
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

      <Field label="Recado ao Pastor (exclusivo do palco)" error={noteError ?? undefined} reserveMessage>
        <Input
          value={pastorNote}
          invalid={Boolean(noteError)}
          onChange={event => setPastorNote(event.target.value)}
          onKeyDown={event => {
            if (event.key === ENTER_KEY) {
              void sendMessage();
            }
          }}
          placeholder="Digite um recado visível apenas no palco e púlpito..."
        />
      </Field>

      <div className="flex flex-col gap-1.5">
        <Label size="xs" tone="muted">
          Prioridade
        </Label>
        <SegmentedControl tone="recessed" className="w-fit">
          {PRIORITY_OPTIONS.map(item => (
            <SegmentedControlItem key={item.id} active={level === item.id} onClick={() => setLevel(item.id)}>
              {item.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
    </StageTabLayout>
  );
}
