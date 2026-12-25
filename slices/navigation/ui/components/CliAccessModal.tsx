/**
 * @module slices/navigation/ui/components/CliAccessModal
 * @description Modal de controle opt-in da Linha de Comando (CLI), status de displays e referência copiável.
 */

import { useSignal } from '@preact/signals-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, Copy, Lock, RefreshCw, Terminal } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import { Switch } from '@ui/components/ui/switch';
import type { CliAccessStatus } from '../../contracts/cli-contracts';
import { cliAccessStatusQueryOptions, cliKeys } from '../queries/cli-queries';
import { cliService } from '../services/cli-service';
import { CLI_COMMAND_GROUPS, type CliCommandGroup } from './cli-command-catalog';

/**
 * Propriedades do modal de Linha de Comando (CLI).
 */
interface CliAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function CliStatusPills({ status }: { status: CliAccessStatus }) {
  const { operator, projector, stage } = status.clientCounts;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant={operator > 0 ? 'positive' : 'default'} size="sm">
        Operador: {operator}
      </Badge>
      <Badge variant={projector > 0 ? 'positive' : 'warning'} size="sm">
        Telão: {projector}
      </Badge>
      <Badge variant={stage > 0 ? 'positive' : 'default'} size="sm">
        Palco: {stage}
      </Badge>
    </div>
  );
}

function CliCommandRow({
  group,
  isCliEnabled,
  copiedKey,
  onCopy,
}: {
  group: CliCommandGroup;
  isCliEnabled: boolean;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
}) {
  const commandKey = `cmd:${group.id}`;
  const promptKey = `prompt:${group.id}`;
  const isCommandCopied = copiedKey === commandKey;
  const isPromptCopied = copiedKey === promptKey;

  return (
    <div className={isCliEnabled ? 'flex flex-col gap-2 py-4 text-xs' : 'flex flex-col gap-2 py-4 text-xs opacity-70'}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-semibold text-foreground">{group.title}</span>
          <span className="text-caption text-muted-foreground">{group.description}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => onCopy(commandKey, group.commands)}>
            {isCommandCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{isCommandCopied ? 'Copiado' : 'Copiar'}</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onCopy(promptKey, group.agentPrompt)}>
            {isPromptCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{isPromptCopied ? 'Prompt copiado' : 'Prompt'}</span>
          </Button>
        </div>
      </div>

      <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-caption text-foreground-secondary">
        {group.commands}
      </pre>
    </div>
  );
}

/**
 * Renderiza o controle opt-in e a referência rápida da Linha de Comando (CLI) do Cordis.
 */
export function CliAccessModal({ isOpen, onClose }: CliAccessModalProps) {
  const queryClient = useQueryClient();
  const copiedKey = useSignal<string | null>(null);
  const query = useQuery(cliAccessStatusQueryOptions(isOpen));

  const toggleMutation = useMutation({
    mutationFn: (enabled: boolean) => cliService.updateConfig({ enabled }),
    onSuccess: updatedStatus => {
      queryClient.setQueryData(cliKeys.status(), updatedStatus);
    },
  });

  const handleCopy = (key: string, text: string) => {
    void navigator.clipboard.writeText(text).then(() => {
      copiedKey.value = key;
      setTimeout(() => {
        if (copiedKey.value === key) {
          copiedKey.value = null;
        }
      }, 2000);
    });
  };

  const isCliEnabled = query.data?.config.enabled ?? false;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" testId="cli-access-modal">
      <ModalHeader
        icon={<Terminal className="h-4 w-4" />}
        title="Linha de Comando (CLI)"
        onClose={onClose}
        closeTitle="Fechar Linha de Comando"
      />

      <ModalBody padding="lg">
        <Surface divided className="flex flex-col">
          {query.isLoading && (
            <div className="flex flex-col gap-3 pb-4">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-72" />
              <Skeleton className="h-6 w-64" />
            </div>
          )}

          {query.isError && (
            <div className="flex items-center justify-between gap-3 pb-4 text-xs text-destructive">
              <span className="flex min-w-0 items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="truncate">Falha ao carregar o status da CLI.</span>
              </span>
              <Button variant="secondary" size="sm" onClick={() => void query.refetch()}>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Tentar novamente</span>
              </Button>
            </div>
          )}

          {query.data && (
            <div className="flex flex-col gap-3 pb-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-ui font-medium text-foreground">Permitir CLI</span>
                  <span className="text-caption text-muted-foreground">
                    {isCliEnabled
                      ? 'Ativa apenas neste computador (127.0.0.1).'
                      : 'Desativada por padrão. Ative para aceitar comandos via terminal.'}
                  </span>
                </div>
                <Switch
                  checked={isCliEnabled}
                  disabled={toggleMutation.isPending}
                  aria-label="Permitir CLI"
                  onCheckedChange={nextEnabled => toggleMutation.mutate(nextEnabled)}
                />
              </div>

              <div className="flex items-center gap-2 text-caption text-muted-foreground">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>Comandos de alteração da CLI exigem que a janela do operador esteja aberta.</span>
              </div>

              <CliStatusPills status={query.data} />

              {toggleMutation.isError && (
                <span className="text-caption text-destructive">
                  Não foi possível salvar a configuração da CLI. Tente novamente.
                </span>
              )}
            </div>
          )}

          {CLI_COMMAND_GROUPS.map(group => (
            <CliCommandRow
              key={group.id}
              group={group}
              isCliEnabled={isCliEnabled}
              copiedKey={copiedKey.value}
              onCopy={handleCopy}
            />
          ))}
        </Surface>
      </ModalBody>
    </Modal>
  );
}
