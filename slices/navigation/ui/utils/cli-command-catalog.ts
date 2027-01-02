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
    description:
      'Cole uma descrição do culto e peça ao agente para buscar músicas, bíblia, mídias e PPTX e montar o roteiro.',
    commands:
      'cordis song search "Graça"\ncordis media list --q "_azul" --scope WORSHIP_BG\ncordis pptx list --q "Pregação"\ncordis liturgy add-song <songId> --bg <mediaId>\ncordis liturgy add-bible "1 Samuel 7:3-12"\ncordis liturgy show --json',
    agentPrompt:
      'Use a CLI do Cordis para montar o roteiro do culto de forma silenciosa a partir da descrição abaixo: pesquise músicas (`cordis song search <termo>`), busque mídias/fundos (`cordis media list --q <termo> [--scope WORSHIP_BG] [--type image|video]`) e apresentações (`cordis pptx list --q <termo>`). Adicione itens com `cordis liturgy add-song <songId> [--bg <mediaId>]`, `cordis liturgy add-bible "<ref>" [--version ACF]`, `cordis liturgy add-media <mediaId>`, `cordis liturgy add-pptx <deckId>` e `cordis liturgy add-text "<título>" "<texto>"`. Use `cordis liturgy set-title "<título>"` e confirme ao final com `cordis liturgy show --json`.',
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
    id: 'settings',
    title: 'Configurações globais e tema (settings.json)',
    description:
      'Atualize tema, projetor, Bíblia, palco ou barra superior via JSONC preservando comentários. Schema: http://localhost:4040/api/settings/schema',
    commands:
      'cordis settings get --json\ncordis settings schema --json\ncordis settings set theme.textColor \'"#FDE047"\'\ncordis settings set bible.defaultVersion \'"NVI"\'',
    agentPrompt:
      'Para atualizar configurações globais ou o tema do Cordis, primeiro consulte o esquema em `http://localhost:4040/api/settings/schema` (ou `cordis settings schema --json`) e o estado atual com `cordis settings get --json`. Em seguida, aplique apenas os campos necessários com `cordis settings set <seção.chave> <valorJSON>` (ex.: `cordis settings set theme.textColor \'"#FDE047"\'`, `cordis settings set topbar.slots \'["bible","settings"]\'`, `cordis settings set editor.fontSize 14`). Isso valida com Zod v4, preserva comentários `//` no `settings.json` e recarrega a UI/telão ao vivo via WebSocket.',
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
