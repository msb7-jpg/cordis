/**
 * @module slices/stage/ui/components/AlertsTabPanel
 * @description Aba de disparo e gerenciamento de Alertas Lower Third no telão e broadcast.
 */

import { useSignal } from '@preact/signals-react';
import { Bell, Trash2, CheckCircle2, Play } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Badge } from '@ui/components/ui/badge';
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
              <p className="truncate text-xs font-medium text-zinc-100">{stageState.activeAlert.message}</p>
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
          value={alertLabel.value}
          onChange={event => {
            alertLabel.value = event.target.value;
          }}
          placeholder="Ex: BERÇÁRIO, ESTACIONAMENTO..."
        />

        <label className="text-zinc-400">Mensagem de Alerta</label>
        <Input
          value={alertMessage.value}
          onChange={event => {
            alertMessage.value = event.target.value;
            if (alertError.value) alertError.value = null;
          }}
          placeholder="Ex: Pais do pequeno Davi, comparecer ao berçário"
          className={alertError.value ? 'border-rose-500/80 focus-visible:ring-rose-500/40' : undefined}
        />
        {alertError.value && <p className="text-[11px] font-medium text-rose-400">{alertError.value}</p>}
        {alertSuccess.value && <p className="text-[11px] font-medium text-emerald-400">Alerta disparado no telão.</p>}

        <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
          <div>
            <label className="mb-1 block text-zinc-400">Estilo</label>
            <div className="flex flex-wrap gap-1.5">
              {ALERT_STYLE_OPTIONS.map(styleOption => (
                <Button
                  key={styleOption.id}
                  size="sm"
                  variant={alertStyle.value === styleOption.id ? 'activeInfo' : 'secondary'}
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
            <label className="mb-1 block text-zinc-400">Duração (seg)</label>
            <Input
              type="number"
              value={String(alertDuration.value)}
              onChange={event => {
                alertDuration.value = Number(event.target.value) || 15;
              }}
            />
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-3">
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
          <Button className="shrink-0 whitespace-nowrap px-4" onClick={() => void handleTriggerAlert()}>
            <Play className="h-3.5 w-3.5" />
            <span>Projetar</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
