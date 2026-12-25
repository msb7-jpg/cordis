/**
 * @module slices/navigation/ui/components/cli-command-catalog
 * @description Catálogo estático de comandos copiáveis e prompts para a tela Linha de Comando (CLI).
 */

/**
 * Entrada de referência rápida exibida no modal de Linha de Comando (CLI).
 */
export interface CliCommandGroup {
  id: string;
  title: string;
  description: string;
  commands: string;
  agentPrompt: string;
}

/**
 * Grupos de comandos organizados por fluxo operacional (migrados de AgentSkillsModal).
 */
export const CLI_COMMAND_GROUPS: readonly CliCommandGroup[] = [
  {
    id: 'projection',
    title: 'Controle de Projeção',
    description: 'Navega slides, limpa o telão ou alterna Blackout para scripts locais e atalhos.',
    commands: 'cordis next\ncordis prev\ncordis clear\ncordis blackout',
    agentPrompt:
      'Controle a projeção ativa do Cordis pelo terminal usando `cordis next`, `cordis prev`, `cordis clear` e `cordis blackout`. Use `--json` para validar o estado retornado pela FSM.',
  },
  {
    id: 'liturgy',
    title: 'Roteiro & Acervo Offline',
    description: 'Pesquisa músicas e versículos offline e adiciona notas rápidas ao roteiro ativo.',
    commands:
      'cordis song search "Graça"\ncordis bible search "amor"\ncordis liturgy add-note "Aviso: Culto Jovem às 19h"',
    agentPrompt:
      'Monte o roteiro do culto usando o CLI do Cordis: pesquise músicas (`cordis song search <termo>`), busque versículos (`cordis bible search <termo>`) e adicione notas (`cordis liturgy add-note "<texto>"`). Ao final, confirme com `cordis liturgy show --json`.',
  },
  {
    id: 'automation',
    title: 'Automações OBS & Logs',
    description: 'Lista fluxos configurados, dispara testes de execução e inspeciona logs recentes.',
    commands: 'cordis automation list --json\ncordis automation run <flowId> --json\ncordis automation logs --json',
    agentPrompt:
      'Use o CLI do Cordis para listar fluxos de automação (`cordis automation list --json`), executar um teste (`cordis automation run <flowId> --json`) e validar os logs (`cordis automation logs --json`).',
  },
  {
    id: 'diagnostics',
    title: 'Status & Diagnóstico',
    description: 'Consulta telemetria em modo somente leitura mesmo quando a CLI está desativada.',
    commands: 'cordis status\ncordis status --json',
    agentPrompt:
      'Consulte a telemetria atual do Cordis com `cordis status --json` para conferir modo ativo, clientes conectados e se a CLI está habilitada.',
  },
];
