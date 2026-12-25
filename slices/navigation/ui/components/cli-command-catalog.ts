/**
 * @module slices/navigation/ui/components/cli-command-catalog
 * @description Catálogo estático de prompts e exemplos de comandos para a tela Linha de Comando (CLI).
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
 * Grupos de fluxos com prompts prontos para agentes de IA e referência de comandos da CLI.
 */
export const CLI_COMMAND_GROUPS: readonly CliCommandGroup[] = [
  {
    id: 'liturgy',
    title: 'Montar roteiro do culto',
    description: 'Cole uma descrição do culto e peça ao agente para buscar músicas, versículos e montar o roteiro.',
    commands:
      'cordis song search "Graça"\ncordis bible search "amor"\ncordis liturgy add-note "Aviso: Culto Jovem às 19h"',
    agentPrompt:
      'Use a CLI do Cordis para montar o roteiro do culto a partir da descrição que vou enviar abaixo: pesquise músicas (`cordis song search <termo>`), busque versículos (`cordis bible search <termo>`) e adicione notas ou avisos (`cordis liturgy add-note "<texto>"`). Ao final, confirme o resultado com `cordis liturgy show --json`.',
  },
  {
    id: 'automation',
    title: 'Automações e OBS',
    description: 'Liste fluxos, teste integrações com o OBS e inspecione logs recentes.',
    commands: 'cordis automation list --json\ncordis automation run <flowId> --json\ncordis automation logs --json',
    agentPrompt:
      'Use a CLI do Cordis para consultar os fluxos de automação e integrações com o OBS (`cordis automation list --json`), disparar um teste do fluxo desejado (`cordis automation run <flowId> --json`) e revisar os logs recentes (`cordis automation logs --json`).',
  },
  {
    id: 'projection',
    title: 'Controle de projeção',
    description: 'Avance ou volte slides, limpe o telão ou alterne Blackout pelo terminal.',
    commands: 'cordis next\ncordis prev\ncordis clear\ncordis blackout',
    agentPrompt:
      'Controle o telão do Cordis pela CLI usando `cordis next`, `cordis prev`, `cordis clear` e `cordis blackout`. Use `--json` para confirmar o estado retornado após cada comando.',
  },
  {
    id: 'diagnostics',
    title: 'Status e diagnóstico',
    description: 'Consulte o estado atual do Cordis em modo somente leitura.',
    commands: 'cordis status\ncordis status --json',
    agentPrompt:
      'Consulte a telemetria atual do Cordis com `cordis status --json` para verificar o modo em exibição e se a CLI está habilitada.',
  },
];
