# Design

## Context

Veja `proposal.md` para motivação e escopo. Estado atual inspecionado no repositório:

- `apps/daemon/src/api/cli-access-guard.ts`: `authorizeSharedMutation` verifica `isLoopbackRequest && hasValidOperatorSession`, depois `hasValidOperatorRemoteToken` e, se ambos falharem, delega diretamente para `authorizeCliMutation` — que devolve `CLI_DISABLED` (`"CLI desativada. Ative em Ferramentas → Linha de Comando (CLI)."`).
- `apps/daemon/src/ws/ws-handler.ts`: envia `operatorSessionNonce` apenas quando `socket.data.clientType === 'operator' && Boolean(socket.data.isLoopback)`.
- `apps/ui/src/core/sync/ws-client.ts` / `apps/ui/src/core/network/http-client.ts`: o nonce é salvo em variável em memória (`activeOperatorSessionNonce`) e anexado em `X-Cordis-Ui-Session` no hook `beforeRequest` do Ky (`^2.2.0`).
- `slices/navigation/ui/components/OutputControlsToolbar.tsx`: os 4 botões usam `w-32`/`w-40` e `flex-wrap`, quebrando para 2 linhas em painéis estreitos.
- `slices/pptx/ui/components/PptxFilesPanel.tsx`: usa `grid grid-cols-1 gap-2 @[280px]:grid-cols-2`, enquanto `slices/media/ui/components/MediaVirtualizedRows.tsx` e `MediaGridStatusView.tsx` usam `grid grid-cols-2 gap-2`.
- `slices/pptx/daemon/pptx-disk-scanner.ts`: pula qualquer caminho em `knownPaths`; `slices/pptx/daemon/routes/pptx-router.ts` (`handleRescan`) só chama `renderDeckSlidesInPlace` para `newDecks` e não há varredura no startup em `apps/daemon/src/index.ts`.
- `apps/ui/src/components/ui/modal.tsx` e `apps/ui/src/operator/components/OperatorModalsStack.tsx` / `OperatorStageModals.tsx`: cada `<Modal>` aberto registra seu próprio `window.addEventListener('keydown', ...)` sem noção de pilha (um único `Escape` fecha múltiplas camadas), e os hosts mantêm todos os ~20 modais montados permanentemente com `isOpen={false}`, preservando `useSignal`/sub-modais/drawers (como `isObsConfigOpen`, `isLumikitConfigOpen`, `isFlowsDrawerOpen` em `Automações`).
- `slices/automation/ui/components/AutomationAddNodeMenu.tsx`: a lista interna usa `max-h-128` (`512px`), maior que o espaço disponível abaixo da toolbar dentro do modal `fixed-xl` (`overflow-hidden`), cortando os últimos itens mesmo com scroll.
- `tauri.conf.json` (janela `main`) e `slices/media/ui/components/MediaGridPanel.tsx`: a janela `main` não define `dragDropEnabled: false` (no Tauri v2 o padrão é `true`, interceptando o drop nativo do SO antes de disparar o `onDrop` HTML5 do WebView).

## Goals / Non-Goals

**Goals:**
- Eliminar o falso erro de `"CLI desativada"` na UI do operador ao operar rotas compartilhadas como `/api/stage/timer`.
- Padronizar a grade de 2 colunas em uma única abstração reutilizável para `MediaVirtualizedRows`, `MediaGridStatusView` e `PptxFilesPanel`.
- Garantir que `OutputControlsToolbar` recolha texto + `<Kbd>` para ícone-apenas via container query antes de quebrar linha.
- Garantir que `pptx-disk-scanner` + `handleRescan` + startup do daemon processem tanto decks novos adicionados manualmente pelo explorador de arquivos quanto decks já registrados sem miniatura renderizada.

**Non-Goals:**
- Alterar o modelo de segurança de CLI (CLI continua opt-in e restrita a loopback + janela do operador aberta).
- Adicionar novas dependências externas (ex.: file watchers como `chokidar`).
- Alterar o motor de renderização PPTX/PDF em si (`pptx-renderer.ts`) além de reutilizar `renderDeckSlidesInPlace`.

## Decisions

