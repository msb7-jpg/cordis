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

---

## Ajustes de UI e UX

- [ ] **Bíblia — Melhorar navegação por versículo e setas**
  - A seta para o lado no teclado não avança para o próximo versículo.
  - O ícone de seta para o lado na tela avança o capítulo inteiro, o que confunde quem espera mudar só o versículo. Como normalmente se lê um capítulo único, passar versículo deve ser a ação principal.

- [ ] **Background padrão — Trocar para `Cordis Amber Horizon`**
  - Definir `Cordis Amber Horizon` como fundo padrão da aplicação.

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

- [ ] **Barra superior — Contador de monitores e blocos favoritáveis**
  - Mostrar o número de monitores conectados ao lado do ícone principal e avaliar agrupar esse ícone com `Abrir Telão` em um botão `ghost`.
  - Explorar alternativas/MVPs para o topo da tela inicial: mover a Bíblia também para `Ferramentas` e transformar a área superior em blocos favoritáveis/arrastáveis (automações, Bíblia, cronômetro até 17h ou configurável, etc.).

- [ ] **Melhorias visuais conversadas com o Gemini**
  - Item anotado sem detalhes ainda — registrar exatamente quais ajustes visuais ficaram definidos nessa conversa.

- [x] **Feedback UX — MVP de Toasts Globais & Nó `NOTIFY_OPERATOR`**
  - Host global Sonner instalado (`apps/ui/src/components/ui/sonner.tsx`), ponte WebSocket `OPERATOR_TOAST` conectada (`useOperatorToastBridge`) e nó genérico `NOTIFY_OPERATOR` disponível no editor e no executor DAG (independente do Lumikit).
  - **Próximo passo (separado):** padronizar `confirmDialog` nos modais restantes e expandir toasts nas ações de feedback inline.
  - **Especificação completa:** Ver `docs/plans/lumikit-integration-and-global-toasts.md`.

---

## Refatoração e Testes

- [ ] **Automação — Teste E2E completo**
  - Adicionar `e2e/automation.e2e.ts` cobrindo o fluxo inteiro de automação ponta a ponta no Playwright.

---

## Adiado

- [ ] **Integração com Lumikit SHOW (DMX / Iluminação)**
  - Endpoints mapeados a partir da instalação local e testados ao vivo via WebRemote HTTP (`http://192.168.1.12:5000/`).
  - Integração direcionada para nós de ação no módulo de automação (troca de cena, blackout, CUEs) conectados ao sistema de toasts.
  - **Especificação completa:** Ver `docs/plans/lumikit-integration-and-global-toasts.md`.

- [x] **Prop drilling (> 3 níveis)**
  - Resolvido com Scoped Signals Context (`BibleStudioContext`, `LiturgyScheduleContext`) e agrupamento de opções (`projection`, `songs`, `bible`).
  - Documentação completa e matriz de resolução em `docs/notes/refactoring-prop-drilling-and-bloated-components.md`.

- [x] **Componentes com excesso de props**
  - Resolvido em todos os componentes do monorepo (reduções de até 28 para 2 props).
  - Regra mecânica criada e ativada em `eslint.config.js`: `component-exports/max-component-props` com limite rígido de 12 props e ZERO allowlist.
