/**
 * @module slices/automation/ui/components/ObsConnectionModal
 * @description Diálogo para configurar, testar e reconectar ao servidor OBS Studio WebSocket.
 */

import { useSignal } from '@preact/signals-react';
import { AlertCircle, CheckCircle2, Plug, RefreshCw, Video } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import { Checkbox } from '@ui/components/ui/checkbox';
import { Input } from '@ui/components/ui/input';
import { Field, Label } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { Surface } from '@ui/components/ui/surface';
import type { ObsConnectionConfig } from '../../contracts/automation-contracts';
import { automationService, type ObsStatusPayload } from '../services/automation-service';

/** Propriedades do modal de configuração de conexão OBS Studio. */
interface ObsConnectionModalProps {
  isOpen: boolean;
  initialConfig: ObsConnectionConfig;
  status: ObsStatusPayload;
  onClose: () => void;
  onSaveConfig: (nextConfig: ObsConnectionConfig) => Promise<void>;
}

interface ObsFeedbackState {
  type: 'success' | 'error';
  text: string;
}

function formatObsStatusDescription(status: ObsStatusPayload): string {
  const endpoint = `${status.host}:${status.port}`;
  if (status.connected) {
    const versionSuffix = status.version ? ` (v${status.version})` : '';
    return `Conectado em ${endpoint}${versionSuffix}`;
  }
  const errorSuffix = status.lastError ? ` · ${status.lastError}` : '';
  return `Desconectado (${endpoint})${errorSuffix}`;
}

function ObsFeedbackBanner({ feedback }: { feedback: ObsFeedbackState }) {
  const isError = feedback.type === 'error';
  return (
    <Surface
      tone={isError ? 'destructive' : 'positive'}
      border={isError ? 'destructive' : 'positive'}
      radius="lg"
      padding="bar-sm"
      gap="sm"
      textSize="caption"
      className="flex items-center"
    >
      {isError ? <AlertCircle className="h-3.5 w-3.5 shrink-0" /> : <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
      <span>{feedback.text}</span>
    </Surface>
  );
}

function ObsConnectionFormBody({
  initialConfig,
  status,
  onClose,
  onSaveConfig,
}: Omit<ObsConnectionModalProps, 'isOpen'>) {
  const host = useSignal(initialConfig.host);
  const port = useSignal(String(initialConfig.port));
  const password = useSignal(initialConfig.password ?? '');
  const autoReconnect = useSignal(initialConfig.autoReconnect);
  const isTesting = useSignal(false);
  const isSaving = useSignal(false);
  const feedback = useSignal<ObsFeedbackState | null>(null);

  const buildConfig = (): ObsConnectionConfig => ({
    host: host.value.trim() || 'localhost',
    port: Math.max(1, Math.min(65535, Number.parseInt(port.value, 10) || 4455)),
    password: password.value || undefined,
    autoReconnect: autoReconnect.value,
  });

  const handleTest = async () => {
    isTesting.value = true;
    feedback.value = null;
    try {
      const result = await automationService.testObsConnection(buildConfig());
      feedback.value = result.ok
        ? { type: 'success', text: `Conectado com sucesso (OBS ${result.version ?? '5.x'}).` }
        : { type: 'error', text: result.error ?? 'Não foi possível conectar ao OBS Studio.' };
    } catch (error: unknown) {
      feedback.value = { type: 'error', text: error instanceof Error ? error.message : 'Erro ao testar conexão.' };
    } finally {
      isTesting.value = false;
    }
  };

  const handleSave = async () => {
    isSaving.value = true;
    feedback.value = null;
    try {
      await onSaveConfig(buildConfig());
      onClose();
    } catch (error: unknown) {
      feedback.value = { type: 'error', text: error instanceof Error ? error.message : 'Erro ao salvar configuração.' };
    } finally {
      isSaving.value = false;
    }
  };

  return (
    <>
      <ModalHeader
        icon={<Video className="h-4 w-4" strokeWidth={1.75} />}
        title="Conexão OBS Studio"
        description={formatObsStatusDescription(status)}
        onClose={onClose}
      />

      <ModalBody padding="md">
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <Field label="Endereço (Host)">
                <Input
                  value={host.value}
                  onChange={event => {
                    host.value = event.target.value;
                  }}
                  placeholder="localhost"
                  data-testid="obs-host-input"
                />
              </Field>
            </div>
            <Field label="Porta">
              <Input
                type="number"
                value={port.value}
                onChange={event => {
                  port.value = event.target.value;
                }}
                placeholder="4455"
                data-testid="obs-port-input"
              />
            </Field>
          </div>

          <Field
            label="Senha do WebSocket (opcional)"
            hint="No OBS: Ferramentas → Configurações do servidor WebSocket."
          >
            <Input
              type="password"
              value={password.value}
              onChange={event => {
                password.value = event.target.value;
              }}
              placeholder="Deixe vazio se sem senha"
            />
          </Field>

          <div className="flex items-center gap-2 pt-1">
            <Checkbox
              id="obs-auto-reconnect"
              checked={autoReconnect.value}
              onChange={event => {
                autoReconnect.value = event.target.checked;
              }}
            />
            <Label htmlFor="obs-auto-reconnect">Reconectar automaticamente em segundo plano</Label>
          </div>

          {feedback.value && <ObsFeedbackBanner feedback={feedback.value} />}
        </div>
      </ModalBody>

      <ModalFooter>
        <Button variant="outline" size="sm" disabled={isTesting.value} onClick={() => void handleTest()}>
          <Plug className="h-3.5 w-3.5" />
          <span>{isTesting.value ? 'Testando...' : 'Testar Conexão'}</span>
        </Button>
        <StatefulButton
          variant="default"
          size="sm"
          status={isSaving.value ? 'pending' : 'idle'}
          pendingLabel="Salvando..."
          onClick={() => void handleSave()}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Salvar e Reconectar</span>
        </StatefulButton>
      </ModalFooter>
    </>
  );
}

/**
 * Modal de configuração e teste da integração com OBS Studio WebSocket v5.
 *
 * @param props - Estado de abertura, configuração inicial, status e callback de persistência.
 * @returns Modal de conexão OBS.
 */
export function ObsConnectionModal(props: ObsConnectionModalProps) {
  return (
    <Modal isOpen={props.isOpen} onClose={props.onClose} size="sm" testId="obs-connection-modal">
      <ObsConnectionFormBody
        key={`${props.initialConfig.host}:${props.initialConfig.port}:${props.isOpen}`}
        initialConfig={props.initialConfig}
        status={props.status}
        onClose={props.onClose}
        onSaveConfig={props.onSaveConfig}
      />
    </Modal>
  );
}
