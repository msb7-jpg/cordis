/**
 * @module slices/automation/contracts/automation-field-catalog
 * @description Catálogo tipado de gatilhos, campos, operadores e ações para autocomplete e descrições no editor DAG.
 */

import type { MasterMode, OutputControlMask } from '@cordis/core';
import type { ConditionOperator, ObsRequestType, ToastVariant, TriggerType } from './automation-contracts';

/**
 * Opção estruturada para campos de seleção tipada no Inspector.
 */
interface TypedFieldOption {
  value: string;
  label: string;
  description: string;
}

/**
 * Metadados de um campo avaliável em nós condicionais.
 */
interface ConditionFieldMeta {
  id:
    | 'mode'
    | 'outputControl'
    | 'backgroundName'
    | 'backgroundSource'
    | 'backgroundType'
    | 'title'
    | 'slideIndex'
    | 'content'
    | 'tag';
  label: string;
  description: string;
  inputKind: 'select' | 'number' | 'text';
  allowedOperators: readonly ConditionOperator[];
  defaultOperator: ConditionOperator;
  defaultValue: string;
  options?: readonly TypedFieldOption[];
  suggestions?: readonly string[];
}

/**
 * Comandos internos da FSM disponíveis em nós `ACTION_FSM`.
 */
export type FsmAutomationCommand =
  'NAV_NEXT' | 'NAV_PREV' | 'CLEAR_SCREEN' | 'TOGGLE_OUTPUT_CONTROL' | 'SET_BACKGROUND';

/**
 * Catálogo de tipos de gatilho com rótulo e explicação em português.
 */
export const TRIGGER_CATALOG: Readonly<Record<TriggerType, { label: string; description: string }>> = {
  ON_SLIDE_CHANGE: {
    label: 'Troca de Slide',
    description: 'Dispara sempre que o slide ativo no telão muda.',
  },
  ON_ITEM_SELECT: {
    label: 'Seleção de Item',
    description: 'Dispara ao projetar uma nova música, passagem bíblica, mídia ou apresentação.',
  },
  ON_OUTPUT_CONTROL: {
    label: 'Controle de Saída',
    description: 'Dispara ao alternar Blackout, Ocultar Letra, Limpar Fundo, Papel de Parede ou Congelar.',
  },
  ON_BACKGROUND_CHANGE: {
    label: 'Troca de Fundo',
    description: 'Dispara sempre que a imagem, vídeo ou cor de fundo mudar no telão.',
  },
  ON_HTTP_WEBHOOK: {
    label: 'Webhook Externo',
    description: 'Dispara via requisição HTTP POST em /api/automation/webhook/<id>.',
  },
};

/**
 * Opções canônicas derivadas de `MasterMode` (`@cordis/core`).
 */
export const MASTER_MODE_OPTIONS: readonly TypedFieldOption[] = [
  { value: 'SONG' satisfies MasterMode, label: 'Música / Louvor (SONG)', description: 'Letra de música ao vivo.' },
  { value: 'BIBLE' satisfies MasterMode, label: 'Leitura Bíblica (BIBLE)', description: 'Versículos bíblicos.' },
  { value: 'PPTX' satisfies MasterMode, label: 'Apresentação (PPTX)', description: 'Slides PPTX ou PDF.' },
  { value: 'MEDIA' satisfies MasterMode, label: 'Mídia Tela Cheia (MEDIA)', description: 'Imagem ou vídeo puro.' },
  {
    value: 'COUNTDOWN' satisfies MasterMode,
    label: 'Contagem Regressiva (COUNTDOWN)',
    description: 'Cronômetro projetado.',
  },
  { value: 'TEXT' satisfies MasterMode, label: 'Texto / Aviso (TEXT)', description: 'Anotação ou aviso rápido.' },
  { value: 'EMPTY' satisfies MasterMode, label: 'Tela Limpa (EMPTY)', description: 'Sem conteúdo principal.' },
];

/**
 * Opções derivadas de `OutputControlMask` (`@cordis/core`).
 */
export const OUTPUT_CONTROL_OPTIONS: readonly TypedFieldOption[] = [
  { value: 'any', label: 'Qualquer controle ativo', description: 'Verdadeiro se qualquer máscara estiver ativa.' },
  { value: 'blackout' satisfies keyof OutputControlMask, label: 'Blackout', description: 'Tela preta total.' },
  {
    value: 'clearText' satisfies keyof OutputControlMask,
    label: 'Ocultar Letra',
    description: 'Texto oculto mantendo o fundo.',
  },
  {
    value: 'clearBg' satisfies keyof OutputControlMask,
    label: 'Limpar Fundo',
    description: 'Fundo oculto mantendo o texto.',
  },
  {
    value: 'showWallpaper' satisfies keyof OutputControlMask,
    label: 'Papel de Parede',
    description: 'Exibe a camada dedicada de papel de parede (F3).',
  },
  { value: 'freeze' satisfies keyof OutputControlMask, label: 'Congelar', description: 'Frame visual congelado.' },
];

