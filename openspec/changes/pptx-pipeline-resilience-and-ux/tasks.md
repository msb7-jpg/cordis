# Tasks

## 1. Ordenação determinística (`pptx-deterministic-sorting`)

- [ ] 1.1 Criar comparadores puros `pt-BR` naturais (`sensitivity: 'base', numeric: true`, desempates `title` → `filename` → `id`) em `slices/pptx/contracts/` e aplicá-los em `collectDeckFiles()` (`pptx-disk-scanner.ts`), `PptxRepository.listAll()`/`listFolders()` (`pptx-repository.ts`), `filterPptxDecks()` e `computeImmediateChildFolders()` (`pptx-files-helpers.ts`).
- [ ] 1.2 Corrigir `deckNeedsRerender()` em `slices/pptx/daemon/pptx-disk-scanner.ts` para checar `renderEngine === 'text_fallback'` antes das verificações de `imageUrl`/arquivo ausente quando `renderedAt` já existe e `slides.length > 0`; atualizar `slices/pptx/daemon/__tests__/pptx-disk-scanner.test.ts` (incluindo fixture `fallbackDeck` L101–120) e verificar com `bun test slices/pptx/daemon/__tests__/pptx-disk-scanner.test.ts`.

## 2. Resiliência `EBUSY`, fila única sem deadlock e refresh de capabilities (`pptx-rerender-ebusy-resilience`)

- [ ] 2.1 Adicionar `maxRetries: 5, retryDelay: 100` às chamadas `rmSync` em `slices/pptx/daemon/pptx-render-storage.ts` e `slices/pptx/daemon/pptx-renderer.ts`, com fallback de limpeza arquivo-a-arquivo em `prepareDeckRenderDir()` caso `deckDir` esteja bloqueado; adicionar helper `formatPptxIoError` traduzindo `EBUSY`/`EPERM`/`EACCES`/`ENOENT` em português.
- [ ] 2.2 Extrair `slices/pptx/daemon/pptx-render-coordinator.ts` como dono único da fila serializada (concorrência `1`, sem reentrância na `renderQueueTail`), movendo `prepareDeckRenderDir()` para dentro da execução enfileirada e chamando `detectPptxRenderCapabilities(true)` em re-render manual, lote, rescan e refresh de capabilities; verificar com teste unitário disparando 2 re-renders concorrentes do mesmo deck sem deadlock nem `EBUSY`.

## 3. Progresso em tempo real e re-renderização em lote (`pptx-render-progress-and-batch`)

- [ ] 3.1 Adicionar `PptxRenderProgressSchema` em `slices/pptx/contracts/pptx-contracts.ts`, `publishPptxRenderProgress` em `apps/daemon/src/api/context.ts` e `apps/daemon/src/ws/ws-handler.ts`, e conectar o coordenador em `apps/daemon/src/index.ts` (respeitando o teto `120/120` linhas efetivas!).
- [ ] 3.2 Implementar polling de `outputDir` (~400ms, sempre limpo em `finally`) no coordenador para emitir `PPTX_RENDER_PROGRESS` com progresso de deck e slide; adicionar `POST /api/pptx/rerender-batch` (`{ mode: 'pending' | 'all' }`) e tornar `POST /api/pptx/rescan` não bloqueante em `slices/pptx/daemon/routes/pptx-router.ts` (evitando timeout de `8000ms` do Ky); cobrir com testes de rota.
- [ ] 3.3 Adicionar `PPTX_RENDER_PROGRESS` em `apps/ui/src/core/sync/ws-types.ts`, canal mínimo em `apps/ui/src/core/sync/ws-client.ts` (hoje `190/200` linhas efetivas), store `slices/pptx/ui/store/pptx-render-progress-store.ts`, e invalidação de `pptxQueryKeys.all` (e atualização de `workspaceItem`) em `apps/ui/src/core/hooks/useOperatorToastBridge.ts` ao concluir/falhar cada deck.
- [ ] 3.4 Criar primitive reutilizável `apps/ui/src/components/ui/progress.tsx` (sem inline styles em slice UI) e componente `slices/pptx/ui/components/PptxRenderProgressBar.tsx`; atualizar `slices/pptx/ui/services/pptx-service.ts`, `PptxFilesToolbar.tsx` (`"Re-renderizar Pendentes"` + `"Reprocessar Tudo"`), `PptxFilesPanel.tsx` (`189/200`), `usePptxFilesController.ts` (`199/200` — extrair helpers se necessário), e `PptxDeckRow.tsx` (`<= 12` props, `key={coverUrl ?? 'none'}` em `DeckCoverThumb`).

## 4. UX de `text_fallback` e abertura segura de URL externa (`pptx-fallback-ux`)

- [ ] 4.1 Adicionar comando Rust `open_external_url(url: String)` (validação estrita `https://`, sem shell injection) em `apps/ui/src-tauri/src/lib.rs`, `apps/ui/src-tauri/build.rs` e `apps/ui/src-tauri/capabilities/default.json` (`"allow-open-external-url"`), e criar `apps/ui/src/core/platform/open-external-url.ts` com fallback `window.open`; verificar com `bun test slices/navigation/ui/__tests__/tauri-acl.test.ts`.
- [ ] 4.2 Remover `pointer-events-none`/`aria-hidden="true"` do badge ⚠️ em `slices/pptx/ui/components/PptxDeckRow.tsx` e adicionar `title`/`aria-label` acessível para o `TooltipLayer` global; atualizar `slices/pptx/ui/__tests__/pptx-deck-row.test.tsx`.
- [ ] 4.3 Reescrever copy de `apps/ui/src/operator/components/PptxFallbackBanner.tsx` em linguagem não técnica (independente do `renderWarning` legado), adicionando `"Baixar LibreOffice"` via `openExternalUrl`, modal conciso `"Como resolver"` e mantendo `"Re-renderizar"`.

## 5. Verificação integrada

- [ ] 5.1 Executar `make check` e confirmar exit code `0` sem novos warnings ou estouro de `max-lines`.
- [ ] 5.2 Testar manualmente (ou via Playwright/daemon): recargas seguidas mantêm ordem estável `pt-BR`, re-render concorrente não gera `EBUSY`/deadlock, lote exibe barra de progresso + contagem de slides + thumbnails atualizadas ao vivo, tooltip ⚠️ funciona ao passar o mouse e `"Baixar LibreOffice"` abre no navegador padrão.

## Workflow follow-up

- Atualizar `docs/ARCHITECTURE.md`, `docs/BUSINESS_RULES.md` (`BR-PPTX-01`/`02`), `docs/FLOWS.md` (§4.2) e remover os 4 itens resolvidos de `docs/notes/notes.md`.
- Criar commit semântico e arquivar a change após validação.
