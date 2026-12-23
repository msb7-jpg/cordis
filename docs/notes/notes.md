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

- [ ] **Música — Fundo não recarrega imediatamente após salvar**
  - Ao salvar o plano de fundo de uma música, o novo fundo só aparece depois de clicar duas vezes na música novamente.
  - **Onde olhar:** `slices/songs/ui/` (invalidação da query de música selecionada e sincronização do estado local/projeção ao salvar `defaultBackground`).

- [ ] **Música — Modal de edição não fecha após salvar**
  - Depois de salvar uma música, o modal continua aberto em vez de fechar automaticamente.
  - **Onde olhar:** `slices/songs/ui/` (callbacks `onSuccess` / `onClose` do modal de edição).

- [ ] **Letras / Roteiro — Remover busca de versículos da aba Letras**
  - A aba Letras não deveria permitir pesquisar versículos bíblicos.
  - **Onde olhar:** `slices/liturgy/ui/components/LiturgyLettersTab.tsx` e busca embutida de letras.

- [ ] **Roteiro — Cores restantes no menu de contexto**
  - O menu de botão direito do roteiro ainda exibe ícones coloridos fora do padrão (exceções permitidas: projetar = verde, deletar = vermelho).
  - **Onde olhar:** `slices/liturgy/ui/components/LiturgyContextMenu.tsx`.

- [ ] **Video Player — Tempo travado em `00:00 / 00:00` e seek sem resposta**
  - ![Vídeo reproduzindo com tempo travado em 00:00](video-bug.png)
  - O vídeo reproduz no telão com o título correto, mas a barra fica em `00:00 / 00:00` e não permite avançar ou retroceder.
  - **Onde olhar:** `slices/media/ui/components/UnifiedMediaPlayerPanel.tsx`, `PlayerTransportControls.tsx`, `media/ui/store/media-playback-store.ts`, `media/ui/store/media-playback-helpers.ts`.

- [ ] **Diagnóstico & Sobre — Versão `Cordis v1.0.0` hardcoded**
  - O texto `Cordis v1.0.0` está fixo no código em vez de ler a versão real do app.
  - **Onde olhar:** `slices/navigation/ui/components/DiagnosticsModal.tsx` (linhas 114 e 187).

- [ ] **Diagnóstico & Sobre — Indicação de atualização redundante**
  - ![Modal de diagnóstico repetindo o nome da versão duas vezes](redundant-update-name-tag.png)
  - O modal repete o número da versão em dois lugares (badge verde e botão). Bastaria indicar "Atualização disponível" no card principal e no modal, sem o badge verde extra e sem repetir o nome da versão.
  - **Onde olhar:** `slices/navigation/ui/components/DiagnosticsModal.tsx` (linhas 74 e 95).

---

## Ajustes de UI e UX

- [ ] **Stage / Cronômetro / Alertas — Remover cards aninhados nos dialogs**
  - ![Cronômetro com card dentro de card e badge rodando redundante](live-countdown.png)
  - ![Recado ao pastor com texto verboso e botão Remover grande](pastor-text.png)
  - ![Alertas Lower Third com título repetido e botão Limpar inconsistente](warning-text.png)
  - Aplicar o padrão de container único + divisórias (`border-t`) em **Palco**, **Cronômetro** e **Alertas**.
  - Remover repetição de título (ex.: "Alertas Lower Third" no header do dialog e "ALERTAS & LOWER THIRDS" logo abaixo).
  - **Onde olhar:** `slices/stage/ui/components/StageTabPanel.tsx`, `TimerTabPanel.tsx`, `TimerReadoutCard.tsx`, `AlertsTabPanel.tsx`.
  - *(Vale transformar "evitar cards aninhados e títulos repetidos em dialogs" em princípio explícito no `docs/DESIGN.md`.)*

- [ ] **Stage / Cronômetro / Alertas — Reduzir verbosidade e padronizar ações**
  - Como verde já significa "ao vivo", remover rótulos redundantes como `RODANDO`, `VISÍVEL NO PALCO`, `VISÍVEL NO TELÃO` e `RECADO SENDO EXIBIDO AGORA`.
  - Padronizar `Remover` (Palco) vs `Limpar` (Alertas) com a tela de Cronômetro. No recado ao pastor, deixar só o ícone de olho em vez do botão com texto.
  - Adicionar textos curtos explicando o que aparece para todos (telão) e o que aparece só para o pastor (palco).

