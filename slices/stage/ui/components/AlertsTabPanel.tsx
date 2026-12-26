/**
 * @module slices/stage/ui/components/AlertsTabPanel
 * @description Aba de disparo e gerenciamento de Alertas Lower Third no telão e broadcast.
 */

import { useSignal } from '@preact/signals-react';
import { Trash2, Tv } from '@ui/components/ui/icons';
import { confirmDialog } from '@ui/core/dialog/dialog-store';
import { useAsyncAction } from '@ui/core/hooks/useAsyncAction';
import { toast } from '@ui/components/ui/sonner';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Field, Label } from '@ui/components/ui/label';
import { CollapsibleRegion } from '@ui/components/ui/motion/presence-primitives';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Surface } from '@ui/components/ui/surface';
import type { AlertStyle, LiveStageState } from '../../contracts/stage-contracts';
import { stageService } from '../services/stage-service';
import { StageTabLayout } from './StageTabLayout';

/**
 * Propriedades do painel de alertas Lower Third.
 */
interface AlertsTabPanelProps {
  stageState: LiveStageState;
}

const ALERT_STYLE_OPTIONS = [
  { id: 'classic', label: 'Clássico' },
  { id: 'urgent', label: 'Urgente' },
  { id: 'minimal', label: 'Discreto' },
] as const;

/**
 * Painel dedicado ao disparo e controle de fila de alertas Lower Third.
 */
export function AlertsTabPanel({ stageState }: AlertsTabPanelProps) {
  const alertLabel = useSignal('BERÇÁRIO / AVISO');
  const alertMessage = useSignal('');
  const alertStyle = useSignal<AlertStyle>('classic');
  const alertDuration = useSignal('15');
  const messageError = useSignal<string | null>(null);
  const durationError = useSignal<string | null>(null);
  const submitAction = useAsyncAction();

  const handleTriggerAlert = async () => {
    const trimmedMessage = alertMessage.value.trim();
    const parsedDuration = Number(alertDuration.value);
    const hasMessageError = !trimmedMessage;
    const hasDurationError = !Number.isFinite(parsedDuration) || parsedDuration < 3 || parsedDuration > 600;
    messageError.value = hasMessageError ? 'Digite a mensagem do alerta.' : null;
    durationError.value = hasDurationError ? 'Use entre 3 e 600 s.' : null;
    if (hasMessageError || hasDurationError) return;

    await submitAction.run(async () => {
      try {
        await stageService.triggerAlert({
          label: alertLabel.value,
          message: trimmedMessage,
          style: alertStyle.value,
          durationSeconds: parsedDuration,
        });
        alertMessage.value = '';
        toast.success('Alerta disparado no telão.');
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Falha ao projetar alerta.';
        toast.error('Falha ao projetar alerta', { description: message });
      }
    });
  };

  const handleClearAlerts = async () => {
    await submitAction.run(async () => {
      if (stageState.alertQueue.length > 0) {
        const confirmed = await confirmDialog({
          title: 'Remover Alertas',
          description: `Deseja remover o alerta ativo e mais ${stageState.alertQueue.length} alerta(s) na fila?`,
          confirmLabel: 'Remover Todos',
          destructive: true,
        });
        if (!confirmed) return;
      }
      await stageService.dismissAlert(true);
      toast.info('Alerta removido do telão.');
    });
  };

  return (
    <StageTabLayout
      secondaryActions={
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              alertLabel.value = 'BERÇÁRIO';
              alertMessage.value = 'Solicitamos a presença dos pais de ';
            }}
          >
            + Berçário
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              alertLabel.value = 'ESTACIONAMENTO';
              alertStyle.value = 'urgent';
              alertMessage.value = 'Proprietário do veículo placa ';
            }}
          >
            + Veículo
          </Button>
        </>
      }
      primaryAction={
        <Button size="default" disabled={submitAction.isPending} onClick={() => void handleTriggerAlert()}>
          <Tv className="h-3.5 w-3.5" />
          <span>{submitAction.isPending ? 'Projetando...' : 'Projetar'}</span>
        </Button>
      }
    >
      <CollapsibleRegion isOpen={Boolean(stageState.activeAlert)}>
        {stageState.activeAlert && (
          <Surface
            tone="positive"
            border="left"
            padding="bar-sm"
            gap="md"
            className="flex items-center justify-between"
          >
            <div className="min-w-0">
              <p className="font-mono text-2xs uppercase tracking-wider text-live-soft">
                {stageState.activeAlert.label}
                {stageState.alertQueue.length > 0 ? ` (+${stageState.alertQueue.length} na fila)` : ''}
              </p>
              <p className="truncate text-xs font-medium text-foreground">{stageState.activeAlert.message}</p>
            </div>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => void handleClearAlerts()}
              title="Ocultar alerta imediatamente"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remover</span>
            </Button>
          </Surface>
        )}
      </CollapsibleRegion>

      <Field label="Categoria / Rótulo">
        <Input
          value={alertLabel.value}
          onChange={event => {
            alertLabel.value = event.target.value;
          }}
          placeholder="Ex: BERÇÁRIO, ESTACIONAMENTO..."
        />
      </Field>

      <Field label="Mensagem de Alerta" error={messageError.value ?? undefined} reserveMessage>
        <Input
          value={alertMessage.value}
          invalid={Boolean(messageError.value)}
          onChange={event => {
            alertMessage.value = event.target.value;
            if (messageError.value && event.target.value.trim()) messageError.value = null;
          }}
          placeholder="Ex: Pais do pequeno Davi, comparecer ao berçário"
        />
      </Field>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Label size="xs" tone="muted">
            Estilo
          </Label>
          <SegmentedControl tone="recessed">
            {ALERT_STYLE_OPTIONS.map(styleOption => (
              <SegmentedControlItem
                key={styleOption.id}
                active={alertStyle.value === styleOption.id}
                onClick={() => {
                  alertStyle.value = styleOption.id;
                }}
              >
                {styleOption.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>
        <div className="w-32 shrink-0">
          <Field label="Duração (seg)" error={durationError.value ?? undefined} reserveMessage>
            <Input
              type="number"
              value={alertDuration.value}
              invalid={Boolean(durationError.value)}
              onChange={event => {
                alertDuration.value = event.target.value;
                if (durationError.value) durationError.value = null;
              }}
            />
          </Field>
        </div>
      </div>
    </StageTabLayout>
  );
}