### 1. Diagnóstico explícito em `authorizeSharedMutation` e sincronização do nonce
- **Decisão**: Manter a exigência de loopback + nonce válido para mutações da UI, mas:
  - Garantir que `authorizeSharedMutation` só retorne `CLI_DISABLED` quando não houver tentativa de UI ou quando o fluxo de CLI se aplicar explicitamente; se o caller estiver em loopback sem header `X-Cordis-Ui-Session` (ou com nonce obsoleto), verificar se a mensagem de erro diferencia claramente sessão da UI não sincronizada vs. CLI desativada (ou manter compatibilidade com testes de CLI via header explícito/comportamento existente em `cli-access-guard.test.ts` — validando todos os testes existentes de `cli-access-guard` e `cli-integration`).
  - No frontend, garantir que `httpClient` sempre envie `X-Cordis-Ui-Session` assim que `SYNC_STATE` chegar e investigar/testar reconexão após restart do daemon.
- **Alternativa descartada**: Desabilitar a checagem de nonce em loopback para rotas `/api/stage/*` — rejeitado porque permitiria que qualquer script local mutasse o palco com a CLI desativada.

### 2. Abstração compartilhada `LibraryMediaGrid` em `apps/ui/src/components/ui/` (ou `slices/media/ui/components/`)
- **Decisão**: Criar um componente simples e tipado (ex.: `LibraryGrid` em `apps/ui/src/components/ui/library-grid.tsx` ou export compartilhado sem violar `eslint-plugin-boundaries`) encapsulando a grade `grid grid-cols-2 gap-2` com `className` opcional para `pb-2` e demais ajustes de linha virtualizada.
- **Racional**: Como `slices/pptx/ui` já consome `FolderPreviewCard` de `@slices/media/ui/components/`, mas `apps/ui/src/components/ui/` é a camada neutra de primitives visuais sem acoplamento entre fatias, colocar `LibraryGrid` (ou `MediaGridLayout`) em `apps/ui/src/components/ui/` mantém as fronteiras de camada (`AGENTS.md`) limpas e reutilizáveis por `MediaVirtualizedRows`, `MediaGridStatusView` e `PptxFilesPanel`.
- **Alternativa descartada**: Copiar `grid grid-cols-2 gap-2` manualmente em `PptxFilesPanel.tsx` — rejeitado porque o usuário pediu explicitamente uma abstração para padronizar e evitar nova divergência.

### 3. Container query na `OutputControlsToolbar`
- **Decisão**: Envolver a `OutputControlsToolbar` com `@container` (no wrapper pai adequado ou dentro da própria barra) e trocar as larguras fixas `w-32`/`w-40` por padding/largura adaptativa: abaixo do breakpoint do container (ex.: `@[520px]`/`@[480px]` — calibrado via Storybook/Playwright), ocultar o `<span>` do rótulo e o `<Kbd>` com `hidden @[...px]:inline`, preservando `aria-label` e `title` (`"${control.label} (${control.kbd})"`).
- **Alternativa descartada**: Permitir `flex-wrap` e ajustar altura do cabeçalho — rejeitado porque desperdiça altura vertical do operador e contraria o padrão já validado em `MediaGridToolbar.tsx`.

### 4. Reprocessamento idempotente em `pptx-disk-scanner` + startup não-bloqueante
- **Decisão**: Estender `slices/pptx/daemon/pptx-disk-scanner.ts` com uma função pura/testável `findDecksNeedingRerender(pptxRepo, options)` (ou retornar `{ created, pendingRerender }` de `scanDiskForChanges`):
  - Um deck existente precisa de re-render quando `deck.filePath` existe em disco **E** qualquer uma das condições é verdadeira:
    1. `!deck.renderedAt`;
    2. `deck.slides.length === 0` ou algum slide não tem `imageUrl`;
    3. o arquivo físico renderizado do primeiro slide (via `resolveRenderedSlideFile`) não existe em disco;
    4. `deck.renderEngine === 'text_fallback'` e `detectPptxRenderCapabilities()` indica um motor real disponível.
  - Reutilizar `renderDeckSlidesInPlace` em `handleRescan` tanto para `created` quanto para `pendingRerender` (com tratamento de erro por deck e log estruturado via `createLogger('pptx-disk-scanner')` para não abortar o lote inteiro se um arquivo estiver corrompido).
  - Disparar a varredura de forma assíncrona e não-bloqueante no startup do daemon (`apps/daemon/src/index.ts`), protegida contra execução concorrente (lock em memória `let activeSyncPromise: Promise<void> | null = null`).
