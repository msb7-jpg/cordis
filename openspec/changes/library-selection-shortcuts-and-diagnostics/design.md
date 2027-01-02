# Design

## Context

Veja `proposal.md` para motivação e escopo. Estado atual verificado no repositório:

- `slices/media/ui/hooks/useMarqueeSelection.ts` (185/200 linhas efetivas): compartilhado por `useMediaGridController.ts` (162 código), `usePptxFilesController.ts` (**199/200 código**!) e `useLiturgyMarquee.ts` (64 linhas). O listener `keydown` sai cedo em `if (currentSelection.size === 0) return;`, tratando apenas `Escape` e `Delete`/`Backspace`.
- `slices/keymap/contracts/keymap-contracts.ts:158-163`: `CommandOrControl+Shift+a` está mapeado para `OPEN_AUTOMATION`, portanto `Ctrl+A` deve exigir `!event.shiftKey && !event.altKey`.
- `apps/ui/src/components/ui/card.tsx:15`: `selected` usa `bg-elevated border-accent-strong/60 ring-1 ring-accent-strong/40`. Outros **10 consumidores** (nós DAG de automação, `BibleVerseGrid`, `MonitorConfigModal`, `ThemeBackgroundPicker`, `SongBackgroundPickerGrid`) também usam `Card variant="selected"`.
- `slices/media/ui/components/MediaGridCard.tsx:69`: `isCurrentlyActive ? 'positive' : isCardSelected ? 'selected' : 'default'` esconde a borda selecionada quando o card está `No ar`. Tanto `MediaGridCard` quanto `PptxDeckRow` já usam o canto superior direito para `FrozenIndicatorIcon`.
- `slices/navigation/ui/components/ThemeBackgroundPicker.tsx:108-112`: padrão existente de badge de checkmark (`<Surface tone="accent-solid" radius="full" padding="2xs"><Check className="h-2.5 w-2.5" /></Surface>`).
- `OperatorConsoleColumns.tsx:44`: coluna esquerda tem `defaultSize="27%" minSize="24%"` (~`213px` internos em `1024px`). `MediaGridToolbar.tsx` (130 código) e `PptxFilesToolbar.tsx` (104 código) já estão no limite horizontal.
- `apps/ui/src/core/platform/reload-guard.ts` (88 código) + `apps/ui/src/main.tsx` (63 linhas): `isBlockedBrowserAccelerator` bloqueia `F7`, `Ctrl/Cmd+P` e `Ctrl/Cmd+F`, mas omite `Ctrl/Cmd+J`; `main.tsx:31` passa `blockShortcuts: Boolean(import.meta.env.PROD)` e `reload-guard.ts:81` retorna cedo em `SUB_APP_PATHS` (`/projector`, `/stage`, `/broadcast`, `/remote/*`).
- `apps/ui/src-tauri/tauri.conf.json`: sem `browserAcceleratorKeys` (campo exige `tauri`/`tauri-utils` v2.13+ e também desabilitaria DevTools/zoom nativos do WebView2).
- `slices/navigation/ui/components/DiagnosticsModal.tsx` (158 código): `const { data: isDevtoolsAvailable = true } = useQuery(...)` renderiza `<Button disabled={!isDevtoolsAvailable}>Inspecionar</Button>`; `diagnostics-modal.test.tsx:50-55` afirma que o botão está presente e desabilitado.
- `slices/navigation/ui/__tests__/tauri-acl.test.ts` (57 linhas): já enforce paridade 3 pontas (`lib.rs` ↔ `build.rs` ↔ `capabilities/default.json`), mas `docs/RECURRING_ISSUES.md` (última revisão em `v0.5.0-beta.10`) ainda não documenta essa invariante e lista `DiagnosticsModal.tsx (212 lines)`.

## Goals / Non-Goals

**Goals:**
- Permitir seleção total via `Ctrl/Cmd+A` em Mídias e Arquivos com segurança de foco/overlay e suporte a listas virtualizadas.
- Tornar itens selecionados inconfundíveis (anel + checkmark) mesmo sobre thumbnails e itens `No ar`, com contador e botão `Limpar` sem esmagar a toolbar.
- Bloquear `Ctrl/Cmd+J` em todas as janelas WebView2 do desktop (incluindo dev Tauri, `/projector` e `/stage`).
- Eliminar o botão morto `Inspecionar` sem flash de montagem e documentar a invariante ACL de 3 pontas em `docs/RECURRING_ISSUES.md`.

**Non-Goals:**
- Habilitar `Ctrl+A` no `Roteiro` (`useLiturgyMarquee`) nesta change.
- Alterar o estilo global de `Card variant="selected"` para nós DAG ou `BibleVerseGrid`.
- Adicionar `browserAcceleratorKeys: false` em `tauri.conf.json` ou novas dependências (`webview2-com`).

## Decisions

