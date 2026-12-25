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

- [ ] **Remote Control Mobile — Código errado trava no loading sem feedback** *(Fase 4)*
  - Ao reenviar o mesmo código errado, `token.value` não muda e `useEffect` não dispara novamente (`useRemoteTokenGate.ts`), travando o spinner infinito; timeout de 8s sem `AbortController` e erros 403/rede colapsados em `"Token inválido"`.
  - Trocar por função async explícita, timeout de `4s`, diferenciar erro 403 vs rede e exibir alerta (`role="alert"`) mantendo o formulário visível.

- [x] **Bíblia — `Shift+Click` falha nas bordas dos cards de versículo** *(Fase 5 concluída)*
  - `onClick` / `onDoubleClick` e `interactive` movidos diretamente para `<Card>` em `BibleVerseGrid.tsx`, `BibleStudioReadingPane.tsx` e `BibleStudioKeywordResults.tsx`. Reset automático de seleção ao trocar passagem em `useVerseRangeSelection`.

- [x] **Menu de contexto do Roteiro — `Adicionar ao Roteiro` aparece em itens já adicionados** *(Fase 5 concluída)*
  - `Adicionar ao Roteiro` ocultado quando `targetItem != null` (`LiturgyContextMenu.tsx`) e guarda de duplicata com `confirmDialog` adicionada em `liturgy-duplicate-guard.ts` (preservando `Duplicar no Roteiro` explícito).

---

![alt text](error-state.png) Então, basicamente, na hora que eu fui abrir essa tela, ele deu esse erro que não é muito claro. Não explico o que aconteceu e fica nesse estado de limbo, sabe? E nesse estado também, por algum motivo, a tela não mostra os botões de fechar.

![alt text](loading-image.png) Cara então essa imagem de carregamento ela tá muito boa, mas eu queria que essa nossa tela de carregamento justamente ela fosse na tela cheia, entende? No caso eu me refiro na proporção 16x9, e não nessa tela horizontal como se fosse de um celular.

Queria trocar os two tips nativos que a gente tem, portal tips do chat CN, que eu vou te mandar, e basicamente adicionar a mesma propriedade que a gente tem nas interfaces modernas, que seria a propriedade de ele demorar pouco pra aparecer. Não é logo quando eu passo o mouse em cima. E sim apenas quando eu passo o mouse e permaneço o mouse selecionado. É, em cima do elemento. Aí sim ele mostra o tooltip. Entende? E já vamos prevenir alguns como por exemplo, a gente tem muitos modais, muitos dialogos na nossa interface. Então a gente tem que garantir que o tooltip sempre apareça na frente. Seja por um portal ou alguma coisa assim.



## Ajustes de UI e UX

- [ ] **Mobile Remote (Bíblia) — Aumentar alvos de toque** *(Fase 4)*
  - Nomes dos livros e barra de pesquisa estão pequenos para uso em celular e tablet (`OperatorRemoteBibleTab.tsx`, `BibleSearchExplorer.tsx`, `BibleBookChapterBrowser.tsx`, `select.tsx`).

- [x] **Bíblia & Roteiro — Remover `+` duplicado, arrastar versículos e melhorar reordenação** *(Fase 5 concluída)*
  - Botão `+` duplicado removido de `BibleVerseGrid.tsx` e `BibleStudioReadingPane.tsx`, mantendo `+ Roteiro · ...` no cabeçalho.
  - Versículos arrastáveis (`draggable` + `application/cordis-item`) preservando intervalo `X–Y` e `dualVersion` em `liturgy-drop-parser.ts`.
  - Reordenação no Roteiro: drop na área vazia move para o fim, `onDragEnd` limpa `draggedIndex`, fallback `text/plain` e linha indicadora de inserção (`<Surface tone="accent-solid" radius="full">`).

- [ ] **CLI — Opção `Iniciar junto com o aplicativo (Startup)`** *(Fase 6)*
  - Espelhar o toggle `autoStart` de `RemoteServerControls` em `cli-contracts.ts`, `cli-config-repository.ts`, `cli-router.ts`, `cli-service.ts` e `CliAccessModal.tsx` (default `false`).

- [ ] **Ícone do app instalado — Borda mais arredondada** *(Fase 7)*
  - Deixar os cantos do ícone principal e derivados mais arredondados em `apps/ui/src-tauri/icons/`.

---

## Precisa verificar

- [ ] **Importar do Holyrics — Erro ao decodificar JSON**
  - ![Erro "Unexpected token 'C', Cordis Daemon Active is not valid JSON"](import-holyrics-error.png)
  - O commit `0193c7f` corrigiu o envelope JSON e o handling de `multipart/form-data`, a rota está montada em `apps/daemon/src/api/router.ts`, e `581fad1` adicionou testes de rota HTTP para `detect` e `scan` (multipart `.zip`).
  - **Próximo passo:** retestar ao vivo com o daemon reiniciado na build atual. Se passar, remover este item e a imagem.

---

## Precisa de design

