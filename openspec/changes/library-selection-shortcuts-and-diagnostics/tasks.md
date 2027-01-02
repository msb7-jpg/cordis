# Tasks

## 1. `Ctrl/Cmd + A`, destaque de seleção e barra de contagem (`library-select-all-and-indicators`)

- [ ] 1.1 Extrair helpers puros (`SELECT_ALL_KEY = 'a' as const`, `isEditableTarget`, `hasOpenOverlay`, `isSelectAllShortcut`) para `slices/media/ui/hooks/marquee-selection-helpers.ts`, atualizar `slices/media/ui/hooks/useMarqueeSelection.ts` com `enableSelectAll?: boolean` e `selectAll` (usando `new Set(orderedIds)` e mantendo listener ativo mesmo com seleção vazia), e ativar `enableSelectAll: true` em `useMediaGridController.ts` e `usePptxFilesController.ts` (hoje `199/200` linhas efetivas), mantendo `useLiturgyMarquee.ts` com `false`.
- [ ] 1.2 Adicionar prop `selected?: boolean` em `apps/ui/src/components/ui/media-thumb-card.tsx` para renderizar `ring-2 ring-accent border-accent-strong` + badge checkmark sólido (`Surface tone="accent-solid" radius="full" padding="2xs"` + `Check`) agrupado com `topRight` (`flex items-center gap-1`); aplicar em `slices/media/ui/components/MediaGridCard.tsx` (visível mesmo em `variant="positive"`) e replicar em `slices/pptx/ui/components/PptxDeckRow.tsx` (sem `strokeWidth={1.75}` legado).
- [ ] 1.3 Criar `slices/media/ui/components/LibrarySelectionBar.tsx` (`CollapsibleRegion` + `<Surface tone="elevated" border="bottom" padding="x-sm">` + contador singular/plural + botão `"Limpar"`), e conectá-la via `{ state, actions }` em `MediaGridToolbar.tsx`/`media-grid-panel-helpers.ts`/`media-grid-types.ts` e `PptxFilesToolbar.tsx`/`PptxFilesPanel.tsx`/`pptx-files-types.ts`.
- [ ] 1.4 Cobrir `Ctrl+A` (seleção vazia, virtualizada, guarda em input/modal/`Ctrl+Shift+A`) e renderização do badge/barra com testes unitários em `slices/media/ui/__tests__/` e `slices/pptx/ui/__tests__/`.

## 2. `Ctrl/Cmd + J`, `DiagnosticsModal` e docs de ACL (`desktop-shortcuts-and-diagnostics-polish`)

- [ ] 2.1 Adicionar `DOWNLOADS_KEY = 'j' as const` em `apps/ui/src/core/platform/reload-guard.ts` e separar o bloqueio de aceleradores nativos do bloqueio de reload `PROD`-only em `apps/ui/src/main.tsx` para rodar também em Tauri dev e em `/projector`/`/stage`; atualizar `apps/ui/src/core/platform/__tests__/reload-guard.test.ts`.
- [ ] 2.2 Alterar o default de `isDevtoolsAvailable` para `false` em `slices/navigation/ui/components/DiagnosticsModal.tsx` e ocultar o botão `Inspecionar` quando indisponível; atualizar `slices/navigation/ui/__tests__/diagnostics-modal.test.tsx` (ausente quando `false`, habilitado quando `true`).
- [ ] 2.3 Atualizar `docs/RECURRING_ISSUES.md` (Seções 1 e 2.2 com a regra ACL 3 pontas do Tauri v2 e `tauri-acl.test.ts` `[ENFORCED: bun test]`; remover entrada obsoleta `DiagnosticsModal.tsx (212 lines)` na Seção 3).

## 3. Verificação integrada

- [ ] 3.1 Executar `make check` e confirmar exit code `0` sem novos warnings ou estouros de `max-lines`.
- [ ] 3.2 Validar manualmente no app desktop: `Ctrl+A` seleciona todos os itens da pasta sem afetar `SearchInput` ou `Ctrl+Shift+A`, cards selecionados exibem anel + checkmark (inclusive sobre item `No ar`/congelado), `LibrarySelectionBar` aparece e limpa sem esmagar a toolbar em `1024px`, `Ctrl+J` não abre Downloads no WebView2, e `Inspecionar` não aparece em build de produção.

## Workflow follow-up

- Atualizar `docs/FLOWS.md` (§3 item 2 sobre `Inspecionar` oculto quando indisponível) e remover os itens resolvidos de `docs/notes/notes.md`.
- Criar commit semântico e arquivar a change após validação.
