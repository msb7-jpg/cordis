/**
 * @module ui/core/tour/tour-steps
 * @description Definição completa das etapas e capacidades do console do operador no tour guiado.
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
  /** Dica curta exibida quando o operador pode testar o controle destacado. */
  interactionHint?: string;
  /** Eleva a barra superior acima da máscara para que menus suspensos fiquem visíveis. */
  elevatesHeader?: boolean;
  /** Indica se a etapa é um ponto de escolha modular onde o usuário pode parar ou avançar. */
  isModuleCheckpoint?: boolean;
  continueModuleLabel?: string;
  finishModuleLabel?: string;
  /** Link externo opcional exibido como ação secundária (ex.: repositório no GitHub). */
  externalLink?: { label: string; url: string };
}

/**
 * Lista sequencial de passos do console do operador cobrindo todas as áreas principais.
 */
export const OPERATOR_TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'welcome',
    title: 'Bem-vindo ao Cordis',
    category: 'Módulo 1 · Início',
    description:
      'Este guia apresenta cada área do console e o que ela faz.\n\n• Duplo clique em músicas, versículos ou mídias envia ao telão.\n• Borda verde em qualquer item significa que está No ar agora.',
    icon: 'compass',
    placement: 'center',
  },
  {
    id: 'search-center',
    title: 'Busca Rápida Global',
    category: 'Módulo 1 · Navegação',
    description:
      'Um único lugar para encontrar e disparar tudo sem sair do teclado:\n• Músicas e trechos de letra\n• Versículos diretos (ex.: jo 3 16)\n• Ações rápidas (blackout, ocultar, congelar) e ferramentas do menu.',
    icon: 'search',
    targetSelector: '[data-tour="search-center"]',
    placement: 'bottom',
    shortcuts: ['Ctrl+K'],
    allowInteraction: true,
    interactionHint: 'Clique na busca para testar',
  },
  {
    id: 'topbar-favorites',
    title: 'Barra de Favoritos',
    category: 'Módulo 1 · Atalhos',
    description:
      'Fixe suas ferramentas mais usadas no topo pelo botão +. Você pode adicionar, remover e arrastar ícones para reordenar e acessar Bíblia, Palco, Cronômetros ou Alertas em um clique.',
    icon: 'sliders',
    targetSelector: '[data-testid="topbar-tool-slots"]',
    placement: 'bottom',
    allowInteraction: true,
    elevatesHeader: true,
    interactionHint: 'Você pode clicar em + para ver os atalhos disponíveis',
  },
  {
    id: 'workspace-tabs',
    title: 'Espaço de Trabalho',
    category: 'Módulo 1 · Organização',
    description:
      'Organiza o preparo e o acesso rápido durante o culto:\n• Roteiro: ordem do culto com arrastar e soltar\n• Letras: catálogo de músicas e estrofes\n• Imagens e Vídeos: fundos e mídias em tela cheia\n• Áudio: trilhas e fundos sonoros\n• Arquivos: apresentações PPTX e PDF.',
    icon: 'layers',
    targetSelector: '[data-tour="workspace-tabs"]',
    placement: 'right',
    allowInteraction: true,
    interactionHint: 'Clique nas abas ao lado para explorar',
  },
  {
    id: 'output-controls',
    title: 'Controles de Saída e Prévia',
    category: 'Módulo 1 · Segurança',
    description:
      'Atalhos de corte imediato sobre o que o público vê no telão:\n• F1 Blackout: apaga o projetor totalmente\n• F2 Ocultar Letra: mantém só o fundo\n• F3 Papel de Parede: exibe o fundo padrão\n• F4 Congelar: trava o quadro atual enquanto você prepara o próximo.',
    icon: 'monitor-off',
    targetSelector: '[data-tour="output-controls"]',
    secondaryTargetSelector: '[data-testid="output-monitor-canvas"]',
    placement: 'top',
    shortcuts: ['F1', 'F2', 'F3', 'F4'],
    allowInteraction: true,
    interactionHint: 'Teste os botões e observe a prévia ao lado',
  },
  {
    id: 'audio-player',
    title: 'Player de Áudio e Mídia',
    category: 'Módulo 1 · Som e Vídeo',
    description:
      'Controla músicas de fundo e vídeos de forma independente do slide em exibição. Inclui reprodução, barra de progresso, volume, modo de visualização (Vídeo/Áudio) e equalizador de 3 bandas (Graves, Médios e Agudos).',
    icon: 'tv',
    targetSelector: '[data-testid="unified-media-player"]',
    placement: 'left',
  },
  {
    id: 'live-slide-strip',
    title: 'Monitor de Projeção',
    category: 'Módulo 1 · Ao Vivo',
    description:
      'Espelha exatamente a apresentação que está No ar, separada do que você navega no console. Clique em qualquer slide para ir direto a ele, ajuste o zoom das miniaturas ou minimize a faixa. O exemplo abaixo usa o seu fundo padrão.',
    icon: 'tv',
    targetSelector: '[data-tour="live-slide-strip"]',
    placement: 'top',
    shortcuts: ['PgDn', 'PgUp'],
  },
  {
    id: 'module-1-checkpoint',
    title: 'Operação Básica Pronta!',
    category: 'Progresso',
    description: 'Deseja conhecer agora todos os recursos disponíveis no menu Ferramentas?',
    icon: 'check-circle',
    placement: 'center',
    isModuleCheckpoint: true,
    finishModuleLabel: 'Encerrar',
    continueModuleLabel: 'Continuar',
  },
  {
    id: 'tools-menu',
    title: 'Ferramentas · Operação & Apoio',
    category: 'Módulo 2 · Recursos ao Vivo',
    description:
      '• Bíblia Sagrada (Ctrl+B): leitura e projeção de versículos\n• Tema da Projeção: tipografia, posição e fundo padrão\n• Palco & Recados e Cronômetros: retorno para pregador/equipe\n• Alertas na Tela: avisos rápidos sobre a projeção\n• Apresentações (PPTX/PDF), Traduções Offline e QR Code Remoto.',
    icon: 'sliders',
    targetSelector: '[data-tour="tools-menu"]',
    placement: 'left',
    allowInteraction: true,
    elevatesHeader: true,
    interactionHint: 'Clique em Ferramentas para ver a lista aberta',
  },
  {
    id: 'tools-system',
    title: 'Ferramentas · Configurações & Sistema',
    category: 'Módulo 2 · Ajustes',
    description:
      '• Configurações (JSON) e Atalhos de Teclado personalizáveis\n• Automações & OBS Studio: fluxos e integração de transmissão\n• Linha de Comando (CLI) para automação avançada\n• Importar do Holyrics, Lixeira (restauração), Diagnóstico / Sobre e este Guia da Interface.',
    icon: 'palette',
    targetSelector: '[data-tour="tools-menu"]',
    placement: 'left',
    allowInteraction: true,
    elevatesHeader: true,
  },
  {
    id: 'goodbye',
    title: 'Tudo pronto para operar!',
    category: 'Conclusão',
    description:
      'Este guia mostrou o essencial do console, mas o Cordis tem muito mais para explorar com calma — como fluxos de automação com OBS Studio, linha de comando (CLI), temas avançados e controle remoto.\n\nConsulte a documentação completa e tutoriais detalhados no repositório oficial.',
    icon: 'check-circle',
    placement: 'center',
    externalLink: {
      label: 'Ver documentação no GitHub',
      url: 'https://github.com/msb7-jpg/cordis',
    },
  },
] as const;
