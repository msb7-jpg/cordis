/**
 * @module slices/navigation/ui/components/CliAccessModal
 * @description Modal de ativação opt-in da Linha de Comando (CLI) com botão de energia e prompts para agentes de IA.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Lock, Power, Terminal } from '@ui/components/ui/icons';
import { RefreshButton } from '@ui/components/ui/refresh-button';
import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { AnimatedHeight } from '@ui/components/ui/motion/animated-height';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import { Switch } from '@ui/components/ui/switch';
import type { CliConfig } from '../../../contracts/cli-contracts';
import { cliAccessStatusQueryOptions, cliKeys } from '../../queries/cli-queries';
import { cliService } from '../../services/cli-service';
import { CLI_COMMAND_GROUPS } from '../../utils/cli-command-catalog';
import { CliCommandRow } from './CliCommandRow';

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
    <Surface tone="well" radius="xl" padding="md" gap="md" textSize="xs" className="flex w-full flex-col">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col">
          <span className="font-medium text-foreground-secondary">Acesso da CLI</span>
          <span className="text-2xs text-muted-foreground">
            {isCliEnabled ? 'Ativa neste computador' : 'Desativada'}
          </span>
        </div>
        <Button
          size="icon-lg"
          variant={isCliEnabled ? 'positive' : 'ghost'}
          disabled={isPending}
          onClick={() => onUpdate({ enabled: !isCliEnabled })}
          aria-label={isCliEnabled ? 'Desligar CLI' : 'Ligar CLI'}
          title={isCliEnabled ? 'Desligar CLI' : 'Ligar CLI'}
        >
          <Power className="h-5 w-5" />
        </Button>
      </div>

      <div className="flex items-center justify-between gap-4">
        <span className="text-foreground-soft">Iniciar junto com o aplicativo (Startup)</span>
        <Switch
          checked={isAutoStart}
          disabled={isPending}
          aria-label="Iniciar CLI junto com o aplicativo"
          onCheckedChange={nextValue => onUpdate({ autoStart: nextValue })}
        />
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-caption leading-relaxed text-muted-foreground">
          Permite que scripts ou um agente de IA controlem a projeção, criem automações e integrações com o OBS ou
          montem o roteiro do culto a partir de uma descrição.
        </span>
        <span className="flex items-center gap-1.5 pt-0.5 text-2xs text-subtle-foreground">
          <Lock className="h-3 w-3 shrink-0" />
          <span>Os comandos só funcionam enquanto a janela do Cordis estiver aberta.</span>
        </span>
      </div>

      {isError && (
        <span className="text-caption text-destructive">
          Não foi possível salvar a configuração da CLI. Tente novamente.
        </span>
      )}
    </Surface>
  );
}

/**
 * Renderiza o controle opt-in e os prompts da Linha de Comando (CLI) do Cordis.
 */
export function CliAccessModal({ isOpen, onClose }: CliAccessModalProps) {
  const queryClient = useQueryClient();
  const query = useQuery(cliAccessStatusQueryOptions(isOpen));

  const toggleMutation = useMutation({
    mutationFn: (partial: Partial<CliConfig>) => cliService.updateConfig(partial),
    onSuccess: updatedStatus => {
      queryClient.setQueryData(cliKeys.status(), updatedStatus);
    },
  });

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
                <RefreshButton
                  variant="secondary"
                  size="sm"
                  isLoading={query.isFetching}
                  onClick={() => void query.refetch()}
                >
                  <span>Tentar novamente</span>
                </RefreshButton>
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

            <div className="flex flex-col gap-3">
              {CLI_COMMAND_GROUPS.map(group => (
                <CliCommandRow key={group.id} group={group} isCliEnabled={isCliEnabled} />
              ))}
            </div>
          </div>
        </AnimatedHeight>
      </ModalBody>
    </Modal>
  );
}
