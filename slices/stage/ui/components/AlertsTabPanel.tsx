/**
 * @module slices/stage/ui/components/AlertsTabPanel
 * @description Aba de disparo e gerenciamento de Alertas Lower Third no telão e broadcast.
 */

import { useSignal } from '@preact/signals-react';
import { Trash2, Tv } from '@ui/components/ui/icons';
import { confirmDialog } from '@ui/core/dialog/dialog-store';
import { toast } from '@ui/components/ui/sonner';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Field, Label } from '@ui/components/ui/label';
import { Surface } from '@ui/components/ui/surface';
import type { AlertStyle, LiveStageState } from '../../contracts/stage-contracts';
import { stageService } from '../services/stage-service';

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
  const alertDuration = useSignal(15);
  const alertError = useSignal<string | null>(null);
  const alertSuccess = useSignal(false);

  const handleTriggerAlert = async () => {
    if (!alertMessage.value.trim()) {
      const message = 'Digite a mensagem do alerta para disparar.';
      alertError.value = message;
      alertSuccess.value = false;
      toast.error(message);
      return;
    }
    if (!Number.isFinite(alertDuration.value) || alertDuration.value < 3 || alertDuration.value > 600) {
      const message = 'A duração do alerta deve estar entre 3 e 600 segundos.';
      alertError.value = message;
      alertSuccess.value = false;
      toast.error(message);
      return;
    }
    alertError.value = null;
    try {
      await stageService.triggerAlert({
        label: alertLabel.value,
        message: alertMessage.value.trim(),
        style: alertStyle.value,
        durationSeconds: alertDuration.value,
      });
      alertMessage.value = '';
      alertSuccess.value = true;
      toast.success('Alerta disparado no telão.');
      setTimeout(() => {
        alertSuccess.value = false;
      }, 2500);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Falha ao projetar alerta.';
      alertSuccess.value = false;
      alertError.value = message;
      toast.error('Falha ao projetar alerta', { description: message });
    }
  };

  const handleClearAlerts = async () => {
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
  };

  return (
    <Surface divided textSize="xs" className="flex flex-col">
      <div className="flex flex-col gap-3 pb-5">
        <p className="text-caption text-muted-foreground">
          Exibido para todos no telão
          {stageState.alertQueue.length > 0 ? ` (+${stageState.alertQueue.length} na fila)` : ''}.
        </p>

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
      </div>

      <div className="flex flex-col gap-3.5 pt-5">
        <Field label="Categoria / Rótulo">
          <Input
            value={alertLabel.value}
            onChange={event => {
              alertLabel.value = event.target.value;
            }}
            placeholder="Ex: BERÇÁRIO, ESTACIONAMENTO..."
          />
        </Field>

        <Field label="Mensagem de Alerta">
          <Input
            value={alertMessage.value}
            onChange={event => {
              alertMessage.value = event.target.value;
              if (alertError.value) alertError.value = null;
            }}
            placeholder="Ex: Pais do pequeno Davi, comparecer ao berçário"
          />
        </Field>

        {alertError.value && <p className="text-caption font-medium text-destructive-foreground">{alertError.value}</p>}
        {alertSuccess.value && (
          <p className="text-caption font-medium text-live-foreground">Alerta disparado no telão.</p>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4 pt-2">
          <div className="flex flex-col gap-1">
            <Label size="xs" tone="muted">
              Estilo
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {ALERT_STYLE_OPTIONS.map(styleOption => (
                <Button
                  key={styleOption.id}
                  size="sm"
                  variant={alertStyle.value === styleOption.id ? 'subtle' : 'secondary'}
                  onClick={() => {
                    alertStyle.value = styleOption.id;
                  }}
                >
                  {styleOption.label}
                </Button>
              ))}
            </div>
          </div>
          <div className="w-28 shrink-0">
            <Field label="Duração (seg)">
              <Input
                type="number"
                value={String(alertDuration.value)}
                onChange={event => {
                  alertDuration.value = Number(event.target.value) || 15;
                }}
              />
            </Field>
          </div>
        </div>

        <Surface border="top" padding="t-md" gap="sm" className="mt-1 flex flex-wrap items-center justify-between">
          <div className="flex flex-wrap gap-1">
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
          </div>
          <Button size="lg" className="shrink-0" onClick={() => void handleTriggerAlert()}>
            <Tv className="h-3.5 w-3.5" />
            <span>Projetar</span>
          </Button>
        </Surface>
      </div>
    </Surface>
  );
}
