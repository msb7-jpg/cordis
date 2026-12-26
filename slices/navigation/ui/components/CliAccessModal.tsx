/**
 * @module slices/navigation/ui/components/CliAccessModal
 * @description Modal de ativação opt-in da Linha de Comando (CLI) com botão de energia e prompts para agentes de IA.
 */

import { useSignal } from '@preact/signals-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, Copy, Lock, Power, RefreshCw, Terminal } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { AnimatedHeight } from '@ui/components/ui/motion/animated-height';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import { Switch } from '@ui/components/ui/switch';
import type { CliConfig } from '../../contracts/cli-contracts';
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

function CliPowerControlCard({
  isCliEnabled,
  isAutoStart,
  isPending,
  isError,
  onUpdate,
}: {
  isCliEnabled: boolean;
  isAutoStart: boolean;
  isPending: boolean;
  isError: boolean;
  onUpdate: (partial: Partial<CliConfig>) => void;
}) {
  return (
    <Surface tone="base" border="all" radius="xl" padding="md" gap="sm" textSize="xs" className="flex w-full flex-col">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col">
          <span className="font-medium text-foreground-secondary">Acesso da CLI</span>
          <span className="text-2xs text-muted-foreground">
            {isCliEnabled ? 'Ativa neste computador' : 'Desativada'}
          </span>
        </div>
        <Button
          size="icon-lg"
          variant={isCliEnabled ? 'positive' : 'secondary'}
          disabled={isPending}
          onClick={() => onUpdate({ enabled: !isCliEnabled })}
          aria-label={isCliEnabled ? 'Desligar CLI' : 'Ligar CLI'}
          title={isCliEnabled ? 'Desligar CLI' : 'Ligar CLI'}
        >
          <Power className="h-5 w-5" />
        </Button>
      </div>

      <Surface border="top" padding="t-sm" gap="lg" className="flex items-center justify-between">
        <span className="text-foreground-soft">Iniciar junto com o aplicativo (Startup)</span>
        <Switch
          checked={isAutoStart}
          disabled={isPending}
          aria-label="Iniciar CLI junto com o aplicativo"
          onCheckedChange={nextValue => onUpdate({ autoStart: nextValue })}
        />
      </Surface>

      <Surface border="top" padding="t-sm" gap="xs" className="flex flex-col">
        <span className="text-caption leading-relaxed text-muted-foreground">
          Permite que scripts ou um agente de IA controlem a projeção, criem automações e integrações com o OBS ou
          montem o roteiro do culto a partir de uma descrição.
        </span>
        <span className="flex items-center gap-1.5 pt-1 text-2xs text-muted-foreground">
          <Lock className="h-3 w-3 shrink-0" />
          <span>Os comandos só funcionam enquanto a janela do Cordis estiver aberta.</span>
        </span>
      </Surface>

      {isError && (
        <span className="text-caption text-destructive">
          Não foi possível salvar a configuração da CLI. Tente novamente.
        </span>
      )}
    </Surface>
  );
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
    mutationFn: (partial: Partial<CliConfig>) => cliService.updateConfig(partial),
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
  const isAutoStart = query.data?.config.autoStart ?? false;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" height="content" align="top" testId="cli-access-modal">
      <ModalHeader
        icon={<Terminal className="h-4 w-4" />}
        title="Linha de Comando (CLI)"
        onClose={onClose}
        closeTitle="Fechar Linha de Comando"
      />

      <ModalBody padding="lg">
        <AnimatedHeight>
          <div className="flex flex-col gap-4">
            {query.isLoading && (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-20 w-full" />
              </div>
            )}

            {query.isError && (
              <div className="flex items-center justify-between gap-3 text-xs text-destructive">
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
              <CliPowerControlCard
                isCliEnabled={isCliEnabled}
                isAutoStart={isAutoStart}
                isPending={toggleMutation.isPending}
                isError={toggleMutation.isError}
                onUpdate={partial => toggleMutation.mutate(partial)}
              />
            )}

            <Surface divided className="flex flex-col">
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
          </div>
        </AnimatedHeight>
      </ModalBody>
    </Modal>
  );
}
