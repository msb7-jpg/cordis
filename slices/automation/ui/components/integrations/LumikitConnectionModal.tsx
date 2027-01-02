/**
 * @module slices/automation/ui/components/LumikitConnectionModal
 * @description Diálogo para configurar, testar e reconectar ao WebRemote HTTP do Lumikit SHOW.
 */

import { useSignal } from '@preact/signals-react';
import { Lightbulb, Plug, RefreshCw, Trash2 } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import type { LumikitConnectionConfig } from '../../../contracts/automation-contracts';
import { automationService, type LumikitStatusPayload } from '../../services/automation-service';
import { ConnectionFeedbackBanner, type ConnectionFeedbackBannerProps } from './ConnectionFeedbackBanner';

/** Propriedades do modal de configuração de conexão Lumikit SHOW. */
interface LumikitConnectionModalProps {
  isOpen: boolean;
  initialConfig: LumikitConnectionConfig;
  status: LumikitStatusPayload;
  onClose: () => void;
  onSaveConfig: (nextConfig: LumikitConnectionConfig) => Promise<void>;
}

function LumikitConnectionFormBody({
  initialConfig,
  onClose,
  onSaveConfig,
}: Omit<LumikitConnectionModalProps, 'isOpen'>) {
  const host = useSignal(initialConfig.host);
  const port = useSignal(String(initialConfig.port));
  const isTesting = useSignal(false);
  const isSaving = useSignal(false);
  const feedback = useSignal<ConnectionFeedbackBannerProps['feedback'] | null>(null);

  const buildConfig = (): LumikitConnectionConfig | null => {
    const parsedPort = Number.parseInt(port.value, 10);
    if (Number.isNaN(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
      feedback.value = { type: 'error', text: 'Informe uma porta válida entre 1 e 65535.' };
      return null;
    }
    return {
      host: host.value.trim() || 'localhost',
      port: parsedPort,
    };
  };

  const handleTest = async () => {
    const config = buildConfig();
    if (!config) return;
    isTesting.value = true;
    feedback.value = null;
    try {
      const result = await automationService.testLumikitConnection(config);
      if (result.ok) {
        const parts = ['Conectado ao Lumikit'];
        if (result.showName?.trim()) parts.push(`Show: ${result.showName.trim()}`);
        if (result.sceneCount !== undefined) {
          const named = result.namedSceneCount ?? 0;
          parts.push(
            named > 0 ? `${named}/${result.sceneCount} cenas nomeadas` : `${result.sceneCount} slots na página 1`,
          );
        }
        if (result.blackout !== undefined) parts.push(result.blackout ? 'Blackout ativo' : 'Blackout inativo');
        if (result.locked) parts.push('bloqueado por senha');
        feedback.value = { type: 'success', text: `${parts.join(' · ')}.` };
      } else {
        feedback.value = { type: 'error', text: result.error ?? 'Não foi possível conectar ao Lumikit SHOW.' };
      }
    } catch (error: unknown) {
      feedback.value = { type: 'error', text: error instanceof Error ? error.message : 'Erro ao testar conexão.' };
    } finally {
      isTesting.value = false;
    }
  };

  const handleSave = async () => {
    const config = buildConfig();
    if (!config) return;
    isSaving.value = true;
    feedback.value = null;
    try {
      await onSaveConfig(config);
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
      port.value = '5000';
      await onSaveConfig({ host: 'localhost', port: 5000 });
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
      <ModalHeader icon={<Lightbulb className="h-4 w-4" />} title="Conexão Lumikit SHOW" onClose={onClose} />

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
                  placeholder="192.168.1.12"
                  data-testid="lumikit-host-input"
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
                placeholder="5000"
                data-testid="lumikit-port-input"
              />
            </Field>
          </div>

          <Field
            label="Como ativar no Lumikit"
            hint="No Lumikit SHOW: Opções → Opções Gerais → ative o Web Remote e informe aqui a porta configurada."
          >
            <div className="sr-only" />
          </Field>

          {feedback.value && <ConnectionFeedbackBanner feedback={feedback.value} />}
        </div>
      </ModalBody>

      <ModalFooter className="justify-between">
        <Button
          variant="ghost"
          size="sm"
          disabled={isSaving.value || isTesting.value}
          onClick={() => void handleClear()}
          title="Restaurar configuração padrão do Lumikit"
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
            <span>Salvar e Conectar</span>
          </StatefulButton>
        </div>
      </ModalFooter>
    </>
  );
}

/** Modal de configuração e teste da integração HTTP com o Lumikit SHOW WebRemote. */
export function LumikitConnectionModal(props: LumikitConnectionModalProps) {
  return (
    <Modal isOpen={props.isOpen} onClose={props.onClose} size="sm" testId="lumikit-connection-modal">
      <LumikitConnectionFormBody
        key={`${props.initialConfig.host}:${props.initialConfig.port}:${props.isOpen}`}
        initialConfig={props.initialConfig}
        status={props.status}
        onClose={props.onClose}
        onSaveConfig={props.onSaveConfig}
      />
    </Modal>
  );
}
