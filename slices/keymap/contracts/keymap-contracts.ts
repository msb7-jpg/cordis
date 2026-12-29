/**
 * @module slices/keymap/contracts/keymap-contracts
 * @description Esquemas Zod v4 e interfaces tipadas para o mapeamento declarativo de atalhos de teclado (keybindings.json).
 *
 * ## Responsabilidades:
 * - Definir o vocabulário canônico de ações disparáveis por atalhos (`KeyActionId`).
 * - Validar o formato do arquivo declarativo `keybindings.json` com Zod v4 e suporte a `$schema`.
 * - Fornecer utilitários puros de normalização e comparação de eventos de teclado W3C (`matchesKeyCombo`).
 *
 * ## Comunicação e Fronteiras:
 * - Consumido pelo hook `useKeybindings` no frontend (`apps/ui`) e pelo repositório em disco no backend (`apps/daemon`).
 */

import { parse, printParseErrorCode, type ParseError } from 'jsonc-parser';
import { z } from 'zod';

/**
 * Schema Zod para identificadores canônicos de ações acionáveis via atalho de teclado.
 */
const KeyActionIdSchema = z.enum([
  'NAV_NEXT',
  'NAV_PREV',
  'NAV_CLEAR',
  'OUTPUT_BLACKOUT',
  'OUTPUT_CLEAR_TEXT',
  'OUTPUT_SHOW_WALLPAPER',
  'OUTPUT_FREEZE',
  'OUTPUT_CLEAR',
  'OPEN_SPOTLIGHT',
  'OPEN_BIBLE',
  'OPEN_AUTOMATION',
  'OPEN_KEYMAP',
  'QUICK_TEXT',
]);

/**
 * Identificador canônico de ação acionável via atalho de teclado.
 */
export type KeyActionId = z.infer<typeof KeyActionIdSchema>;

/**
 * Schema Zod para escopos de contexto de execução dos atalhos.
 */
const KeymapScopeSchema = z.enum(['global', 'operator', 'projector']);

/**
 * Schema Zod para definição atômica de um atalho de teclado.
 */
const KeybindingSchema = z.object({
  id: z.string().min(1),
  action: KeyActionIdSchema,
  combo: z.string().min(1),
  scope: KeymapScopeSchema.default('global'),
  description: z.string().min(1),
});

/**
 * Definição atômica de um atalho de teclado.
 */
export type Keybinding = z.infer<typeof KeybindingSchema>;

/**
 * Schema Zod para a estrutura do arquivo de configuração `keybindings.json`.
 */
export const KeymapConfigSchema = z.object({
  $schema: z.string().optional(),
  version: z.number().default(1),
  bindings: z.array(KeybindingSchema),
});

/**
 * Configuração declarativa completa de atalhos (`keybindings.json`).
 */
export type KeymapConfig = z.infer<typeof KeymapConfigSchema>;

/**
 * Conjunto de atalhos padrão ergonômicos da cabine de operação do Cordis.
 */
