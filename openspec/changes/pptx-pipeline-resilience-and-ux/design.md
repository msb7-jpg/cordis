# Design

## Context

Veja `proposal.md` para motivação e escopo. Estado atual verificado no repositório:

- `slices/pptx/daemon/pptx-disk-scanner.ts` (161 linhas): `deckNeedsRerender()` (L49–60) verifica `!slide.imageUrl` e `!resolveRenderedSlideFile()` *antes* de `deck.renderEngine === TEXT_FALLBACK_ENGINE`; `collectDeckFiles()` percorre `readdirSync` sem ordenar.
- `slices/pptx/daemon/pptx-repository.ts` (348 linhas raw / ~242 código): `savePresentation()` (L125–126) faz `[validated, ...allDecks]`, `listAll()` devolve ordem bruta de armazenamento e `listFolders()` usa `.sort()` UTF-16.
- `slices/pptx/ui/hooks/pptx-files-helpers.ts` (116 linhas): `filterPptxDecks()` não ordena e `computeImmediateChildFolders()` usa `.sort()` UTF-16.
- `slices/pptx/daemon/routes/pptx-router.ts` (280/300 código): `renderDeckSlidesInPlace()` (L56–82) executa `prepareDeckRenderDir()` *antes* de chamar `renderPptxToSlideImages()`/`renderPdfToSlideImages()`; `handleRerender()` retorna `errorMessage(error)` cru em HTTP 500; `handleRescan()` bloqueia esperando todo o sync.
- `slices/pptx/daemon/pptx-renderer.ts` (279/300 código): `enqueuePptxRenderTask()` (L36–51) encadeia em uma `renderQueueTail` **não reentrante**; `renderWithLibreOffice()` (L250) usa `rmSync` sem retry.
- `slices/pptx/daemon/pptx-render-storage.ts` (170 linhas): `prepareDeckRenderDir()` e `removeDeckRenderDir()` usam `rmSync` sem retry/fallback.
- `slices/pptx/daemon/pptx-engine-detector.ts` (165 linhas): `detectPptxRenderCapabilities(forceRefresh = false)` (L142) nunca recebe `true` em nenhum chamador.
- `apps/ui/src/core/network/http-client.ts` (218 linhas): timeout padrão do `rawKy` é `8000ms` (L139).
- `apps/ui/src/App.tsx`: **não** envolve `<OperatorView>` em `<TooltipProvider>`; usa `<TooltipLayer />` global (L115) interceptando atributos `title`.
- `apps/ui/src-tauri/`: `tauri-plugin-shell = "2"` está no `Cargo.toml`, mas `@tauri-apps/plugin-opener` e `@tauri-apps/plugin-shell` não estão em `apps/ui/package.json` e `capabilities/default.json` não tem permissões `shell:*`.
- **Orçamento estrito de linhas efetivas (`eslint.config.js`)**: `apps/daemon/src/index.ts` (**120/120**!), `usePptxFilesController.ts` (**199/200**!), `PptxFilesPanel.tsx` (**189/200**), `ws-client.ts` (**190/200**), `pptx-router.ts` (**280/300**), `pptx-renderer.ts` (**279/300**), `PptxDeckRow.tsx` (173 código, **10/12 props**).

## Goals / Non-Goals

**Goals:**
- Estabilizar a ordem da lista e pastas PPTX/PDF com ordenação natural `pt-BR` determinística no backend e na UI.
- Eliminar colisões `EBUSY` e deadlocks na fila de renderização com retry/fallback de limpeza e mensagens amigáveis em português.
- Fornecer progresso ao vivo por deck e por slide (polling `outputDir` ~400ms) via WS `PPTX_RENDER_PROGRESS`, além de ações `"Re-renderizar Pendentes"` e `"Reprocessar Tudo"` sem timeout HTTP.
- Tornar o estado `text_fallback` compreensível para operadores não técnicos e abrir o link de download do LibreOffice no navegador padrão sem adicionar novas dependências.

**Non-Goals:**
- Adicionar dependências externas (ex.: `@tauri-apps/plugin-opener`, `chokidar`).
- Alterar o fluxo de ordenação de `MediaRepository` nesta change (pode ser alinhado depois; aqui focamos em PPTX/PDF).
- Reescrever os motores externos PowerPoint COM / LibreOffice Impress para emitir progresso via stdout (o polling no `outputDir` cobre ambos sem alterar subprocessos).

