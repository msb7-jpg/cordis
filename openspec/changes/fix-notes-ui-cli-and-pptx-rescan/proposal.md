# Proposal

## Why

As notas recentes de revisão em `docs/notes/notes.md` e o teste real de arquivos `.pptx` expuseram quatro atritos concretos no fluxo do operador:

1. Ao acionar o cronômetro na UI desktop, o operador recebe o erro enganoso `"CLI desativada. Ative em Ferramentas → Linha de Comando (CLI)."` porque `authorizeSharedMutation` cai no fallback de CLI quando o nonce de sessão da UI (`X-Cordis-Ui-Session`) não é validado.
2. A barra de ações rápidas (`Blackout F1`, `Ocultar Letra F2`, `Papel de Parede F3`, `Congelar F4`) quebra para duas linhas em painéis estreitos, em vez de recolher para ícone apenas como a barra da grade de mídias.
3. Os cards de apresentações (`.pptx`/`.pdf`) colapsam para uma única coluna larga abaixo de `280px`, divergindo do padrão visual de duas colunas usado por Imagens, Vídeos e Áudios.
4. O `pptx-disk-scanner` apenas registra arquivos `.pptx`/`.pdf` nunca vistos no `pptxRepo` durante `POST /api/pptx/rescan` manual, deixando decks já adicionados sem miniaturas renderizadas (e sem varredura automática ao iniciar o daemon).
5. Em todos os modais compostos (ex.: `Automações` → `ObsConnectionModal` / `LumikitConnectionModal`), há dois problemas sistêmicos: `modal.tsx` registra um listener global de `Escape` em cada modal aberto (sem pilha de topo) e `OperatorModalsStack`/`OperatorStageModals` mantêm todos os modais permanentemente montados com `isOpen={false}`, preservando sub-modais, drawers, abas e buscas em memória ao reabrir.
6. O menu suspenso `+ Adicionar Nó` em `AutomationModal` usa altura fixa (`max-h-128`) que excede o espaço útil dentro do modal `fixed-xl`, cortando os últimos itens mesmo com scroll.
7. Arrastar arquivos do explorador de arquivos do sistema operacional para a grade de mídias/arquivos não dispara o upload no app desktop (Tauri v2 tem `dragDropEnabled: true` por padrão, interceptando o `onDrop` HTML5 do WebView).

## What Changes

- **Autorização clara em mutações compartilhadas (UI vs. CLI)**: Separar e diagnosticar a validação de sessão da UI do operador em `authorizeSharedMutation` para que falhas de sessão/nonce na interface desktop nunca devolvam o erro de CLI desativada, garantindo também que a UI sempre receba e reenvie o `X-Cordis-Ui-Session` após conexão/reconexão WebSocket.
- **Barra de controles de saída responsiva**: Adaptar `OutputControlsToolbar` com container query (`@container`) para ocultar labels e badges `<Kbd>` abaixo do breakpoint mínimo do container (preservando ícone, `title` e `aria-label`), replicando o comportamento de `MediaGridToolbar`.
- **Abstração compartilhada de grade de mídia e arquivos**: Extrair uma abstração reutilizável de grade de duas colunas (`MediaLibraryGrid` ou primitive equivalente em `apps/ui/src/components/ui/` / helper compartilhado) e adotá-la em `PptxFilesPanel`, `MediaVirtualizedRows` e `MediaGridStatusView` para padronizar visual e espaçamento entre Imagens, Vídeos, Áudios e Arquivos.
- **Varredura e reprocessamento completo de PPTX/PDF**: Atualizar `pptx-disk-scanner` e `POST /api/pptx/rescan` (além da varredura inicial não-bloqueante no startup do daemon) para:
  - registrar novos arquivos `.pptx`/`.pdf` adicionados manualmente pelo explorador de arquivos em `assets/media/files/`;
  - reprocessar/re-renderizar decks já rastreados que estejam sem `renderedAt`, sem `imageUrl`, com arquivo de slide ausente em disco ou presos em `renderEngine === 'text_fallback'` quando um motor de renderização real estiver disponível.
