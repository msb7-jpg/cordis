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

- [x] **Tauri Splash — Tela de erro sem clareza e sem botões de fechar/tentar novamente** *(Fase 8 concluída)*
  - Mensagem clara com orientação de recuperação, bloco de detalhe técnico e botões explícitos **Tentar novamente** e **Fechar aplicativo** (além do botão `×` no topo sempre visível).

- [x] **Tauri Splash — Tela de carregamento em proporção 16:9 cheia** *(Fase 8 concluída)*
  - Layout widescreen de tela cheia (`100vw × 100vh`, estética Slate Pro Studio) substituindo a faixa vertical estreita.

- [x] **Tooltips modernos (shadcn + portal + delay)** *(Fase 8 concluída)*
  - `TooltipLayer` global montado em `App.tsx` via `createPortal(..., document.body)` (`z-[9999]`, sempre acima de modais), interceptando atributos `title` nativos e exibindo tooltip apenas após `450ms` de permanência do mouse.

---

## Ajustes de UI e UX

- [ ] **Mobile Remote (Bíblia) — Aumentar alvos de toque** *(Fase 4)*
  - Nomes dos livros e barra de pesquisa estão pequenos para uso em celular e tablet (`OperatorRemoteBibleTab.tsx`, `BibleSearchExplorer.tsx`, `BibleBookChapterBrowser.tsx`, `select.tsx`).

- [x] **Bíblia & Roteiro — Remover `+` duplicado, arrastar versículos e melhorar reordenação** *(Fase 5 concluída)*
  - Botão `+` duplicado removido de `BibleVerseGrid.tsx` e `BibleStudioReadingPane.tsx`, mantendo `+ Roteiro · ...` no cabeçalho.
  - Versículos arrastáveis (`draggable` + `application/cordis-item`) preservando intervalo `X–Y` e `dualVersion` em `liturgy-drop-parser.ts`.
  - Reordenação no Roteiro: drop na área vazia move para o fim, `onDragEnd` limpa `draggedIndex`, fallback `text/plain` e linha indicadora de inserção (`<Surface tone="accent-solid" radius="full">`).

- [x] **CLI — Opção `Iniciar junto com o aplicativo (Startup)`** *(Fase 8 concluída)*
  - Toggle `autoStart` (default `false`) espelhando `RemoteServerControls` em `cli-contracts.ts`, `cli-config-repository.ts`, `cli-router.ts`, `cli-service.ts` e `CliAccessModal.tsx`.

- [ ] **Ícone do app instalado — Borda mais arredondada** *(Fase 9)*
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

- [x] **Automações — Consolidar botões de criação em menu `+ Adicionar Nó`** *(Fase 6 concluída)*
  - Os 7 botões inline de `AutomationCanvasToolbar.tsx` foram consolidados em um único `PopoverMenu` categorizado e pesquisável (`AutomationAddNodeMenu.tsx`: `Gatilhos`, `Lógica & Controle`, `Ações`), deixando a barra em 1 linha com 4 controles.

- [x] **Melhorias visuais conversadas com o Gemini (delta restante)** *(Fase 7 concluída)*
  - Referência: `docs/plans/gemini-ui-design-improvements.md` (adaptando princípios aos tokens `@theme` existentes).
  - Aplicado: **Ambient Glow** (`PreviewAmbientGlow`), moldura studio bezel (`AspectFitFrame bezel="studio"`), verde ativo luminoso em `card.tsx`, foco `scale-[1.02]`/`opacity-60` em `LiveSlideThumbCard`, `backdrop-blur-xl` em `OperatorTopBar`/`LiveSlideStrip`, status bar `Ao vivo · WxH` em `OutputMonitorPanel`, `<Kbd>` minimalista translúcido, contraste/respiro `leading-7` em `SongStanzaGrid` e `BibleVerseGrid`, e waveform empty state em `UnifiedPlayerEmptyState`.


---

## Precisa de decisão

- [ ] **Exportação de Roteiro — Evitar barra de downloads do navegador** *(Fase 9)*
  - Hoje `downloadLiturgyFile` (`liturgy-action-helpers.ts`) usa `<a download>`, abrindo a barra de downloads do WebView.
  - Decidir: **(A)** adicionar `tauri-plugin-dialog` + comando Rust `write_text_file` para diálogo nativo real *(requer aprovação de dependência)*, **(B)** `window.showSaveFilePicker` sem novas deps (caveat: não funciona em WebKitGTK no Linux), ou **(C)** biblioteca interna `roteiros/` no daemon sob `CORDIS_DATA_DIR`.

- [ ] **Linguagem ubíqua do sistema (passada final)** *(Fase 9)*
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