- **Alternativa descartada**: Re-renderizar sempre todos os decks a cada rescan — rejeitado por custo de CPU/I/O desnecessário em acervos grandes.

### 5. Abstração global de pilha (`modalStack`) e unmount pós-exit em `modal.tsx` + altura dinâmica no `AutomationAddNodeMenu`
- **Decisão**:
  - **Pilha global de modais em `apps/ui/src/components/ui/modal.tsx`**: manter uma pilha em memória (`modalStack: string[]`) onde cada `<Modal>` empurra seu `id` (`useId`) ao abrir e remove ao fechar/desmontar. O listener de `Escape` só dispara `onClose()` quando `modalStack[modalStack.length - 1] === modalId` e `!hasOpenNestedPopup()`.
  - **Unmount automático após animação de saída**: criar um pequeno wrapper reutilizável (aproveitando `RetainedOverlay` existente em `apps/ui/src/components/ui/motion/` ou callback `onExitComplete` do `AnimatePresence`) e aplicá-lo nos hosts `OperatorModalsStack.tsx` e `OperatorStageModals.tsx` para que nenhum modal permaneça montado com `isOpen={false}` após terminar o exit. Isso reseta automaticamente sub-modais, drawers, abas e filtros em **todos** os modais sem `useEffect` de reset manual.
  - **Limpeza em `useAutomationModal.ts`**: remover o listener redundante de `Escape` manual (`!dialogStore.isOpen() && !isObsConfigOpen.value && !isLumikitConfigOpen.value`) agora coberto pela pilha global de `Modal`.
  - Em `AutomationAddNodeMenu.tsx`, substituir `max-h-128` por uma altura limitada ao espaço disponível no modal/viewport (ex.: `max-h-[min(22rem,calc(100vh-14rem))]` ou via cálculo de espaço no popover) e garantir `pb-2` para respiro visual no último item.
- **Alternativa descartada**: Adicionar `useEffect` de reset individual em `AutomationModal` e repetir em cada um dos outros ~20 modais — rejeitado porque é frágil e volta a quebrar no próximo modal criado.
- **Alternativa descartada**: Desmontar instantaneamente com `isOpen && <Modal />` sem reter exit — rejeitado porque cortaria a animação de fechamento.
- **Alternativa descartada**: Remover `overflow-hidden` do `Modal` pai — rejeitado porque quebraria o clipping de bordas arredondadas e do canvas ReactFlow.

### 6. Drag-and-drop de arquivos do SO no Tauri v2 e no browser
- **Decisão**: Verificar o comportamento real no app desktop com `dragDropEnabled: false` na janela `main` em `tauri.conf.json` para permitir que o `onDrop` HTML5 (`event.dataTransfer.files`) funcione nativamente em `MediaGridPanel` e `PptxFilesPanel`, mantendo a checagem `isInternalCordisDrag(event.dataTransfer)`. Caso alguma plataforma Linux/WebKitGTK ainda bloqueie `dataTransfer.files` com `dragDropEnabled: false`, implementar listener `onDragDropEvent` apenas na camada Tauri como alternativa.
- **Alternativa descartada**: Adicionar dependência de DnD externa — rejeitado (proibido sem aprovação e desnecessário).

## Risks / Trade-offs

- **[Risco] Re-render no startup atrasar ou pesar em CPU com muitos `.pptx` grandes** → Executar em background (não bloqueia bind HTTP/WS), sequencialmente por deck, pulando decks saudáveis já renderizados e usando lock em memória contra rescans simultâneos.
- **[Risco] Alterar `authorizeSharedMutation` quebrar testes existentes de `cli-access-guard`** → Preservar o contrato dos testes existentes (`cli-access-guard.test.ts` e `cli-integration.test.ts`) e verificar via `bun test` + `make check`.
- **[Risco] Breakpoint `@container` da `OutputControlsToolbar` muito cedo ou muito tarde** → Calibrar medindo a largura real dos 4 botões com label + `<Kbd>` e validar visualmente no Playwright/resize.
- **[Risco] Comportamento diferente de `dragDropEnabled: false` entre Linux WebKitGTK e Windows WebView2 no Tauri v2** → Validar o drop real de arquivos no app desktop após alterar `tauri.conf.json` e conferir que o drag interno (`isInternalCordisDrag`) continua funcionando sem interferência.