export const DEFAULT_KEYBINDINGS: Keybinding[] = [
  {
    id: 'nav-next',
    action: 'NAV_NEXT',
    combo: 'Space',
    scope: 'global',
    description: 'Avançar para o próximo slide ou versículo',
  },
  {
    id: 'nav-next-arrow',
    action: 'NAV_NEXT',
    combo: 'ArrowRight',
    scope: 'global',
    description: 'Avançar para o próximo slide (seta)',
  },
  {
    id: 'nav-prev',
    action: 'NAV_PREV',
    combo: 'Backspace',
    scope: 'global',
    description: 'Retornar ao slide ou versículo anterior',
  },
  {
    id: 'nav-prev-arrow',
    action: 'NAV_PREV',
    combo: 'ArrowLeft',
    scope: 'global',
    description: 'Retornar ao slide anterior (seta)',
  },
  {
    id: 'nav-clear',
    action: 'NAV_CLEAR',
    combo: 'Escape',
    scope: 'global',
    description: 'Limpar texto da tela ou fechar modais abertos',
  },
  {
    id: 'output-blackout',
    action: 'OUTPUT_BLACKOUT',
    combo: 'F1',
    scope: 'global',
    description: 'Alternar Blackout instantâneo (tela preta total)',
  },
  {
    id: 'output-clear-text',
    action: 'OUTPUT_CLEAR_TEXT',
    combo: 'F2',
    scope: 'global',
    description: 'Alternar ocultar letra/texto (mantendo vídeo de fundo)',
  },
  {
    id: 'output-wallpaper',
    action: 'OUTPUT_SHOW_WALLPAPER',
    combo: 'F3',
    scope: 'global',
    description: 'Alternar papel de parede do tema',
  },
  {
    id: 'output-freeze',
    action: 'OUTPUT_FREEZE',
    combo: 'F4',
    scope: 'global',
    description: 'Alternar congelamento do quadro do projetor (Freeze)',
  },
  {
    id: 'open-spotlight',
    action: 'OPEN_SPOTLIGHT',
    combo: 'CommandOrControl+k',
    scope: 'operator',
    description: 'Abrir barra de busca rápida universal (Spotlight)',
  },
  {
    id: 'open-bible',
    action: 'OPEN_BIBLE',
    combo: 'CommandOrControl+b',
    scope: 'operator',
    description: 'Abrir Bíblia Studio',
  },
  {
    id: 'open-automation',
    action: 'OPEN_AUTOMATION',
    combo: 'CommandOrControl+Shift+a',
    scope: 'operator',
    description: 'Abrir editor visual de automações por grafo (DAG)',
  },
  {
    id: 'open-keymap',
    action: 'OPEN_KEYMAP',
    combo: 'CommandOrControl+/',
    scope: 'operator',
    description: 'Exibir tabela de atalhos e keybindings',
  },
];

/**
 * Faz parse JSONC (comentários `//` e vírgula final) e valida `keybindings.json`.
 *
 * @param rawText - Conteúdo bruto de `keybindings.json`.
 * @returns Resultado tipado com configuração validada ou primeira mensagem de erro.
 */
export function parseKeymapJsonc(rawText: string): { ok: true; data: KeymapConfig } | { ok: false; error: string } {
  const errors: ParseError[] = [];
  const parsedValue: unknown = parse(rawText, errors, {
    allowTrailingComma: true,
    allowEmptyContent: false,
    disallowComments: false,
  });
  const firstError = errors[0];
  if (firstError) {
    return { ok: false, error: `Erro de sintaxe JSONC: ${printParseErrorCode(firstError.error)}` };
  }
  const result = KeymapConfigSchema.safeParse(parsedValue);
  if (!result.success) {
    const issue = result.error.issues[0];
    const pathLabel = issue?.path.length ? `${issue.path.join('.')}: ` : '';
    return { ok: false, error: `${pathLabel}${issue?.message ?? 'Atalhos inválidos.'}` };
  }
  return { ok: true, data: result.data };
}

/**
 * Gera o JSON Schema Draft 2020-12 de `keybindings.json` para autocomplete e validação no Monaco.
 *
 * @returns Objeto JSON Schema do arquivo de atalhos.
 */
export function buildKeymapJsonSchema(): Record<string, unknown> {
  return {
    title: 'Cordis Keybindings (keybindings.json)',
    description: 'Atalhos declarativos de teclado do Cordis (JSONC com comentários // permitidos).',
    ...(z.toJSONSchema(KeymapConfigSchema, { unrepresentable: 'any' }) as Record<string, unknown>),
  };
}

/**
 * Configuração padrão inicial serializável em `keybindings.json`.
 */
export const DEFAULT_KEYMAP_CONFIG: KeymapConfig = {
  version: 1,
  bindings: DEFAULT_KEYBINDINGS,
};

/**
 * Interface compatível com eventos de teclado W3C (KeyboardEvent) ou objetos mockados.
 */
export interface KeyComboEventLike {
  key: string;
  code?: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}