- [ ] **Preacher Remote — Unificar preview e slides, imagens reais e cronômetro ghost** *(Fase 4 — proposta em `mobile-remotes-proposal.html`)*
  - ![Preview duplicado no controle do pregador](preacher-preview-duplicated.png)
  - Unificar preview do telão e faixa de slides em um único carrossel visual mostrando sempre as imagens/fundos reais dos slides (nunca só texto).
  - Cronômetro em formato ghost e oculto quando parado (remover exibição fantasma de `30:00`).

- [ ] **Operator Remote Control — Unificar slides, ícone de Alertas e botões na base** *(Fase 4 — proposta em `mobile-remotes-proposal.html`)*
  - ![Controle remoto do operador](operator-remote-control.png)
  - Unificar preview e faixa de slides com imagens reais.
  - Corrigir ícone de `Alertas` esmagado nas abas superiores (`shrink-0` + pilha vertical).
  - Reorganizar `Blackout`, `Ocultar letra` e `Congelar` em botões arredondados (ícone em cima + texto abaixo) na zona inferior do polegar.

- [ ] **Automações — Consolidar botões de criação em menu `+ Adicionar Nó`** *(Fase 6)*
  - ![Barra de automações com muitos botões](automation-many-buttons.png)
  - `AutomationCanvasToolbar.tsx` renderiza 7 botões inline de criação e quebra em 2 linhas. Consolidar em um único menu categorizado (estilo n8n / Power Automate: `Gatilhos`, `Lógica & Controle`, `Ações`, com busca opcional), deixando 1 linha com 4 controles.

- [ ] **Melhorias visuais conversadas com o Gemini (delta restante)** *(Fase 6)*
  - Referência: `docs/plans/gemini-ui-design-improvements.md` (adaptando princípios aos tokens `@theme` existentes).
  - Pendentes: **Ambient Glow** atrás do preview 16:9, moldura de "monitor de estúdio", verde ativo mais sutil em `card.tsx`, foco/opacidade em `LiveSlideThumbCard`, `backdrop-blur` sutil nas barras flutuantes e empty state do player de áudio.


---

## Precisa de decisão

- [ ] **Exportação de Roteiro — Evitar barra de downloads do navegador** *(Fase 7)*
  - Hoje `downloadLiturgyFile` (`liturgy-action-helpers.ts`) usa `<a download>`, abrindo a barra de downloads do WebView.
  - Decidir: **(A)** adicionar `tauri-plugin-dialog` + comando Rust `write_text_file` para diálogo nativo real *(requer aprovação de dependência)*, **(B)** `window.showSaveFilePicker` sem novas deps (caveat: não funciona em WebKitGTK no Linux), ou **(C)** biblioteca interna `roteiros/` no daemon sob `CORDIS_DATA_DIR`.

- [ ] **Linguagem ubíqua do sistema (passada final)** *(Fase 7)*
  - Decisão fechada: manter **`Blackout`**; substituir **`Lower Third`** por **`Alertas na Tela`** / **`Alertas`** / **`Alerta Rápido`**; ajustar `Reset` → `Restaurar`, `Timer` → `Cronômetro` *(feito)*, `Preview` → `Prévia` e remover `fallback` / `(Freeze)` *(parcialmente feito)*.

---

## Fora de escopo / Adiado

- [ ] **Vazamento de áudio e som dividido** *(Fora de escopo)*
  - Pensar se há como evitar vazamento de áudios externos (ex.: WhatsApp) no telão por regras simples.
  - Investigar como permitir som dividido para o operador ouvir algo no fone/PC sem configurações complexas de áudio no sistema operacional, garantindo compatibilidade entre Windows e Linux.

- [ ] **Preview de áudio (retorno no fone)** *(Fora de escopo por enquanto)*
  - O Holyrics usa apenas um player integrado, sem cue separado no fone.
  - Decidir: manter seleção por clique + botão Play apenas, ou adicionar saída separada para fone (`setSinkId`).

- [ ] **Barra superior — Blocos favoritáveis/arrastáveis** *(Fora de escopo atualmente)*
  - Transformar a área superior em blocos favoritáveis/arrastáveis (automações, Bíblia, cronômetro até 17h ou configurável, etc.).

- [ ] **Padrão obrigatório para hooks (`use*Options` / `use*Return`)** *(Fora de escopo)*
  - Definir todas as funções dentro do hook (não no objeto de retorno), padronizar interfaces `use<Nome>Options` e `use<Nome>Return` com tipagem completa e TSDoc em todas as propriedades (planejar refatorações dedicadas para hooks que passarem do limite de linhas).

- [ ] **Integração com Lumikit SHOW (DMX / Iluminação)** *(Fora de escopo por enquanto)*
  - Endpoints mapeados a partir da instalação local e testados ao vivo via WebRemote HTTP (`http://192.168.1.12:5000/`).
  - Integração direcionada para nós de ação no módulo de automação (troca de cena, blackout, CUEs) conectados ao sistema de toasts.
  - **Especificação completa:** Ver `docs/plans/lumikit-integration-and-global-toasts.md`.
