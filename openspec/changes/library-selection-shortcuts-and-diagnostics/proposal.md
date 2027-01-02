# Proposal

## Why

As notas em `docs/notes/notes.md` destacam quatro pontos objetivos de UX e higiene desktop:

1. **Ausência de `Ctrl/Cmd + A` na grade de Mídias e Arquivos**: `useMarqueeSelection` só anexa o listener `keydown` quando `selectedIds.size > 0` e trata apenas `Escape`/`Delete`/`Backspace`, obrigando seleção manual item a item.
2. **Baixo contraste na seleção de cards e ausência de contador de seleção**: `Card variant="selected"` depende de `bg-elevated` (escondido atrás das miniaturas borda a borda) e de uma borda translúcida fina, ficando invisível em cards ativos (`variant="positive"`). As toolbars compactas (~213px na janela de `1024px`) também não mostram quantos itens estão selecionados nem um botão para limpar.
3. **Vazamento de `Ctrl/Cmd + J` (gerenciador de Downloads do WebView2)**: `reload-guard.ts` bloqueia `F7`, `Ctrl/Cmd+P` e `Ctrl/Cmd+F`, mas não bloqueia `Ctrl/Cmd+J`; além disso, `main.tsx` só ativa `blockShortcuts` em produção e `reload-guard.ts` retorna cedo em `/projector` e `/stage`.
4. **Botão `Inspecionar` (DevTools) morto em produção e lacuna de doc de ACL**: `DiagnosticsModal.tsx` inicializa `isDevtoolsAvailable = true` (causando flash) e exibe o botão desabilitado quando indisponível. O bug `open_logs_folder` já foi corrigido em `b6ef47c` com `tauri-acl.test.ts`, mas a regra de paridade ACL em 3 pontas do Tauri v2 ainda não está registrada em `docs/RECURRING_ISSUES.md`.

## What Changes

- **Seleção total `Ctrl/Cmd + A`, badge contrastante e barra compacta de contagem (`library-select-all-and-indicators`)**:
  - Estender `useMarqueeSelection.ts` (extraindo helpers puros para `marquee-selection-helpers.ts`) com `enableSelectAll?: boolean` e ação `selectAll`, habilitada apenas em `MediaGridPanel` (`useMediaGridController.ts`) e `PptxFilesPanel` (`usePptxFilesController.ts`), preservando `useLiturgyMarquee.ts` com `false`.
  - O listener deve ficar ativo mesmo com `selectedIds.size === 0`, selecionar `new Set(orderedIds)` (incluindo itens fora da janela virtualizada), usar constante tipada `SELECT_ALL_KEY = 'a' as const`, evitar colisão com `Ctrl+Shift+A` (`OPEN_AUTOMATION`), ignorar campos editáveis e overlays abertos (`[role="dialog"]`, `[role="alertdialog"]`, `[role="menu"]`, `[data-radix-popper-content-wrapper]` ou `dialogStore.isOpen()`).
  - Reforçar visualmente cards selecionados em `MediaThumbCard`/`MediaGridCard` e `PptxDeckRow` (sem afetar os outros 10 consumidores de `Card variant="selected"`): anel contrastante (`ring-2 ring-accent border-accent-strong`) + badge checkmark sólido no canto superior direito (`Surface tone="accent-solid" radius="full" padding="2xs"` + `Check`, mesmo padrão de `ThemeBackgroundPicker.tsx`), coexistindo com `FrozenIndicatorIcon` em `flex items-center gap-1` e visível mesmo quando o card está `No ar` (`variant="positive"`).
  - Criar `LibrarySelectionBar` compartilhado usando `CollapsibleRegion` diretamente abaixo de `MediaGridToolbar` e `PptxFilesToolbar` (sem esmagar `SearchInput` na largura mínima de ~213px), exibindo `"1 item selecionado"` / `"X itens selecionados"` e botão `"Limpar"` (`X`).
- **Bloqueio de `Ctrl/Cmd + J`, ocultação de `Inspecionar` e documentação de ACL (`desktop-shortcuts-and-diagnostics-polish`)**:
  - Adicionar `DOWNLOADS_KEY = 'j' as const` em `isBlockedBrowserAccelerator` (`apps/ui/src/core/platform/reload-guard.ts`). Separar o bloqueio de aceleradores nativos do navegador (`Ctrl/Cmd+J`, `Ctrl/Cmd+P`, `Ctrl/Cmd+F`, `F7`) do bloqueio de reload `PROD`-only em `apps/ui/src/main.tsx` para rodar também em Tauri dev e em `/projector`/`/stage`.
  - Alterar o default de `isDevtoolsAvailable` em `DiagnosticsModal.tsx` para `false` (fail-closed, sem flash) e ocultar o botão `Inspecionar` (`return null` / render condicional) quando indisponível. Atualizar `diagnostics-modal.test.tsx` e `docs/FLOWS.md` (§3 item 2).
  - Registrar a invariante de paridade ACL em 3 pontas do Tauri v2 (`lib.rs` ↔ `build.rs` `AppManifest` ↔ `capabilities/default.json` `allow-*`, verificada por `tauri-acl.test.ts`) em `docs/RECURRING_ISSUES.md` (Seção 1 e Seção 2.2) e remover a entrada desatualizada `DiagnosticsModal.tsx (212 lines)` da Seção 3.

## Capabilities

### New Capabilities
- `library-select-all-and-indicators`: Adiciona atalho `Ctrl/Cmd + A` seguro e compatível com virtualização em Mídias e Arquivos, indicador visual contrastante (anel + checkmark) coexistindo com estado `No ar`/congelado e faixa compacta de contagem/limpeza abaixo da toolbar.
- `desktop-shortcuts-and-diagnostics-polish`: Bloqueia `Ctrl/Cmd + J` no WebView2 (inclusive em dev Tauri e janelas `/projector`/`/stage`), oculta `Inspecionar` quando DevTools estiver indisponível sem flash e documenta a invariante ACL em 3 pontas do Tauri v2 em `docs/RECURRING_ISSUES.md`.

### Modified Capabilities
<!-- Nenhuma spec existente em openspec/specs/. -->

## Impact

- **UI (`apps/ui/src/`)**: `components/ui/media-thumb-card.tsx`, `core/platform/reload-guard.ts`, `main.tsx`.
- **Media & PPTX (`slices/media/ui/`, `slices/pptx/ui/`)**: `hooks/useMarqueeSelection.ts`, novo `hooks/marquee-selection-helpers.ts`, `hooks/useMediaGridController.ts`, `components/MediaGridCard.tsx`, `components/MediaGridToolbar.tsx`, `components/media-grid-panel-helpers.ts`, `types/media-grid-types.ts`, novo `components/LibrarySelectionBar.tsx`, `slices/pptx/ui/hooks/usePptxFilesController.ts` (`199/200`!), `slices/pptx/ui/components/PptxDeckRow.tsx`, `slices/pptx/ui/components/PptxFilesToolbar.tsx`, `slices/pptx/ui/components/PptxFilesPanel.tsx`, `slices/pptx/ui/types/pptx-files-types.ts`.
- **Navigation (`slices/navigation/ui/`)**: `components/DiagnosticsModal.tsx`, `__tests__/diagnostics-modal.test.tsx`.
- **Testes & Docs**: `apps/ui/src/core/platform/__tests__/reload-guard.test.ts`, testes de `useMarqueeSelection`/`MediaGridCard`/`PptxDeckRow`, `docs/FLOWS.md` (§3 item 2), `docs/RECURRING_ISSUES.md` e `docs/notes/notes.md`.