- [ ] **Atalhos (`KeymapModal`) — Ocultar ou desabilitar "Restaurar Padrões"**
  - O botão aparece mesmo sem existir edição de atalhos ainda.
  - **Onde olhar:** `slices/keymap/ui/components/KeymapModal.tsx:81`.

- [ ] **PPTX / Workspace — Simplificar botões de foco**
  - Remover os textos `"Foco Anterior"` / `"Próximo Foco"` e a cor diferenciada; deixar apenas botões de seta.
  - **Onde olhar:** `apps/ui/src/operator/components/PptxWorkspacePanel.tsx:105-108`.

- [ ] **Bíblia — Remover botão redundante `"Abrir Bíblia (F7)"`**
  - ![Tela da Bíblia com botão Abrir Bíblia redundante e comparação ACF + NVI](bible-comparison.png)
  - O botão já existe na barra superior.

- [ ] **Bíblia — Melhorar navegação por versículo e setas**
  - A seta para o lado no teclado não avança para o próximo versículo.
  - O ícone de seta para o lado na tela avança o capítulo inteiro, o que confunde quem espera mudar só o versículo. Como normalmente se lê um capítulo único, passar versículo deve ser a ação principal.

- [ ] **Background padrão — Trocar para `Cordis Amber Horizon`**
  - Definir `Cordis Amber Horizon` como fundo padrão.

- [ ] **Mobile Remote (Operador & Pastor) — Ergonomia touch e carrossel de slides**
  - Aumentar botões e elementos do topo no celular (a parte inferior já está coerente).
  - Unificar o preview do telão e os slides em um único carrossel horizontal: **arrastar não deve trocar o slide automaticamente** (exigir toque ou duplo toque).
  - Pré-renderizar a imagem do próximo slide ao arrastar e remover os rótulos `"slide 2"` / `"slide 3"` que não aparecem no slide ativo.
  - **Onde olhar:** `slices/remote/ui/components/OperatorRemoteView.tsx`, `OperatorRemoteControlTab.tsx`, `PreacherRemoteView.tsx`, `SlideStageCarousel.tsx`, `RemoteSlideStrip.tsx`, `hooks/useSlideStageCarousel.ts`.

- [ ] **Mobile Remote (Bíblia) — Aumentar alvos de toque**
  - Nomes dos livros e barra de pesquisa estão pequenos para uso em celular e tablet.
  - **Onde olhar:** `slices/remote/ui/components/OperatorRemoteBibleTab.tsx`.

- [ ] **Ícone do app instalado — Borda mais arredondada**
  - Deixar os cantos do ícone principal e derivados mais arredondados no instalador.

---

## Precisa verificar

- [ ] **Importar do Holyrics — Erro ao decodificar JSON**
  - ![Erro "Unexpected token 'C', Cordis Daemon Active is not valid JSON"](import-holyrics-error.png)
  - O commit `0193c7f` corrigiu o envelope JSON e o handling de `multipart/form-data`, e a rota está montada em `apps/daemon/src/api/router.ts`.
  - **Próximo passo:** retestar com o daemon reiniciado na build atual. Se passar, remover este item e a imagem.

---

## Precisa investigar

- [ ] **Menu de contexto — Clique fora ainda abre outro menu**
  - Com um menu de contexto já aberto, clicar com botão direito em uma área que não deveria ter menu ainda acaba abrindo um menu de contexto.
  - **Próximo passo:** investigar o handler global de `contextmenu` / radix dismiss e avaliar se vale corrigir.

- [ ] **Bíblia — Comparação de versões na tela principal**
  - ![Comparação ACF + NVI na tela da Bíblia](bible-comparison.png)
  - Verificar se a segunda versão (`2ª: NVI`) deveria exibir texto lado a lado ou se está com valor padrão hardcoded quando a versão não está baixada.

- [ ] **Cronômetro / Palco / Alertas — Estado após `ESC` e histórico de recentes**
  - Ao projetar um cronômetro, apertar `ESC` e projetar de novo, ele reiniciou em vez de retomar de onde estava.
  - Investigar se o mesmo ocorre com Palco e Alertas e cobrir com testes de integração ou E2E.
  - Avaliar também uma seção de **recentes / fixados** para reaplicar rapidamente últimos palcos, cronômetros e alertas.

