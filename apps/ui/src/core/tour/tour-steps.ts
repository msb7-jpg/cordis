/**
 * @module ui/core/tour/tour-steps
 * @description Definição das etapas e trilhas modulares do tour interativo do console.
 */

/**
 * Identificadores de ícones contextuais para cada etapa do tour.
 */
export type TourStepIcon =
  'compass' | 'search' | 'layers' | 'monitor-off' | 'tv' | 'sliders' | 'palette' | 'qrcode' | 'check-circle';

/**
 * Representa uma etapa individual do tour guiado da interface.
 */
export interface TourStep {
  id: string;
  title: string;
  category: string;
  description: string;
  icon: TourStepIcon;
  targetSelector?: string;
  /** Segundo alvo destacado simultaneamente (ex.: preview afetado pelos botões F1–F4). */
  secondaryTargetSelector?: string;
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  shortcuts?: readonly string[];
  /** Permite clicar e interagir com o elemento destacado durante este passo. */
  allowInteraction?: boolean;
  /** Dica curta e única exibida quando o operador pode testar o controle destacado. */
  interactionHint?: string;
  /** Eleva a barra superior acima da máscara para que menus suspensos fiquem visíveis. */
  elevatesHeader?: boolean;
  /** Indica se a etapa é um ponto de escolha modular onde o usuário pode parar ou avançar. */
  isModuleCheckpoint?: boolean;
  continueModuleLabel?: string;
  finishModuleLabel?: string;
}

/**
 * Lista sequencial de passos modulares do console do operador.
 */
export const OPERATOR_TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'welcome',
    title: 'Bem-vindo ao Cordis',
    category: 'Módulo 1 · Início',
    description: 'Conheça o fluxo essencial para operar cultos com rapidez e segurança visual.',
    icon: 'compass',
    placement: 'center',
  },
  {
    id: 'search-center',
    title: 'Busca Rápida Global',
    category: 'Módulo 1 · Navegação',
    description: 'Pesquise e projete músicas, Bíblias ou mídias instantaneamente.',
    icon: 'search',
    targetSelector: '[data-tour="search-center"]',
    placement: 'bottom',
    shortcuts: ['Ctrl+K'],
    allowInteraction: true,
    interactionHint: 'Clique na busca para testar',
  },
  {
    id: 'workspace-tabs',
    title: 'Espaço de Trabalho',
    category: 'Módulo 1 · Organização',
    description: 'Alterne entre Liturgia, letras, Bíblia e biblioteca de Mídia.',
    icon: 'layers',
    targetSelector: '[data-tour="workspace-tabs"]',
    placement: 'right',
    allowInteraction: true,
    interactionHint: 'Clique nas abas ao lado para explorar',
  },
  {
    id: 'output-controls',
    title: 'Controles de Saída',
    category: 'Módulo 1 · Segurança',
    description: 'F1 Blackout, F2 Ocultar Letra, F3 Papel de Parede e F4 Congelar.',
    icon: 'monitor-off',
    targetSelector: '[data-tour="output-controls"]',
    secondaryTargetSelector: '[data-testid="output-monitor-canvas"]',
    placement: 'top',
    shortcuts: ['F1', 'F2', 'F3', 'F4'],
    allowInteraction: true,
    interactionHint: 'Teste os botões e observe a prévia ao lado',
  },
  {
    id: 'live-slide-strip',
    title: 'Monitor de Projeção',
    category: 'Módulo 1 · Ao Vivo',
    description: 'Acompanhe em tempo real o slide no telão e a prévia do próximo verso.',
    icon: 'tv',
    targetSelector: '[data-tour="live-slide-strip"]',
    placement: 'top',
    shortcuts: ['PgDn', 'PgUp'],
  },
  {
    id: 'module-1-checkpoint',
    title: 'Operação Básica Pronta!',
    category: 'Progresso',
    description: 'Deseja ver as ferramentas avançadas (Alertas, Temas e Controle Remoto)?',
    icon: 'check-circle',
    placement: 'center',
    isModuleCheckpoint: true,
    finishModuleLabel: 'Encerrar',
    continueModuleLabel: 'Continuar',
  },
  {
    id: 'tools-menu',
    title: 'Menu de Ferramentas',
    category: 'Módulo 2 · Apoio',
    description: 'Acesse alertas na tela, cronômetros de púlpito, temas e diagnóstico técnico.',
    icon: 'sliders',
    targetSelector: '[data-tour="tools-menu"]',
    placement: 'left',
    allowInteraction: true,
    elevatesHeader: true,
    interactionHint: 'Clique em Ferramentas para abrir o menu',
  },
  {
    id: 'theme-styles',
    title: 'Temas da Projeção',
    category: 'Módulo 2 · Estilo',
    description: 'Configure tipografia, alinhamento e fundos dinâmicos pelo menu Ferramentas.',
    icon: 'palette',
    targetSelector: '[data-tour="tools-menu"]',
    placement: 'left',
    allowInteraction: true,
    elevatesHeader: true,
  },
  {
    id: 'remote-automation',
    title: 'Controle Remoto & Palco',
    category: 'Módulo 2 · Conexão',
    description: 'QR Code para o pregador avançar versículos no celular e automações de culto.',
    icon: 'qrcode',
    targetSelector: '[data-tour="tools-menu"]',
    placement: 'left',
    allowInteraction: true,
    elevatesHeader: true,
  },
] as const;
