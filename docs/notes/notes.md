# Notas e Pendências do Cordis

Backlog vivo de bugs, decisões de produto, investigações e ideias de UX ainda em aberto. Itens concluídos e suas capturas antigas foram removidos deste arquivo (histórico completo no Git).

**Legenda de status:**
- **Bug** — comportamento quebrado ou inconsistência clara para corrigir
- **Refatoração / Testes** — débito técnico ou cobertura de teste pendente
- **Precisa de decisão** — depende de alinhamento ou escolha de produto
- **Precisa de design** — precisa de rascunho, alternativa visual ou MVP antes de implementar
- **Precisa investigar** — causa ou viabilidade técnica ainda não confirmada
- **Precisa verificar** — possível correção já enviada, aguardando reteste
- **Adiado** — fora de escopo por enquanto

---

## Bugs

- [x] **Música — Fundo não recarrega imediatamente após salvar**
  - Resolvido atualizando `songKeys.detail(savedSong.id)` sincronamente e despachando `SET_BACKGROUND` quando a música editada está ao vivo (`OperatorModalsStack.tsx`, `useSongImporterController.ts`).

---

## Ajustes de UI e UX

- [x] **Bíblia — Melhorar navegação por versículo e setas**
  - Setas `ArrowLeft`/`ArrowRight` no teclado e chevrons da barra do capítulo no `BibleStudioModal` agora avançam/retrocedem versículo a versículo (cruzando capítulos nos limites).

- [x] **Background padrão — Trocar para `Cordis Amber Horizon`**
  - `DEFAULT_GLOBAL_THEME.defaultBackground` definido para `/api/media/stream/bg-worship-cordis-amber-horizon`.

- [x] **Mobile Remote (Operador & Pastor) — Ergonomia touch e carrossel de slides**
  - Arrastar no `SlideStageCarousel` não dispara mais `NAV_GOTO` automaticamente; rótulos `"Slide N"` removidos dos cards adjacentes; `Limpar Fundo` removido de `OperatorRemoteControlTab` para paridade com o desktop; projeção de itens `SONG`/`BIBLE`/`PPTX`/`TEXT` habilitada na aba `Culto` e seletor de duração (`10s/15s/30s`) na aba `Alertas`.

- [ ] **Mobile Remote (Bíblia) — Aumentar alvos de toque**
  - Nomes dos livros e barra de pesquisa estão pequenos para uso em celular e tablet.
  - **Onde olhar:** `slices/remote/ui/components/OperatorRemoteBibleTab.tsx`.

- [ ] **Ícone do app instalado — Borda mais arredondada**
  - Deixar os cantos do ícone principal e derivados mais arredondados no instalador (requer regenerar binários `.png`/`.ico`/`.icns` em `apps/ui/src-tauri/icons/`).

---

## Precisa verificar

- [ ] **Importar do Holyrics — Erro ao decodificar JSON**
  - ![Erro "Unexpected token 'C', Cordis Daemon Active is not valid JSON"](import-holyrics-error.png)
  - O commit `0193c7f` corrigiu o envelope JSON e o handling de `multipart/form-data`, e a rota está montada em `apps/daemon/src/api/router.ts`.
  - **Próximo passo:** retestar com o daemon reiniciado na build atual. Se passar, remover este item e a imagem.

---

## Precisa investigar

- [x] **Menu de contexto — Clique fora ainda abre outro menu**
  - Resolvido adicionando `event.stopPropagation()` em `onContextMenu` no backdrop e no menu (`apps/ui/src/components/ui/context-menu.tsx`).

- [x] **Bíblia — Comparação de versões na tela principal**
  - Badge de versão dupla agora exibe a 2ª versão apenas quando `secondaryVerses` retornam conteúdo real (`BibleVerseGrid.tsx`).

- [x] **Cronômetro / Palco / Alertas — Estado após `ESC` e histórico de recentes**
  - `TimerTabPanel` e `StageEngine` agora preservam o tempo restante ao reprojetar um cronômetro ativo/pausado após `ESC`. (Histórico de recentes fica como melhoria futura opcional.)

- [ ] **Vazamento de áudio e som dividido** *(Fora de escopo por enquanto)*
  - Pensar se há como evitar vazamento de áudios externos (ex.: WhatsApp) no telão por regras simples.
  - Investigar como permitir som dividido para o operador ouvir algo no fone/PC sem configurações complexas de áudio no sistema operacional, garantindo compatibilidade entre Windows e Linux.

