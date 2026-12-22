/**
 * @module slices/stage/ui/components/AlertsTabPanel
 * @description Aba de disparo e gerenciamento de Alertas Lower Third no telão e broadcast.
 */

import { useSignal } from '@preact/signals-react';
import { Bell, Trash2, CheckCircle2, Play } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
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
      alertError.value = 'Digite a mensagem do alerta para disparar.';
      alertSuccess.value = false;
      return;
    }
    if (!Number.isFinite(alertDuration.value) || alertDuration.value < 3 || alertDuration.value > 600) {
      alertError.value = 'A duração do alerta deve estar entre 3 e 600 segundos.';
      alertSuccess.value = false;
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
      setTimeout(() => {
        alertSuccess.value = false;
      }, 2500);
    } catch (error) {
      alertSuccess.value = false;
      alertError.value = error instanceof Error ? error.message : 'Falha ao projetar alerta.';
    }
  };

  return (
    <Surface tone="base" border="all" radius="xl" padding="md" gap="md" textSize="xs" className="flex flex-col">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold uppercase tracking-wider text-foreground-soft">
          <Bell className="h-3.5 w-3.5" />
          <span>Alertas & Lower Thirds</span>
        </div>
        {stageState.activeAlert ? (
          <Badge variant="positive">
            VISÍVEL NO TELÃO
            {stageState.alertQueue.length > 0 ? ` (+${stageState.alertQueue.length})` : ''}
          </Badge>
        ) : (
          <Badge variant="default">INATIVO</Badge>
        )}
      </div>

      {stageState.activeAlert && (
        <Surface
          tone="positive"
          border="positive"
          radius="lg"
          padding="x-md"
          gap="md"
          className="flex items-center justify-between"
        >
          <div className="flex min-w-0 items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-live-foreground" />
            <div className="min-w-0">
              <p className="font-mono text-2xs uppercase tracking-wider text-live-soft">
                {stageState.activeAlert.label}
              </p>
              <p className="truncate text-xs font-medium text-foreground">{stageState.activeAlert.message}</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => void stageService.dismissAlert(true)}
            title="Ocultar alerta imediatamente"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Limpar</span>
          </Button>
        </Surface>
      )}

      <div className="flex flex-col gap-2">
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

        <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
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

        <Surface border="top" padding="t-md" gap="sm" className="mt-2 flex flex-wrap items-center justify-between">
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
            <Play className="h-3.5 w-3.5" />
            <span>Projetar</span>
          </Button>
        </Surface>
      </div>
    </Surface>
  );
}
