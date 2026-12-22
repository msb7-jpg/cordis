/**
 * @module slices/navigation/ui/components/AgentSkillsModal
 * @description Modal com prompts copiáveis ("skills") e exemplos do CLI headless do Cordis para agentes.
 */

import { useSignal } from '@preact/signals-react';
import { Check, Copy, Keyboard } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { Surface } from '@ui/components/ui/surface';

/**
 * Propriedades do modal de Skills & CLI para Agentes.
 */
interface AgentSkillsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface AgentSkillTemplate {
  id: string;
  title: string;
  description: string;
  commands: string;
  paths: string;
  prompt: string;
}

const AGENT_SKILLS: readonly AgentSkillTemplate[] = [
  {
    id: 'obs-automation',
    title: 'Criar/Testar Automação OBS',
    description: 'Lista fluxos DAG configurados, dispara um teste de execução e verifica o resultado no histórico.',
    commands: 'lumen automation list --json\nlumen automation run <flowId> --json\nlumen automation logs --json',
    paths: 'new-holyrics/apps/daemon/src/cli/automation-commands.ts • data/automation.json',
    prompt:
      'Use o CLI do Cordis para listar os fluxos de automação (`lumen automation list --json`), executar um teste do fluxo desejado (`lumen automation run <flowId> --json`) e validar os logs retornados (`lumen automation logs --json`). Se precisar ajustar o grafo, confira `data/automation.json`.',
  },
  {
    id: 'inspect-logs',
    title: 'Inspecionar Logs de Execução',
    description: 'Consulta o histórico recente e exibe entrada, saída e erro de um nó específico.',
    commands: 'lumen automation logs --json\nlumen automation node <flowId> <nodeId> --json',
    paths: 'new-holyrics/slices/automation/daemon/dag-runner.ts • apps/daemon/src/cli/automation-commands.ts',
    prompt:
      'Investigue a última execução com falha usando `lumen automation logs --json` e inspecione os detalhes de I/O do nó com `lumen automation node <flowId> <nodeId> --json`. Resuma a causa raiz e sugira o ajuste no fluxo.',
  },
  {
    id: 'build-liturgy',
    title: 'Montar Roteiro do Culto',
    description: 'Busca hinos e passagens bíblicas offline e adiciona notas rápidas ao roteiro ativo.',
    commands:
      'lumen song search "Graça"\nlumen bible search "amor"\nlumen liturgy add-note "Aviso: Culto Jovem às 19h"',
    paths: 'new-holyrics/apps/daemon/src/cli/content-commands.ts • data/culto.json',
    prompt:
      'Monte o roteiro do culto usando o CLI do Cordis: pesquise músicas (`lumen song search <termo>`), busque versículos (`lumen bible search <termo>`) e adicione notas ao roteiro (`lumen liturgy add-note "<texto>"`). Ao final, confirme o resultado com `lumen liturgy show --json`.',
  },
  {
    id: 'terminal-projection',
    title: 'Controle de Projeção via Terminal',
    description: 'Navega slides, limpa o telão ou alterna Blackout rapidamente para scripts e Stream Deck.',
    commands: 'lumen next\nlumen prev\nlumen clear\nlumen blackout',
    paths: 'new-holyrics/apps/daemon/src/cli/projection-commands.ts',
    prompt:
      'Controle a projeção ativa do Cordis pelo terminal usando `lumen next`, `lumen prev`, `lumen clear` e `lumen blackout`. Use `--json` em automações para validar o estado retornado pela FSM.',
  },
];

/**
 * Renderiza o modal de referência rápida com prompts e comandos do CLI do Cordis para agentes.
 */
export function AgentSkillsModal({ isOpen, onClose }: AgentSkillsModalProps) {
  const copiedSkillId = useSignal<string | null>(null);

  const handleCopyPrompt = async (skill: AgentSkillTemplate) => {
    await navigator.clipboard.writeText(skill.prompt);
    copiedSkillId.value = skill.id;
    setTimeout(() => {
      if (copiedSkillId.value === skill.id) {
        copiedSkillId.value = null;
      }
    }, 2000);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" testId="agent-skills-modal">
      <ModalHeader
        icon={<Keyboard className="h-4 w-4" strokeWidth={1.75} />}
        title="Skills & CLI para Agentes"
        onClose={onClose}
        closeTitle="Fechar Skills & CLI"
      />

      <ModalBody padding="lg">
        <Surface divided className="flex flex-col">
          {AGENT_SKILLS.map(skill => {
            const isCopied = copiedSkillId.value === skill.id;
            return (
              <div key={skill.id} className="flex flex-col gap-2 py-3.5 text-xs first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-semibold text-foreground">{skill.title}</span>
                    <span className="text-caption text-muted-foreground">{skill.description}</span>
                  </div>
                  <Button
                    variant="secondary"
                    size="xs"
                    className="shrink-0"
                    onClick={() => void handleCopyPrompt(skill)}
                  >
                    {isCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{isCopied ? 'Copiado' : 'Copiar Prompt'}</span>
                  </Button>
                </div>

                <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-caption text-foreground-secondary">
                  {skill.commands}
                </pre>

                <span className="font-mono text-caption text-muted-foreground">{skill.paths}</span>
              </div>
            );
          })}
        </Surface>
      </ModalBody>
    </Modal>
  );
}