- **Abstração global de pilha e ciclo de vida para todos os modais**: Adicionar gerenciamento de pilha (`modalStack`) em `apps/ui/src/components/ui/modal.tsx` para que `Escape` feche exclusivamente o modal no topo, e desmontar automaticamente o conteúdo de cada modal após a animação de saída (reutilizando `RetainedOverlay`/`onExitComplete` no host `OperatorModalsStack`/`OperatorStageModals`), eliminando resets manuais e gambiarras de `Escape` como em `useAutomationModal.ts`.
- **Altura/scroll seguro no menu `+ Adicionar Nó`**: Limitar a altura do popover de nós em `AutomationAddNodeMenu` ao espaço disponível no modal/viewport para que todos os itens (incluindo o último item, `Notificar`) sejam alcançáveis via scroll sem corte pelo container `overflow-hidden`.
- **Upload via drag-and-drop do SO na grade de mídias/arquivos**: Diagnosticar e corrigir a interceptação de drag-and-drop nativo do explorador de arquivos (incluindo configuração `dragDropEnabled: false` no Tauri v2 ou ponte nativa de drop, sem quebrar o drag interno do Cordis).
- **Higiene de documentação**: Corrigir o link `iresponsivity-breaking-in-actions.png` → `responsivity-breaking-in-actions.png` em `docs/notes/notes.md`.

## Capabilities

### New Capabilities
- `operator-session-auth`: Garante que mutações compartilhadas acionadas pela UI do operador (como controles de cronômetro e alertas de palco) não exibam erros de CLI desativada quando a sessão local está ausente/expirada e que o nonce de sessão seja sincronizado com segurança em conexões loopback.
- `library-grid-and-toolbar-responsiveness`: Padroniza o layout de grade de duas colunas entre bibliotecas de mídias e arquivos PPTX/PDF via abstração compartilhada e define o colapso responsivo para ícone apenas na barra de controles de saída ao vivo (`F1`–`F4`).
- `pptx-disk-sync-and-rerender`: Define a descoberta automática e o reprocessamento idempotente de apresentações `.pptx`/`.pdf` adicionadas em disco (tanto no startup quanto em rescan manual), cobrindo decks novos e decks existentes sem miniatura renderizada.
- `modal-state-and-overflow`: Garante que modais com sub-modais/drawers resetem seu estado efêmero ao fechar, respeitem a ordem de fechamento via `Escape`, e mantenham menus/popovers internos totalmente roláveis até o último item dentro dos limites do modal.
- `os-file-drop-upload`: Garante que arrastar arquivos do explorador do sistema operacional para os painéis de mídia e arquivos execute o upload corretamente tanto no navegador quanto no app desktop Tauri, sem conflitar com o drag-and-drop interno.

### Modified Capabilities
<!-- Nenhuma spec existente em openspec/specs/. -->

## Impact

- **Backend / Daemon**: `apps/daemon/src/api/cli-access-guard.ts`, `apps/daemon/src/ws/ws-handler.ts`, `apps/daemon/src/index.ts`, `slices/pptx/daemon/pptx-disk-scanner.ts`, `slices/pptx/daemon/routes/pptx-router.ts`.
- **Desktop / Tauri**: `tauri.conf.json` (janela `main` — verificar/ajustar `dragDropEnabled` para permitir drop HTML5 de arquivos do SO).
- **Frontend / UI**: `apps/ui/src/components/ui/modal.tsx`, `apps/ui/src/operator/components/OperatorModalsStack.tsx`, `apps/ui/src/operator/components/OperatorStageModals.tsx`, `apps/ui/src/core/network/http-client.ts`, `apps/ui/src/core/sync/ws-client.ts`, `slices/navigation/ui/components/OutputControlsToolbar.tsx`, `slices/media/ui/components/MediaVirtualizedRows.tsx`, `slices/media/ui/components/MediaGridStatusView.tsx`, `slices/media/ui/components/MediaGridPanel.tsx`, `slices/pptx/ui/components/PptxFilesPanel.tsx`, `slices/automation/ui/hooks/useAutomationModal.ts`, `slices/automation/ui/components/AutomationAddNodeMenu.tsx`, nova abstração compartilhada de grid.
- **Testes & Docs**: Testes unitários para `cli-access-guard`, `pptx-disk-scanner`, `pptx-router`, `OutputControlsToolbar` e a nova abstração de grid; atualização de `docs/notes/notes.md`, `docs/BUSINESS_RULES.md`/`docs/FLOWS.md` apenas onde o comportamento for ajustado.