/**
 * Tipos de camada de fundo suportados pelo telão.
 */
const BACKGROUND_TYPE_OPTIONS: readonly TypedFieldOption[] = [
  { value: 'image', label: 'Imagem', description: 'Fundo estático (JPG/PNG/WebP).' },
  { value: 'video', label: 'Vídeo', description: 'Fundo em loop (MP4/WebM).' },
  { value: 'color', label: 'Cor Sólida', description: 'Cor hexadecimal (ex.: #0F172A).' },
];

/**
 * Catálogo completo de campos condicionais suportados pelo `dag-condition-evaluator`.
 */
export const CONDITION_FIELD_CATALOG: readonly ConditionFieldMeta[] = [
  {
    id: 'mode',
    label: 'Modo da Tela (mode)',
    description: 'Tipo de conteúdo principal sendo projetado no telão.',
    inputKind: 'select',
    allowedOperators: ['equals', 'not_equals'],
    defaultOperator: 'equals',
    defaultValue: 'SONG',
    options: MASTER_MODE_OPTIONS,
  },
  {
    id: 'outputControl',
    label: 'Controle de Saída',
    description: 'Verifica se Blackout, Ocultar Letra, Limpar Fundo, Papel de Parede ou Congelar está ativo.',
    inputKind: 'select',
    allowedOperators: ['equals', 'not_equals'],
    defaultOperator: 'equals',
    defaultValue: 'blackout',
    options: OUTPUT_CONTROL_OPTIONS,
  },
  {
    id: 'backgroundName',
    label: 'Nome do Fundo',
    description: 'Nome legível do arquivo de fundo atual (com fallback para a URL/cor se não estiver no acervo).',
    inputKind: 'text',
    allowedOperators: ['contains', 'not_contains', 'starts_with', 'equals', 'not_equals', 'regex'],
    defaultOperator: 'contains',
    defaultValue: '',
    suggestions: ['azul', 'dourado', 'vermelho', 'roxo', 'verde'],
  },
  {
    id: 'backgroundSource',
    label: 'Origem do Fundo (URL/Cor)',
    description: 'Caminho bruto do fundo atual (ex.: /api/media/stream/<id> ou #0F172A).',
    inputKind: 'text',
    allowedOperators: ['contains', 'not_contains', 'starts_with', 'equals', 'not_equals', 'regex'],
    defaultOperator: 'contains',
    defaultValue: '',
  },
  {
    id: 'backgroundType',
    label: 'Tipo do Fundo',
    description: 'Categoria da camada de fundo ativa no telão.',
    inputKind: 'select',
    allowedOperators: ['equals', 'not_equals'],
    defaultOperator: 'equals',
    defaultValue: 'image',
    options: BACKGROUND_TYPE_OPTIONS,
  },
  {
    id: 'title',
    label: 'Título do Item',
    description: 'Título isolado do item projetado (ex.: nome da música), sem misturar com a letra.',
    inputKind: 'text',
    allowedOperators: ['contains', 'not_contains', 'starts_with', 'equals', 'not_equals', 'regex'],
    defaultOperator: 'contains',
    defaultValue: '',
  },
  {
    id: 'slideIndex',
    label: 'Índice do Slide',
    description: 'Posição numérica do slide atual (0 = Capa / 1º slide).',
    inputKind: 'number',
    allowedOperators: ['equals', 'not_equals', 'greater_than', 'less_than'],
    defaultOperator: 'equals',
    defaultValue: '0',
  },
  {
    id: 'content',
    label: 'Conteúdo do Slide',
    description: 'Texto visível nas linhas do slide atual.',
    inputKind: 'text',
    allowedOperators: ['contains', 'not_contains', 'starts_with', 'equals', 'not_equals', 'regex'],
    defaultOperator: 'contains',
    defaultValue: '',
    suggestions: ['Aleluia', 'Amém', 'Glória'],
  },
  {
    id: 'tag',
    label: 'Título / Referência / Tag',
    description: 'Avalia título, referência e conteúdo do item projetado.',
    inputKind: 'text',
    allowedOperators: ['contains', 'not_contains', 'starts_with', 'equals', 'not_equals', 'regex'],
    defaultOperator: 'contains',
    defaultValue: 'CAPA',
    suggestions: ['CAPA', 'João', 'Salmos'],
  },
];

/**
 * Descrições e rótulos amigáveis dos operadores de condição.
 */