### 1. Helpers puros + `enableSelectAll` escopado em `useMarqueeSelection`
- **Decisão**: Extrair lógica de guarda/teclado (`isEditableTarget`, `hasOpenOverlay`, `isSelectAllShortcut` usando `const SELECT_ALL_KEY = 'a' as const`) para `slices/media/ui/hooks/marquee-selection-helpers.ts`, reduzindo pressão de `max-lines` em `useMarqueeSelection.ts`. Usar `enableSelectAll?: boolean` (default `false`) e retornar `selectAll`. Ativar `enableSelectAll: true` em `useMediaGridController.ts` e `usePptxFilesController.ts` (mantendo `useLiturgyMarquee.ts` com `false`). O listener `keydown` deve ser anexado sempre que `enableSelectAll` estiver ativo ou `selectedIds.size > 0` (preferindo `@reactuses/core` `useEventListener` quando viável).
- **Racional**: `orderedIds` inclui itens fora da janela virtualizada; checar `(event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && !event.defaultPrevented` evita colisão com `Ctrl+Shift+A` (`OPEN_AUTOMATION`); checar overlays (`[role="dialog"], [role="alertdialog"], [role="menu"], [data-radix-popper-content-wrapper]` e `dialogStore.isOpen()`) impede seleção fantasma atrás de modais.

### 2. Destaque de seleção específico de biblioteca + `LibrarySelectionBar` colapsável
- **Decisão**:
  - Adicionar `selected?: boolean` em `MediaThumbCard` (`apps/ui/src/components/ui/media-thumb-card.tsx`) para renderizar `ring-2 ring-accent border-accent-strong` e o badge checkmark sólido (`Surface tone="accent-solid" radius="full" padding="2xs"` + `Check`) agrupado com `topRight` em `flex items-center gap-1` — visível tanto sobre thumbnails quanto sobre a borda verde `variant="positive"` (`No ar`). Aplicar o mesmo badge e anel em `PptxDeckRow.tsx` (sem copiar `strokeWidth={1.75}` legado).
  - Criar `LibrarySelectionBar.tsx` usando `CollapsibleRegion` + `<Surface tone="elevated" border="bottom" padding="x-sm">` com `min-w-0 truncate tabular-nums` (`"1 item selecionado"` / `"X itens selecionados"`) e `Button variant="ghost" size="xs"` `"Limpar"`, renderizado imediatamente abaixo de `MediaGridToolbar` e `PptxFilesToolbar` (sem `gap-*` no flex container pai, garantindo colapso sem snap).
  - Passar `selectedCount` e `onClearSelection` nos objetos agrupados `{ state, actions }` já existentes (`media-grid-types.ts`, `media-grid-panel-helpers.ts`, `pptx-files-types.ts`).
- **Alternativa descartada**: Reforçar `Card variant="selected"` globalmente — rejeitada por alterar 10 outros consumidores não solicitados e ainda não resolver thumbnails que cobrem `bg-elevated` nem conflito com `variant="positive"`.
- **Alternativa descartada**: Inserir o contador dentro da linha principal da toolbar — rejeitada porque a coluna esquerda colapsa para `~213px` em `1024px`.

### 3. Supressão de aceleradores nativos separada de reload `PROD`
- **Decisão**: Em `apps/ui/src/core/platform/reload-guard.ts`, incluir `DOWNLOADS_KEY = 'j' as const` em `isBlockedBrowserAccelerator` (junto a `F7`, `Ctrl/Cmd+P` e `Ctrl/Cmd+F`). Separar o registro do bloqueio de aceleradores nativos do bloqueio de reload (`F5`/`Ctrl+R`): o bloqueio de aceleradores deve rodar **sempre** em builds de produção e em runtime Tauri (mesmo em `tauri dev`), inclusive em `/projector` e `/stage` (mantendo o bypass de reload em `SUB_APP_PATHS`).
- **Alternativa descartada**: `browserAcceleratorKeys: false` em `tauri.conf.json` — rejeitada porque exige Tauri v2.13+ (`WindowConfig` rejeita campos desconhecidos) e desabilita `F12`/zoom nativos no WebView2.

### 4. `DiagnosticsModal` fail-closed + `docs/RECURRING_ISSUES.md`
- **Decisão**: Em `DiagnosticsModal.tsx`, mudar default de `isDevtoolsAvailable = true` para `false` e renderizar o botão `Inspecionar` condicionalmente apenas quando `isDevtoolsAvailable` for `true`. Atualizar `diagnostics-modal.test.tsx` (ausência quando `false`, presença habilitada quando `true`), `docs/FLOWS.md` (§3 item 2) e `docs/RECURRING_ISSUES.md` (invariante ACL 3 pontas + remoção da nota obsoleta de `212 lines`).

## Risks / Trade-offs

- **[Risco] `usePptxFilesController.ts` já está em `199/200` linhas efetivas** → Manter a integração em 1–2 linhas substituindo ou extraindo helper puro caso o ESLint acuse estouro.
- **[Risco] `MediaGridPanel.tsx` em `191/200` linhas efetivas** → Fazer wiring de `selectedCount`/`onClearSelection` dentro de `media-grid-panel-helpers.ts`, preservando `MediaGridPanel.tsx` enxuto.
- **[Risco] `Ctrl+A` dentro de `SearchInput` deixar de selecionar texto** → Cobrir explicitamente em teste unitário que eventos com alvo `INPUT`/`TEXTAREA`/`SELECT`/`isContentEditable` não chamam `preventDefault()` nem disparam `selectAll`.
- **[Risco] Botão `Inspecionar` piscar ou sumir em dev se query falhar** → Fail-closed (`false`) garante zero flash em produção; em dev Tauri o comando `is_devtools_available` responde `true` em `<5ms` via IPC local.