---

## Precisa de decisão

- [ ] **Preview de áudio (retorno no fone)** *(Fora de escopo por enquanto)*
  - O Holyrics usa apenas um player integrado, sem cue separado no fone.
  - Decidir: manter seleção por clique + botão Play apenas, ou adicionar saída separada para fone (`setSinkId`).

- [ ] **Linguagem ubíqua do sistema**
  - O jargão de automação já foi limpo (`9730384`), mas ainda restam termos misturados em PT/EN (`Blackout`, `Lower Third`, `Reset`, `Preview`, `fallback`, `Timer`).
  - Definir uma lista padrão para a revisão final.

- [x] **Mídia — Breadcrumb `"Raiz"`**
  - Rótulo `"Raiz"` removido em `MediaFolderBreadcrumbs.tsx` (ícone de pasta ao navegar em subpastas) e renomeado para `"Pasta principal"` em `MediaContextBatchSection.tsx`.

- [x] **Atalho padrão da Bíblia — `F7` → `Ctrl+B`**
  - Atualizado em `useOperatorShortcuts.ts`, `TopBarToolsMenu.tsx`, `BibleWorkspacePanel.tsx`, `BibleStudioModal.tsx` e testes.

- [x] **Anotação de Culto — Remover categorias e badges**
  - Categorias removidas de `LiturgyNoteModal.tsx` e badge removido de `TextNoteWorkspacePanel.tsx`; `QuickTextModal.tsx` renomeado para **"Aviso Rápido no Telão"**.

---

## Precisa de design

- [ ] **Barra superior — Contador de monitores e blocos favoritáveis**
  - Mostrar o número de monitores conectados ao lado do ícone principal e avaliar agrupar esse ícone com `Abrir Telão` em um botão `ghost`.
  - Explorar alternativas/MVPs para o topo da tela inicial: mover a Bíblia também para `Ferramentas` e transformar a área superior em blocos favoritáveis/arrastáveis (automações, Bíblia, cronômetro até 17h ou configurável, etc.).

- [ ] **Melhorias visuais conversadas com o Gemini**
  - Item anotado sem detalhes ainda — registrar exatamente quais ajustes visuais ficaram definidos nessa conversa.

- [x] **Feedback UX — MVP de Toasts Globais & Nó `NOTIFY_OPERATOR`**
  - Host global Sonner instalado (`apps/ui/src/components/ui/sonner.tsx`), ponte WebSocket `OPERATOR_TOAST` conectada (`useOperatorToastBridge`), nó genérico `NOTIFY_OPERATOR` disponível no editor/executor DAG e toasts aplicados em hooks de automação, palco, cronômetro, alertas, monitor, tema, atalhos e músicas.
  - **Especificação completa:** Ver `docs/plans/lumikit-integration-and-global-toasts.md`.

---

## Refatoração e Testes

- [x] **Automação — Teste E2E completo**
  - `e2e/automation.e2e.ts` atualizado para cobrir abertura do modal, controles ReactFlow, adição e inspeção do nó `NOTIFY_OPERATOR` e visualizador de histórico.

---

## Adiado

- [ ] **Integração com Lumikit SHOW (DMX / Iluminação)** *(Fora de escopo por enquanto)*
  - Endpoints mapeados a partir da instalação local e testados ao vivo via WebRemote HTTP (`http://192.168.1.12:5000/`).
  - Integração direcionada para nós de ação no módulo de automação (troca de cena, blackout, CUEs) conectados ao sistema de toasts.
  - **Especificação completa:** Ver `docs/plans/lumikit-integration-and-global-toasts.md`.

- [x] **Prop drilling (> 3 níveis)**
  - Resolvido com Scoped Signals Context (`BibleStudioContext`, `LiturgyScheduleContext`) e agrupamento de opções (`projection`, `songs`, `bible`).
  - Documentação completa e matriz de resolução em `docs/notes/refactoring-prop-drilling-and-bloated-components.md`.

- [x] **Componentes com excesso de props**
  - Resolvido em todos os componentes do monorepo (reduções de até 28 para 2 props).
  - Regra mecânica criada e ativada em `eslint.config.js`: `component-exports/max-component-props` com limite rígido de 12 props e ZERO allowlist.


- expandir mais as ações base no command 
pallete para tudo suportado nas ferramentas



relogio so deveria estar verde caso tivsse uma contagem em andamento
![alt text](warning-wrong.png)