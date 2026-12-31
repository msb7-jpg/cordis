# Tasks

## 1. Autorização de sessão do operador (`operator-session-auth`)

- [x] 1.1 Diagnosticar o fluxo `ws-client.ts` → `http-client.ts` → `ws-handler.ts` → `cli-access-guard.ts` para reproduzir por que `POST /api/stage/timer` retornou `CLI desativada` na UI desktop (ex.: nonce ausente após reconexão ou `isLoopback` falso no upgrade) e corrigir a causa raiz em `apps/ui/src/core/` ou `apps/daemon/src/`; verificar com teste unitário/integração simulando sessão da UI com `cli.enabled = false`.
- [x] 1.2 Ajustar `authorizeSharedMutation` em `apps/daemon/src/api/cli-access-guard.ts` para diferenciar erro de sessão da UI ausente/expirada de erro de CLI desativada (preservando os testes existentes de CLI) e atualizar `apps/daemon/src/api/__tests__/cli-access-guard.test.ts` e `slices/stage/daemon/__tests__/stage-engine.test.ts`; verificar com `bun test apps/daemon/src/api/__tests__/cli-access-guard.test.ts slices/stage/daemon/__tests__/stage-engine.test.ts`.

## 2. Abstração compartilhada de grade 2 colunas (`library-grid-and-toolbar-responsiveness`)

- [x] 2.1 Criar o primitive compartilhado de grade (`LibraryGrid` ou equivalente) em `apps/ui/src/components/ui/` encapsulando `grid grid-cols-2 gap-2` com suporte a `className` opcional e story co-localizada; verificar que respeita `AGENTS.md` (limites de camada e tamanho) e renderiza corretamente via `bunx storybook tools docs list` ou teste unitário.
- [x] 2.2 Adotar o primitive compartilhado em `slices/media/ui/components/MediaVirtualizedRows.tsx`, `slices/media/ui/components/MediaGridStatusView.tsx` e `slices/pptx/ui/components/PptxFilesPanel.tsx` (removendo o `@[280px]:grid-cols-2` divergente do PPTX); verificar com testes unitários dos painéis e conferência visual de que todas as abas (`Imagens`, `Vídeos`, `Áudio`, `Arquivos`) permanecem em 2 colunas mesmo abaixo de `280px`.

## 3. Barra de controles de saída responsiva (`library-grid-and-toolbar-responsiveness`)

- [x] 3.1 Refatorar `slices/navigation/ui/components/OutputControlsToolbar.tsx` usando `@container` para recolher rótulos e badges `<Kbd>` abaixo do breakpoint mínimo do container (mantendo apenas ícones, `aria-label` e `title` em uma única linha, sem `w-32`/`w-40` fixos); verificar com teste unitário/Playwright ou redimensionamento confirmando que `Congelar` não quebra para uma segunda linha.
- [x] 3.2 Corrigir o link de imagem `iresponsivity-breaking-in-actions.png` → `responsivity-breaking-in-actions.png` em `docs/notes/notes.md` e conferir que todos os links de imagens em `docs/notes/notes.md` apontam para arquivos existentes.

## 4. Descoberta e reprocessamento completo de PPTX/PDF (`pptx-disk-sync-and-rerender`)

- [x] 4.1 Estender `slices/pptx/daemon/pptx-disk-scanner.ts` com detecção de decks já registrados que precisam de re-render (sem `renderedAt`, sem `imageUrl`, arquivo físico de slide ausente ou `renderEngine === 'text_fallback'` com motor real disponível), usando `createLogger('pptx-disk-scanner')` e tratamento de erro por deck; atualizar `slices/pptx/daemon/__tests__/pptx-disk-scanner.test.ts` e verificar com `bun test slices/pptx/daemon/__tests__/pptx-disk-scanner.test.ts`.
- [x] 4.2 Atualizar `handleRescan` em `slices/pptx/daemon/routes/pptx-router.ts` para re-renderizar tanto os `created` quanto os `pendingRerender` com proteção contra execução concorrente, e disparar uma varredura inicial não-bloqueante no startup de `apps/daemon/src/index.ts`; verificar com testes de rota cobrindo deck novo, deck sem miniatura e deck saudável ignorado.

## 5. Abstração global de pilha/ciclo de vida de modais e overflow em Automações (`modal-state-and-overflow`)

- [x] 5.1 Adicionar gerenciamento de pilha (`modalStack`) em `apps/ui/src/components/ui/modal.tsx` para que `Escape` feche exclusivamente o modal no topo da pilha (mantendo `!hasOpenNestedPopup()`), e adicionar/reutilizar o helper de unmount pós-exit (baseado em `RetainedOverlay` / `onExitComplete`) para desmontar o conteúdo de modais fechados após a animação; verificar com teste unitário cobrindo pilha de 2 modais com `Escape` sequencial.
- [x] 5.2 Adotar o unmount pós-exit em `apps/ui/src/operator/components/OperatorModalsStack.tsx` e `apps/ui/src/operator/components/OperatorStageModals.tsx` e remover o listener manual redundante de `Escape` em `slices/automation/ui/hooks/useAutomationModal.ts`; verificar com teste unitário que abrir `Automações` → abrir `ObsConnectionModal` → `Escape` fecha só OBS → fechar `Automações` e reabrir traz estado limpo.
- [x] 5.3 Ajustar a altura máxima e o scroll da lista em `slices/automation/ui/components/AutomationAddNodeMenu.tsx` (substituindo `max-h-128` por limite compatível com `fixed-xl`/viewport e padding inferior) para que o último item (`Notificar`) seja totalmente visível ao rolar; verificar em viewport/Playwright.

## 6. Drag-and-drop do explorador de arquivos do SO (`os-file-drop-upload`)

- [x] 6.1 Verificar e ajustar `dragDropEnabled: false` na janela `main` do `tauri.conf.json` (e checar o fluxo `onDragOver`/`onDrop` em `slices/media/ui/components/MediaGridPanel.tsx` e `slices/pptx/ui/components/PptxFilesPanel.tsx`), preservando `isInternalCordisDrag`; verificar manualmente no app desktop arrastando um arquivo do explorador para a grade de mídias e confirmando que o upload dispara sem quebrar o drag interno.

## 7. Verificação integrada

- [x] 7.1 Executar `make check` e confirmar que `tsc --noEmit`, `biome format`, `eslint`, `fallow` e `bun test` passam com exit code `0` e sem novos warnings.
- [ ] 7.2 Executar `make test-e2e` ou validar manualmente no app (com um `.pptx` real sem miniatura em `assets/media/files/`) que os slides existentes são reprocessados e exibem miniaturas em grade de 2 colunas, que a barra `F1`–`F4` não quebra linha, que o cronômetro liga sem erro de CLI, que o sub-modal do OBS reseta ao fechar `Automações`, que o scroll do `+ Adicionar Nó` vai até o fim e que o drop do explorador de arquivos faz upload.

## Workflow follow-up

- Atualizar `docs/FLOWS.md` / `docs/BUSINESS_RULES.md` se algum fluxo visível ao usuário mudar e criar commit semântico após a validação.
- Arquivar a change com `openspec-archive-change` quando todas as tarefas estiverem concluídas.