## Decisions

### 1. Comparador puro `pt-BR` + ordem correta em `deckNeedsRerender()`
- **Decisão**: Criar `comparePptxDecks` / `compareFolderNames` em `slices/pptx/contracts/` usando `Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true })` (ou `localeCompare('pt-BR', { sensitivity: 'base', numeric: true })`) com desempates `title` → `filename` → `id`. Aplicá-lo em `collectDeckFiles()`, `PptxRepository.listAll()`, `PptxRepository.listFolders()`, `filterPptxDecks()` e `computeImmediateChildFolders()`. Em `deckNeedsRerender()`, checar `deck.renderEngine === TEXT_FALLBACK_ENGINE` **antes** das verificações de `imageUrl`/arquivo ausente quando `renderedAt` já existe e `slides.length > 0`.
- **Racional**: Elimina imediatamente o loop de re-renderização de decks fallback + prepend reverso que gerava a alternância em duas ordens, e garante ordem idêntica entre daemon e UI independentemente da ordem de `data/pptx-decks.json`.
- **Alternativa descartada**: Ordenar apenas no frontend — rejeitada porque `readdirSync` e `pptx-decks.json` continuariam não determinísticos para CLI/outros clientes.

### 2. Coordenador único de fila (`pptx-render-coordinator.ts`) evitando deadlock
- **Decisão**: Extrair `slices/pptx/daemon/pptx-render-coordinator.ts` como dono único da fila serializada (concorrência `1`). Expor funções internas não enfileiradas de renderização em `pptx-renderer.ts` (ou aceitar hook `onBeforeRender` executado dentro do único `enqueuePptxRenderTask`), de forma que `prepareDeckRenderDir()` seja executado **exclusivamente dentro** da única tarefa da fila.
- **Armadilha crítica evitada**: Chamar `enqueuePptxRenderTask()` ao redor de `renderDeckSlidesInPlace()` enquanto `renderPptxToSlideImages()`/`renderPdfToSlideImages()` também enfileiram na mesma `renderQueueTail` causaria **deadlock permanente**.
- **Limpeza resiliente `EBUSY`**: Em `prepareDeckRenderDir()`, `removeDeckRenderDir()` e `finally` de `renderWithLibreOffice()`, usar `rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })`. Se ainda falhar com `EBUSY`/`EPERM` em `prepareDeckRenderDir()`, tentar `unlinkSync` nos arquivos filhos dentro de `deckDir` antes de prosseguir ou devolver erro traduzido via helper `formatPptxIoError(error)` (logando detalhes completos via `createLogger`).
- **Refresh de motores**: Passar `forceRefresh = true` a `detectPptxRenderCapabilities(true)` em re-render manual, re-render em lote, rescan e endpoint de refresh de capabilities.

### 3. Progresso `PPTX_RENDER_PROGRESS` por deck + polling de slides e endpoints não bloqueantes
- **Decisão**:
  - Definir `PptxRenderProgressSchema` em `slices/pptx/contracts/pptx-contracts.ts`:
    `{ status: 'idle' | 'rendering' | 'completed' | 'failed', activeDeckId: string | null, activeDeckTitle: string | null, currentSlide: number, totalSlides: number, completedDecks: number, totalDecks: number, queueRemaining: number, queuedDeckIds: string[], error?: string }`.
  - Durante a execução de um deck no coordenador, um `setInterval` (~400ms) conta arquivos de imagem gerados (`Slide*.png`/`page-*.png`/`slide-*.(png|jpg|webp)`) em `outputDir` usando `deck.slides.length` como `totalSlides` (sempre limpo em `finally`), emitindo `PPTX_RENDER_PROGRESS` via `ApiContext.publishPptxRenderProgress` → `boundServer.publish('screen-state', ...)`.
  - `POST /api/pptx/rerender-batch` recebe `{ mode: 'pending' | 'all' }` (Zod v4), enfileira os alvos em background e responde imediatamente (`202` / `{ ok: true, data: { queuedIds, total } }`). `POST /api/pptx/rescan` também dispara a fila de renderização em background sem bloquear a resposta HTTP (eliminando o timeout de `8000ms` do Ky).
  - Na UI: store `slices/pptx/ui/store/pptx-render-progress-store.ts` (`useSyncExternalStore`) alimentada por `wsStore.subscribePptxRenderProgress` (adição mínima em `ws-client.ts`, hoje em `190/200`); `useOperatorToastBridge.ts` invalida `pptxQueryKeys.all` quando um deck completa ou falha (e atualiza `workspaceItem` caso seja o deck aberto).
  - Criar `apps/ui/src/components/ui/progress.tsx` para evitar `style={{ width }}` em slice UI (`shadcn/no-inline-styles`).
  - Em `PptxFilesToolbar.tsx`, adicionar botão de lote com `PopoverMenu` contendo `"Re-renderizar Pendentes"` (ação principal) e `"Reprocessar Tudo"`.
  - Em `PptxDeckRow.tsx` (10/12 props): manter no máximo 12 props (ex.: reutilizar `isRerendering` + estado derivado `renderStatus?: 'idle' | 'queued' | 'rendering'` ou consultar store em um subcomponente interno sem estourar props), e aplicar `key={coverUrl ?? 'none'}` em `DeckCoverThumb` para resetar `isLoaded`/`hasError` quando a miniatura nova chegar.
  - Em `apps/daemon/src/index.ts` (`120/120` código!): manter mudança líquida de 0 linhas (compactando wiring ou passando publisher via `apiContext` já existente).

