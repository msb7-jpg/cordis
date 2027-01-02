# Proposal

## Why

As notas em `docs/notes/notes.md` e a inspeção do pipeline PPTX/PDF revelaram quatro falhas concretas que prejudicam confiabilidade e UX na aba **Arquivos**:

1. **Ordenação alternando entre duas ordens a cada recarga**: `deckNeedsRerender()` (`slices/pptx/daemon/pptx-disk-scanner.ts`) checa `!slide.imageUrl` e arquivo ausente *antes* de `renderEngine === 'text_fallback'`, re-renderizando decks fallback a cada boot/rescan mesmo sem motor real instalado; como `PptxRepository.savePresentation()` faz prepend (`[validated, ...allDecks]`), a lista se inverte (`[A, B, C]` ↔ `[C, B, A]`) a cada reinício. Além disso, `readdirSync`, `listAll()`, `listFolders()` e `filterPptxDecks()` não usam ordenação natural `pt-BR`.
2. **Erro cru `EBUSY` ao re-renderizar PPTX**: `prepareDeckRenderDir()` roda *fora* da fila serializada `enqueuePptxRenderTask` em `pptx-router.ts`, colidindo com jobs em execução, e usa `rmSync` sem retries nem fallback de limpeza de arquivos. Erros crus do SO chegam diretamente ao banner vermelho (`PptxFallbackBanner.tsx`), e `detectPptxRenderCapabilities()` fica em cache eternamente sem `forceRefresh`.
3. **Ausência de progresso em tempo real e re-renderização em lote**: O daemon processa apresentações silenciosamente em fila serializada, `POST /api/pptx/rescan` bloqueia de forma síncrona (estourando o timeout de `8000ms` do `httpClient`), não existe ação de lote (`Re-renderizar Pendentes` / `Reprocessar Tudo`) na toolbar e `DeckCoverThumb` não reseta `isLoaded`/`hasError` quando `coverUrl` muda.
4. **UX confusa para modo `text_fallback`**: O ícone ⚠️ em `PptxDeckRow.tsx` tem `pointer-events-none` e `aria-hidden="true"` (sem tooltip), `PptxFallbackBanner.tsx` exibe strings técnicas persistidas (`mutool/pdftoppm`, `motor de renderização`) e não oferece link direto para baixar o LibreOffice nem comando nativo Tauri para abrir URLs externas no navegador padrão.

## What Changes

- **Ordenação determinística `pt-BR` natural (`pptx-deterministic-sorting`)**:
  - Corrigir `deckNeedsRerender()` para avaliar `renderEngine === 'text_fallback'` antes da checagem de imagens ausentes quando já há `renderedAt` e `slides.length > 0`.
  - Criar comparador puro compartilhado em `slices/pptx/contracts/` (`localeCompare(..., 'pt-BR', { sensitivity: 'base', numeric: true })` com desempates `title` → `filename` → `id`) e aplicá-lo em `collectDeckFiles()`, `PptxRepository.listAll()`/`listFolders()`, `filterPptxDecks()` e `computeImmediateChildFolders()`.
- **Resiliência `EBUSY`, fila única sem deadlock e refresh de capabilities (`pptx-rerender-ebusy-resilience`)**:
  - Extrair `slices/pptx/daemon/pptx-render-coordinator.ts` como dono único da fila serializada (evitando deadlock na `renderQueueTail` não reentrante) e mover `prepareDeckRenderDir()` para *dentro* da tarefa enfileirada.
  - Adicionar `maxRetries: 5, retryDelay: 100` em `rmSync` (`pptx-render-storage.ts` e `pptx-renderer.ts`) com fallback de remoção por arquivo caso o diretório raiz esteja bloqueado no Windows.
  - Traduzir erros `EBUSY`/`EPERM`/`EACCES`/`ENOENT` em mensagens amigáveis em português nos endpoints HTTP, registrando o erro técnico via `createLogger`.
  - Passar `forceRefresh = true` a `detectPptxRenderCapabilities()` em re-render manual, re-render em lote, rescan e refresh de capabilities.
- **Progresso em tempo real e re-renderização em lote (`pptx-render-progress-and-batch`)**:
  - Adicionar `PptxRenderProgressSchema` em `slices/pptx/contracts/pptx-contracts.ts` e emitir eventos WS `PPTX_RENDER_PROGRESS` no canal `'screen-state'` com progresso por arquivo e contagem de slides via polling no `outputDir` (~400ms durante subprocesso).
  - Criar `POST /api/pptx/rerender-batch` (`{ mode: 'pending' | 'all' }`) e tornar `POST /api/pptx/rescan` não bloqueante (retornando imediatamente com `queuedIds`/`total`, eliminando o timeout de `8000ms` do Ky).
  - Criar store `slices/pptx/ui/store/pptx-render-progress-store.ts`, primitive `apps/ui/src/components/ui/progress.tsx`, barra `PptxRenderProgressBar.tsx` e ação de lote na `PptxFilesToolbar.tsx` (`"Re-renderizar Pendentes"` + `"Reprocessar Tudo"`).
  - Exibir estado de loading/na fila nos cards (`PptxDeckRow.tsx`, mantendo `<= 12` props) e resetar `DeckCoverThumb` ao trocar `coverUrl`.
  - Invalidar `pptxQueryKeys.all` via `useOperatorToastBridge.ts` ao concluir/falhar cada deck (atualizando `workspaceItem` se o deck inspecionado acabar de renderizar).