const SPECIAL_KEY_MATCHERS: ReadonlyMap<string, { keys: ReadonlySet<string>; codes: ReadonlySet<string> }> = new Map([
  ['space', { keys: new Set([' ']), codes: new Set(['space']) }],
  ['escape', { keys: new Set(['escape']), codes: new Set(['escape']) }],
  ['backspace', { keys: new Set(['backspace']), codes: new Set(['backspace']) }],
  ['arrowright', { keys: new Set(['arrowright']), codes: new Set(['arrowright']) }],
  ['arrowleft', { keys: new Set(['arrowleft']), codes: new Set(['arrowleft']) }],
  ['/', { keys: new Set(['/']), codes: new Set(['slash']) }],
]);

function matchesModifiers(event: KeyComboEventLike, modifiers: ReadonlySet<string>): boolean {
  const wantsCmdOrCtrl = modifiers.has('commandorcontrol') || modifiers.has('cmdorctrl');
  const wantsCtrl = modifiers.has('ctrl') || modifiers.has('control');
  const wantsMeta = modifiers.has('meta') || modifiers.has('cmd') || modifiers.has('command');
  const wantsShift = modifiers.has('shift');
  const wantsAlt = modifiers.has('alt') || modifiers.has('option');

  const isMeta = Boolean(event.metaKey);
  const isCtrl = Boolean(event.ctrlKey);
  const isShift = Boolean(event.shiftKey);
  const isAlt = Boolean(event.altKey);

  if (wantsCmdOrCtrl) {
    if (!isMeta && !isCtrl) return false;
  } else if (wantsCtrl !== isCtrl || wantsMeta !== isMeta) {
    return false;
  }

  return wantsShift === isShift && wantsAlt === isAlt;
}

/**
 * Normaliza e verifica se um evento de teclado W3C corresponde à combinação declarada.
 *
 * @param event - Evento KeyboardEvent ou objeto estrutural com propriedades da tecla.
 * @param combo - String da combinação (ex: 'CommandOrControl+k', 'Space', 'Shift+F1').
 * @returns Booleano indicando se o evento coincide com o atalho.
 */
export function matchesKeyCombo(event: KeyComboEventLike, combo: string): boolean {
  const parts = combo.split('+').map(part => part.trim().toLowerCase());
  const keyPart = parts[parts.length - 1] ?? '';
  const modifiers = new Set(parts.slice(0, parts.length - 1));

  if (!matchesModifiers(event, modifiers)) {
    return false;
  }

  const eventKey = event.key.toLowerCase();
  const eventCode = (event.code || '').toLowerCase();

  const specialMatcher = SPECIAL_KEY_MATCHERS.get(keyPart);
  if (specialMatcher && (specialMatcher.keys.has(eventKey) || specialMatcher.codes.has(eventCode))) {
    return true;
  }

  return eventKey === keyPart || eventCode === `key${keyPart}` || eventCode === keyPart;
}

/**
 * Formata a combinação de teclas para renderização visual ergonômica.
 *
 * @param combo - Combinação de teclas (ex: 'CommandOrControl+k').
 * @param isApplePlatform - Se o ambiente do cliente é macOS ou iOS.
 * @returns String formatada para exibição em badges `<Kbd>`.
 */
export function formatKeyComboDisplay(combo: string, isApplePlatform = false): string {
  return combo
    .replace(/CommandOrControl/gi, isApplePlatform ? '⌘' : 'Ctrl')
    .replace(/CmdOrCtrl/gi, isApplePlatform ? '⌘' : 'Ctrl')
    .replace(/Control/gi, 'Ctrl')
    .replace(/Meta/gi, isApplePlatform ? '⌘' : 'Win')
    .replace(/Shift/gi, isApplePlatform ? '⇧' : 'Shift')
    .replace(/Alt/gi, isApplePlatform ? '⌥' : 'Alt')
    .replace(/\bSpace\b/gi, 'Espaço')
    .replace(/ArrowRight/gi, '→')
    .replace(/ArrowLeft/gi, '←');
}