- [ ] **Vazamento de áudio e som dividido**
  - Pensar se há como evitar vazamento de áudios externos (ex.: WhatsApp) no telão por regras simples.
  - Investigar como permitir som dividido para o operador ouvir algo no fone/PC sem configurações complexas de áudio no sistema operacional, garantindo compatibilidade entre Windows e Linux.

---

## Precisa de decisão

- [ ] **Preview de áudio (retorno no fone)**
  - O Holyrics usa apenas um player integrado, sem cue separado no fone.
  - Decidir: manter seleção por clique + botão Play apenas, ou adicionar saída separada para fone (`setSinkId`).

- [ ] **Linguagem ubíqua do sistema**
  - O jargão de automação já foi limpo (`9730384`), mas ainda restam termos misturados em PT/EN (`Blackout`, `Lower Third`, `Reset`, `Preview`, `fallback`, `Timer`).
  - Definir uma lista padrão para a revisão final.

- [ ] **Feedback UX — Toasts globais vs banners inline**
  - Decidir se mensagens de erro/sucesso devem migrar para um sistema global de toasts ou permanecer inline.

- [ ] **Mídia — Breadcrumb `"Raiz"`**
  - ![Breadcrumb Raiz na aba Vídeos](raiz.png)
  - Decidir se o rótulo `"Raiz"` é necessário e alinhar o visual/cores com o restante da barra.
  - **Onde olhar:** `slices/media/ui/components/MediaFolderBreadcrumbs.tsx:58`, `MediaContextBatchSection.tsx:47`.

- [ ] **Atalho padrão da Bíblia — `F7` → `Ctrl+B`**
  - Confirmar se `Ctrl+B` não conflita com outros atalhos no navegador/desktop antes de trocar.

- [ ] **Anotação de Culto — Remover categorias e badges**
  - Avaliar se anotação de culto pode ser sempre texto livre, sem categorias nem badges caracterizando o tipo.

---

## Precisa de design

- [ ] **Botões de ação de projeção e botão `Tema`**
  - ![Botões Blackout, Ocultar Letra e Congelar desalinhados em relação ao preview](action-projection-buttons-not-centralized.png.png)
  - ![Referência no Holyrics com controles na faixa inferior de slides](slides-inferiores-holyrics.png)
  - `Blackout`, `Ocultar Letra` e `Congelar` não estão centralizados em relação ao card de preview acima.
  - Explorar torná-los botões `ghost` sem cor fixa (só estado ativo/inativo) e movê-los para a faixa inferior de slides, como no Holyrics.
  - Avaliar o mesmo tratamento (`ghost`) para o botão `Tema` e talvez movê-lo para `Ferramentas`.

- [ ] **Barra superior — Contador de monitores e blocos favoritáveis**
  - Mostrar o número de monitores conectados ao lado do ícone principal e avaliar agrupar esse ícone com `Abrir Telão` em um botão `ghost`.
  - Explorar alternativas/MVPs para o topo da tela inicial: mover a Bíblia também para `Ferramentas` e transformar a área superior em blocos favoritáveis/arrastáveis (automações, Bíblia, cronômetro até 17h ou configurável, etc.).

- [ ] **Melhorias visuais conversadas com o Gemini**
  - Item anotado sem detalhes ainda — registrar exatamente quais ajustes visuais ficaram definidos nessa conversa.

---

## Refatoração e Testes

- [ ] **Automação — Teste E2E completo**
  - Adicionar `e2e/automation.e2e.ts` cobrindo o fluxo inteiro de automação ponta a ponta no Playwright.

- [ ] **Prop drilling (> 3 níveis)**
  - Confirmado até 6 níveis (músicas, Bíblia, Roteiro) e 4 níveis (TopBar, menu de contexto de mídia).
  - Refatorar usando slots de composição e contextos com escopo (`MediaGridContext` / `LiturgyTabContext`).

- [ ] **Componentes com excesso de props**
  - Confirmado até 28 props (`MediaContextMenuProps`) e 21 props (`LiturgyScheduleColumnProps`, `OperatorTopBarProps`).
  - Reduzir junto com a refatoração de prop drilling.

---

## Adiado

- [~] **Integração com Lumikit**
  - Deixado fora de escopo por enquanto. Quando retomar, inspecionar o código-fonte do Lumikit para mapear endpoints.