- **UX amigável de `text_fallback` e abertura segura de URL externa (`pptx-fallback-ux`)**:
  - Remover `pointer-events-none` e `aria-hidden="true"` do badge ⚠️ em `PptxDeckRow.tsx` e adicionar `title`/`aria-label` acessível para integração automática com o `TooltipLayer` global.
  - Substituir texto técnico persistido em `PptxFallbackBanner.tsx` por mensagem clara em português, botão `"Baixar LibreOffice"` (`https://www.libreoffice.org/download/download-libreoffice/`), opção `"Como resolver"` e `"Re-renderizar"`.
  - Adicionar comando Rust Tauri `open_external_url(url: String)` (validando `https://` estrito, zero novas dependências) com paridade ACL nas 3 pontas (`lib.rs`, `build.rs`, `capabilities/default.json`) e wrapper `apps/ui/src/core/platform/open-external-url.ts` com fallback `window.open`.

## Capabilities

### New Capabilities
- `pptx-deterministic-sorting`: Garante ordenação alfabética natural (`pt-BR`) estável e determinística na lista de apresentações e pastas PPTX/PDF, eliminando a inversão entre dois estados a cada reinício/rescan.
- `pptx-rerender-ebusy-resilience`: Serializa `prepareDeckRenderDir` dentro da fila única de renderização sem deadlock, adiciona retry/fallback para bloqueios `EBUSY` do Windows, sanitiza erros de I/O em português e atualiza cache de motores de renderização ao reprocessar manualmente.
- `pptx-render-progress-and-batch`: Emite progresso em tempo real (`PPTX_RENDER_PROGRESS`) por deck e por slide via polling do diretório de saída, torna rescan/lote assíncronos sem timeout HTTP e adiciona ações `"Re-renderizar Pendentes"` e `"Reprocessar Tudo"` com feedback nos cards e barra de progresso.
- `pptx-fallback-ux`: Melhora clareza do estado `text_fallback` com tooltip no card, mensagem não técnica, passo a passo opcional e abertura segura do link de download do LibreOffice no navegador padrão (Tauri e web).

### Modified Capabilities
<!-- Nenhuma spec existente em openspec/specs/. -->

## Impact

- **Contratos (`slices/pptx/contracts/`)**: `pptx-contracts.ts` (`PptxRenderProgressSchema`) e novo helper puro de ordenação natural.
- **Daemon (`slices/pptx/daemon/`, `apps/daemon/src/`)**: novo `pptx-render-coordinator.ts`, `pptx-disk-scanner.ts`, `pptx-repository.ts`, `pptx-render-storage.ts`, `pptx-renderer.ts`, `pptx-engine-detector.ts`, `routes/pptx-router.ts`, `apps/daemon/src/api/context.ts`, `apps/daemon/src/ws/ws-handler.ts`, `apps/daemon/src/index.ts` (atenção ao teto `120/120` linhas efetivas!).
- **Tauri Desktop (`apps/ui/src-tauri/`)**: `src/lib.rs`, `build.rs`, `capabilities/default.json` (+ novo comando `open_external_url`).
- **UI (`apps/ui/src/`, `slices/pptx/ui/`)**: novo `apps/ui/src/components/ui/progress.tsx`, `apps/ui/src/core/platform/open-external-url.ts`, `apps/ui/src/core/sync/ws-types.ts`, `apps/ui/src/core/sync/ws-client.ts`, `apps/ui/src/core/hooks/useOperatorToastBridge.ts`, `apps/ui/src/operator/components/PptxFallbackBanner.tsx`, `apps/ui/src/operator/components/PptxWorkspacePanel.tsx`, novo `slices/pptx/ui/store/pptx-render-progress-store.ts`, novo `slices/pptx/ui/components/PptxRenderProgressBar.tsx`, `slices/pptx/ui/components/PptxDeckRow.tsx`, `slices/pptx/ui/components/PptxFilesPanel.tsx`, `slices/pptx/ui/components/PptxFilesToolbar.tsx`, `slices/pptx/ui/hooks/usePptxFilesController.ts`, `slices/pptx/ui/hooks/pptx-files-helpers.ts`, `slices/pptx/ui/services/pptx-service.ts`.
- **Testes & Docs**: `pptx-disk-scanner.test.ts`, testes de `pptx-render-coordinator`/`pptx-router`/`pptx-deck-row`/`tauri-acl.test.ts`, além de `docs/ARCHITECTURE.md`, `docs/BUSINESS_RULES.md` (`BR-PPTX-01`/`02`), `docs/FLOWS.md` (§4.2) e `docs/notes/notes.md`.
