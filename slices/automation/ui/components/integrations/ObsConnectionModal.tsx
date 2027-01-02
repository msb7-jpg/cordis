/**
 * @module slices/automation/ui/components/ObsConnectionModal
 * @description Diálogo para configurar, testar e reconectar ao servidor OBS Studio WebSocket.
 */

import { useSignal } from '@preact/signals-react';
import { Plug, RefreshCw, Trash2, Video } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import { Checkbox } from '@ui/components/ui/checkbox';
import { Input } from '@ui/components/ui/input';
import { Field, Label } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import type { ObsConnectionConfig } from '../../../contracts/automation-contracts';
import { automationService, type ObsStatusPayload } from '../../services/automation-service';
import { ConnectionFeedbackBanner, type ConnectionFeedbackBannerProps } from './ConnectionFeedbackBanner';

/** Propriedades do modal de configuração de conexão OBS Studio. */
interface ObsConnectionModalProps {
  isOpen: boolean;
  initialConfig: ObsConnectionConfig;
  status: ObsStatusPayload;
  onClose: () => void;
  onSaveConfig: (nextConfig: ObsConnectionConfig) => Promise<void>;
}

function ObsConnectionFormBody({ initialConfig, onClose, onSaveConfig }: Omit<ObsConnectionModalProps, 'isOpen'>) {
  const host = useSignal(initialConfig.host);
  const port = useSignal(String(initialConfig.port));
  const password = useSignal(initialConfig.password ?? '');
  const autoReconnect = useSignal(initialConfig.autoReconnect);
  const isTesting = useSignal(false);
  const isSaving = useSignal(false);
  const feedback = useSignal<ConnectionFeedbackBannerProps['feedback'] | null>(null);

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
      if (result.ok) {
        const parts = [`OBS ${result.version ?? '5.x'}`];
        if (result.sceneCount !== undefined) parts.push(`${result.sceneCount} cena(s)`);
        feedback.value = { type: 'success', text: `Conectado (${parts.join(' · ')}).` };
      } else {
        feedback.value = { type: 'error', text: result.error ?? 'Não foi possível conectar ao OBS Studio.' };
      }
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

  const handleClear = async () => {
    isSaving.value = true;
    feedback.value = null;
    try {
      host.value = 'localhost';
      port.value = '4455';
      password.value = '';
      autoReconnect.value = false;
      await onSaveConfig({ host: 'localhost', port: 4455, password: undefined, autoReconnect: false });
      onClose();
    } catch (error: unknown) {
      feedback.value = {
        type: 'error',
        text: error instanceof Error ? error.message : 'Erro ao remover configuração.',
      };
    } finally {
      isSaving.value = false;
    }
  };

  return (
    <>
      <ModalHeader icon={<Video className="h-4 w-4" />} title="Conexão OBS Studio" onClose={onClose} />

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

          {feedback.value && <ConnectionFeedbackBanner feedback={feedback.value} />}
        </div>
      </ModalBody>

      <ModalFooter className="justify-between">
        <Button
          variant="ghost"
          size="sm"
          disabled={isSaving.value || isTesting.value}
          onClick={() => void handleClear()}
          title="Restaurar e desativar reconexão automática do OBS"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Limpar</span>
        </Button>
        <div className="flex items-center gap-2">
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
        </div>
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
