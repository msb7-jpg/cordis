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

- [ ] **Toasts duplicados com mensagens inline (remover duplicatas)**
  - Auditoria de todas as ocorrências de `toast.*` que ainda renderizam mensagem inline em paralelo:
    - `slices/stage/ui/components/AlertsTabPanel.tsx` — `alertError` / `alertSuccess` inline duplicam `toast.error` / `toast.success`.
    - `slices/stage/ui/components/TimerTabPanel.tsx` + `slices/stage/ui/hooks/timer-actions.ts` — `timerError` inline duplica `toast.error`.
    - `slices/navigation/ui/components/MonitorConfigModal.tsx` + `useMonitorConfigDraft.ts` — `savedNotice` no rodapé duplica `toast.success`.
    - `slices/navigation/ui/components/ProjectionThemeModal.tsx` + `useProjectionThemeDraft.ts` — `savedNotice` no rodapé duplica `toast.success`.
    - `slices/songs/ui/components/SongImporterModal.tsx` + `useSongImporterController.ts` — `renderStatusBanner` (`status`) duplica `toast.success` / `toast.error` em `setFeedback`.
    - `slices/keymap/ui/hooks/useKeymapModal.ts` — mantém sinal `resetFeedback` sem uso visual junto de `toast.success`.
  - *(Sem duplicata: `useAutomationCanvas.ts`, `useAutomationModal.ts` e `usePastorNoteForm.ts`.)*
  - ![Toast duplicado em Alertas Lower Third](duplicate-toast-alerts.jpg)

- [ ] **Palco & Recados — Clicar em `Projetar` com campo vazio mostra "Recado do palco removido."**
  - Quando não há texto digitado (e nenhum recado ativo), `sendMessage()` em `slices/stage/ui/hooks/usePastorNoteForm.ts` chama `setPastorMessage(null)` e dispara `toast.success('Recado do palco removido.')`, o que não faz sentido.
  - **Correção esperada:** desabilitar `Projetar` quando vazio (ou validar e mostrar aviso para digitar um recado), deixando remoção apenas para o botão explícito de ocultar quando há recado ativo.
  - ![Toast incorreto ao projetar recado vazio](stage-empty-message-toast.jpg)

---

## Ajustes de UI e UX

- [ ] **Arquivos (PPTX) — Remover botão `+ Roteiro` da linha**
  - Remover o botão `+ Roteiro` exibido inline ao lado do ícone de lixeira em `PptxDeckRow`.
  - ![Botão + Roteiro na aba Arquivos](pptx-remove-roteiro-btn.jpg)

- [ ] **Player de áudio — Redesign estilo Spotify e correção de corte horizontal**
  - Remover o cabeçalho redundante (`🎵 Player de Áudio`) já que os controles deixam óbvio o papel do painel.
  - Adotar visual mais limpo e compacto na vibe Spotify (e corrigir o corte lateral direito visto no print: botão de equalizador, duração `04:0x` e slider de volume).
  - **Onde olhar:** `slices/media/ui/components/UnifiedMediaPlayerPanel.tsx`, `PlayerTransportControls.tsx`.
  - ![Player de áudio atual](audio-player-spotify-vibe.png)

- [ ] **Command Palette — Expandir ações base**
  - Expandir as ações base no Command Palette (`SpotlightDialog`) para cobrir tudo o que é suportado em `Ferramentas`.

- [ ] **Barra superior — Relógio/Cronômetro verde apenas em andamento**
  - O ícone de relógio só deve ficar verde quando houver uma contagem efetivamente em andamento.
  - ![Relógio destacado incorretamente](warning-wrong.png)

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

- [ ] **`Ocultar Letra` (`clearText`) com slide PPTX ativo fica tudo preto**
  - **Causa atual no Cordis (`ProjectorScreen.tsx:54,63`):** `showBackground` desliga o fundo quando `mode === 'PPTX'` (renderiza `scrim` preto), e `ProjectorForegroundLayer` retorna `null` quando `clearText` está ativo (escondendo também a imagem do slide dentro de `ForegroundTextDisplay`).
  - **Próximo passo:** confirmar/comparar o comportamento esperado no Holyrics (ex.: ignorar `clearText` para slides de imagem/PPTX, ou exibir o fundo global/padrão em vez de tela preta, já que tela preta é papel do `Blackout`).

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

---

## Precisa de design

- [ ] **Barra superior — Contador de monitores e blocos favoritáveis**
  - Mostrar o número de monitores conectados ao lado do ícone principal e avaliar agrupar esse ícone com `Abrir Telão` em um botão `ghost`.
  - Explorar alternativas/MVPs para o topo da tela inicial: mover a Bíblia também para `Ferramentas` e transformar a área superior em blocos favoritáveis/arrastáveis (automações, Bíblia, cronômetro até 17h ou configurável, etc.).

- [ ] **Melhorias visuais conversadas com o Gemini**
  - Item anotado sem detalhes ainda — registrar exatamente quais ajustes visuais ficaram definidos nessa conversa.

---

## Adiado

- [ ] **Integração com Lumikit SHOW (DMX / Iluminação)** *(Fora de escopo por enquanto)*
  - Endpoints mapeados a partir da instalação local e testados ao vivo via WebRemote HTTP (`http://192.168.1.12:5000/`).
  - Integração direcionada para nós de ação no módulo de automação (troca de cena, blackout, CUEs) conectados ao sistema de toasts.
  - **Especificação completa:** Ver `docs/plans/lumikit-integration-and-global-toasts.md`.
