/**
 * @module slices/navigation/ui/components/CliAccessModal
 * @description Modal de ativação opt-in da Linha de Comando (CLI) e prompts prontos para agentes de IA.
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

function CliCommandRow({
  group,
  isCliEnabled,
  isCopied,
  onCopyPrompt,
}: {
  group: CliCommandGroup;
  isCliEnabled: boolean;
  isCopied: boolean;
  onCopyPrompt: (group: CliCommandGroup) => void;
}) {
  return (
    <div className={isCliEnabled ? 'flex flex-col gap-2 py-4 text-xs' : 'flex flex-col gap-2 py-4 text-xs opacity-70'}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-semibold text-foreground">{group.title}</span>
          <span className="text-caption text-muted-foreground">{group.description}</span>
        </div>
        <Button variant="secondary" size="sm" className="shrink-0" onClick={() => onCopyPrompt(group)}>
          {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{isCopied ? 'Copiado' : 'Copiar prompt'}</span>
        </Button>
      </div>

      <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-caption text-foreground-secondary">
        {group.commands}
      </pre>
    </div>
  );
}

/**
 * Renderiza o controle opt-in e os prompts da Linha de Comando (CLI) do Cordis.
 */
export function CliAccessModal({ isOpen, onClose }: CliAccessModalProps) {
  const queryClient = useQueryClient();
  const copiedGroupId = useSignal<string | null>(null);
  const query = useQuery(cliAccessStatusQueryOptions(isOpen));

  const toggleMutation = useMutation({
    mutationFn: (enabled: boolean) => cliService.updateConfig({ enabled }),
    onSuccess: updatedStatus => {
      queryClient.setQueryData(cliKeys.status(), updatedStatus);
    },
  });

  const handleCopyPrompt = (group: CliCommandGroup) => {
    void navigator.clipboard.writeText(group.agentPrompt).then(() => {
      copiedGroupId.value = group.id;
      setTimeout(() => {
        if (copiedGroupId.value === group.id) {
          copiedGroupId.value = null;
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
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-64" />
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
                <div className="flex min-w-0 items-center gap-2">
                  <span className="text-ui font-medium text-foreground">Permitir CLI</span>
                  <Badge variant={isCliEnabled ? 'positive' : 'default'} size="xs">
                    {isCliEnabled ? 'Ativa' : 'Desativada'}
                  </Badge>
                </div>
                <Switch
                  checked={isCliEnabled}
                  disabled={toggleMutation.isPending}
                  aria-label="Permitir CLI"
                  onCheckedChange={nextEnabled => toggleMutation.mutate(nextEnabled)}
                />
              </div>

              <span className="text-caption leading-relaxed text-muted-foreground">
                Permite que scripts ou um agente de IA controlem a projeção, criem automações e integrações com o OBS ou
                montem o roteiro do culto a partir de uma descrição.
              </span>

              <div className="flex items-center gap-2 text-caption text-muted-foreground">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>Os comandos só funcionam enquanto a janela do Cordis estiver aberta.</span>
              </div>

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
              isCopied={copiedGroupId.value === group.id}
              onCopyPrompt={handleCopyPrompt}
            />
          ))}
        </Surface>
      </ModalBody>
    </Modal>
  );
}