### 4. Tooltip compatível com `TooltipLayer` + `open_external_url` sem novas dependências
- **Decisão**:
  - Em `PptxDeckRow.tsx`, remover `pointer-events-none` e `aria-hidden="true"` do badge ⚠️ e adicionar `title` e `aria-label` explicativos para que o `<TooltipLayer />` global exiba o tooltip estilizado sem precisar montar `<TooltipProvider>` em cada teste.
  - Em `PptxFallbackBanner.tsx`, exibir copy amigável direto no componente (não depender de `pptxItem.renderWarning` legado salvo no JSON), incluir botão `"Baixar LibreOffice"` (`https://www.libreoffice.org/download/download-libreoffice/`), botão `"Como resolver"` abrindo um `<Modal>` curto com passo a passo e botão `"Re-renderizar"`.
  - No Tauri (`apps/ui/src-tauri/`), adicionar comando `open_external_url(url: String) -> Result<(), String>` validando estritamente prefixo `https://` e ausência de metacaracteres/controle, executando o navegador padrão diretamente (`explorer` no Windows, `xdg-open` no Linux, `open` no macOS). Registrar nos 3 arquivos exigidos por `slices/navigation/ui/__tests__/tauri-acl.test.ts`: `src/lib.rs`, `build.rs` e `capabilities/default.json` (`"allow-open-external-url"`).
  - Na UI, criar `apps/ui/src/core/platform/open-external-url.ts` tentando `invoke('open_external_url', { url })` quando em runtime Tauri e caindo em `window.open(url, '_blank', 'noopener,noreferrer')` no navegador ou em binários antigos.

## Risks / Trade-offs

- **[Risco] Limite de linhas em `usePptxFilesController.ts` (199/200) e `PptxFilesPanel.tsx` (189/200)** → Extrair lógica de barra de progresso e ações de lote para `PptxRenderProgressBar.tsx` e helpers dedicados (`pptx-render-progress-store.ts`, `pptx-batch-actions.ts`), reduzindo linhas do controller/painel.
- **[Risco] Deadlock acidental se algum caminho continuar chamando `enqueuePptxRenderTask` aninhado** → Adicionar teste unitário no coordenador disparando 2 re-renders concorrentes do mesmo deck + 1 lote e confirmando conclusão sem timeout e sem `EBUSY`.
- **[Risco] Polling de `outputDir` gerar overhead em SSD/HDD durante conversão** → Intervalo de `400ms` lendo apenas `readdirSync` de um único diretório (poucas dezenas de arquivos) e parado imediatamente no `finally`; sem impacto perceptível.
- **[Risco] Atualização de query em excesso a cada tick de slide** → Invalidar `pptxQueryKeys.all` **apenas** nas transições de conclusão/falha de deck, nunca a cada tick de `currentSlide`.
- **[Risco] `open_external_url` quebrar paridade ACL** → Validado automaticamente pelo teste `slices/navigation/ui/__tests__/tauri-acl.test.ts` em `make check`.