export const OPERATOR_CATALOG: Readonly<Record<ConditionOperator, { label: string; description: string }>> = {
  equals: { label: 'Igual a', description: 'Correspondência exata (sem diferenciar maiúsculas).' },
  not_equals: { label: 'Diferente de', description: 'Verdadeiro quando o valor for diferente.' },
  contains: { label: 'Contém', description: 'Verdadeiro se o texto incluir o trecho informado.' },
  not_contains: { label: 'Não contém', description: 'Verdadeiro se o texto não incluir o trecho.' },
  starts_with: { label: 'Começa com', description: 'Verdadeiro se o início do texto corresponder.' },
  regex: { label: 'Regex', description: 'Expressão regular case-insensitive (ex: aleluia\\s+\\d+).' },
  greater_than: { label: 'Maior que', description: 'Comparação numérica estrita (>).' },
  less_than: { label: 'Menor que', description: 'Comparação numérica estrita (<).' },
};

/**
 * Metadados contextuais de cada operação suportada pelo OBS Studio WebSocket v5.
 */
export const OBS_REQUEST_CATALOG: Readonly<
  Record<ObsRequestType, { label: string; description: string; fieldGroup: 'scene' | 'sceneItem' | 'input' | 'none' }>
> = {
  SetCurrentProgramScene: {
    label: 'Trocar Cena (Programa)',
    description: 'Coloca imediatamente a cena especificada no ar.',
    fieldGroup: 'scene',
  },
  SetCurrentPreviewScene: {
    label: 'Trocar Cena (Preview)',
    description: 'Prepara a cena no monitor de preview do OBS.',
    fieldGroup: 'scene',
  },
  SetSceneItemEnabled: {
    label: 'Exibir / Ocultar Fonte',
    description: 'Liga ou desliga a visibilidade de um item dentro da cena.',
    fieldGroup: 'sceneItem',
  },
  SetInputMute: {
    label: 'Mutar / Desmutar Áudio',
    description: 'Define o estado de mudo para uma entrada de áudio do OBS.',
    fieldGroup: 'input',
  },
  ToggleInputMute: {
    label: 'Alternar Mudo do Áudio',
    description: 'Inverte o estado atual de mudo da fonte de áudio.',
    fieldGroup: 'input',
  },
  StartStream: { label: 'Iniciar Transmissão', description: 'Começa o stream ao vivo no OBS.', fieldGroup: 'none' },
  StopStream: { label: 'Parar Transmissão', description: 'Encerra o stream ao vivo no OBS.', fieldGroup: 'none' },
  StartRecord: { label: 'Iniciar Gravação', description: 'Começa a gravar o vídeo local.', fieldGroup: 'none' },
  StopRecord: { label: 'Parar Gravação', description: 'Finaliza a gravação local.', fieldGroup: 'none' },
};

/**
 * Metadados dos comandos internos da FSM disponíveis em nós `ACTION_FSM`.
 */
export const FSM_COMMAND_CATALOG: Readonly<
  Record<
    FsmAutomationCommand,
    { label: string; description: string; fieldGroup: 'outputControl' | 'background' | 'none' }
  >
> = {
  NAV_NEXT: { label: 'Próximo Slide', description: 'Avança um slide na projeção ativa.', fieldGroup: 'none' },
  NAV_PREV: { label: 'Slide Anterior', description: 'Retrocede um slide na projeção ativa.', fieldGroup: 'none' },
  CLEAR_SCREEN: { label: 'Limpar Tela', description: 'Retorna a projeção ao modo EMPTY.', fieldGroup: 'none' },
  TOGGLE_OUTPUT_CONTROL: {
    label: 'Alternar Controle de Saída',
    description: 'Liga/desliga Blackout, Ocultar Letra, Limpar Fundo ou Congelar.',
    fieldGroup: 'outputControl',
  },
  SET_BACKGROUND: {
    label: 'Definir Fundo',
    description: 'Aplica uma cor hexadecimal ou URL de imagem/vídeo como fundo.',
    fieldGroup: 'background',
  },
};

/**
 * Opções de variante visual para nós `NOTIFY_OPERATOR` exibidos no Toaster global (Sonner).
 */
export const NOTIFY_VARIANT_OPTIONS: readonly TypedFieldOption[] = [
  { value: 'info' satisfies ToastVariant, label: 'Informação', description: 'Aviso neutro de contexto operacional.' },
  { value: 'success' satisfies ToastVariant, label: 'Sucesso', description: 'Confirmação de etapa concluída.' },
  { value: 'warning' satisfies ToastVariant, label: 'Alerta', description: 'Atenção para o operador verificar.' },
  { value: 'error' satisfies ToastVariant, label: 'Erro', description: 'Notificação crítica de falha.' },
];
