![alt text](song-editor.png)

- [x] Okay, I'm a little bit bored with the edit/add new musics. The issue basically is that it also shows the buttons of search on the internet and the buttons of import as backup. I believe we could solve this using slots so that you we don't need to show the import and the other buttons in the edit music but we can show in the add a new music so that it's more intuitive, what I mean? And also the select background experience is not very intuitive because it's a drop-down menu and it should be similar to the other places that we have images. That's like, I can see the preview of the file, I can see kind of like this carousel where I can scroll to the side and apply the background to the music instead of this current way.
  - **Done (`ae2f3a8`):** Import/Internet tabs are now hidden when editing a song, saved background is pre-selected (and can be cleared with "Nenhum"), and the dropdown was replaced with a horizontal 16:9 thumbnail carousel.

- [x] faz sentido colocar um video como fundo de uma musica? como o holyrics faz?
  - **Answered:** Yes, and LumenLite already supports looping muted video backgrounds per song. Holyrics separates lyrics from Themes (which store looping MP4s via VLC).

- [ ] faz saentido ouvir a preview de um audio? como holyrics faz
  - **Open:** Holyrics uses one integrated media player (no separate headphone cue). Optional follow-up: decide if you want single-click-select + Play button only, or separate headphone cue output (`setSinkId`).

- [x] bugs no estado do audio em relação a control bar de controlar o ponto do audio em que momento ta e ver a duraçãoi, basicamente nao aparecia como se tivesse avançado, e dps ao manualmente clicar em alguma posicao nela, o audio nao ia para esta posição correspondente
  - **Done (`740c973`):** Fixed duration discovery (`durationchange`/`canplay` + waveform decoded duration fallback), queued seeks before `loadedmetadata`, clamped `Range`/`HEAD` streaming, resolved stream URLs for Tauri, and fixed Roteiro audio ID lookup.

- [x] Alguns pontos ainda estão com a cor azul BB no nosso design. E eu queria procurar e trocar pra seguir o padrão mesmo que a gente tava no design.md de utilizar o branco em contraste, né?
  - **Done (`cb71a01`):** Replaced baby blue (`#38bdf8`/`#0ea5e9`/`#7dd3fc`) with high-contrast white (`#f4f4f5`/`#ffffff`) in `index.css`, `DESIGN.md`, automation edge strokes, and waveform tokens.

- [x] Além disso, é outro ponto que a gente precisa repensar completamente para seguir a mesma lógica do Rollerx. Toda imagem que eu estou clicando, ele está colocando a imagem como plano de fundo da música. Mas na realidade o que eu quero que aconteça quando ele clica seja imagem ou vídeo, é colocar essa imagem como... o plano principal e não como fundo. A mesma coisa acontece para vídeo. This makes me wanna rethink how our current architecture is designed. Because for example, what is the FSM actually doing? Is it worth keeping it or should we remove it? This is the kind of question that we should be asking, especially to prevent our code to just turn into a modern whole lyrics with a lot of feature flags.
  - **Done (`740c973`):** Single-click on image/video now selects only (no longer overwrites `worshipBackground`); double-click projects fullscreen (`mode: 'MEDIA'`). Worship background is only changed via the explicit context menu option.
  - **FSM decision:** Keep it — it's a small (~200-line) pure reducer with 9 commands syncing 6 consumers. The confusion came from the click wiring bug and showing "FSM" jargon in the UI (now renamed).

- [x] -> ? `/api/media/thumb/${encodeURIComponent(selectedMediaBg.id)}`
alguns locais meio que jogados com essas hardcoded strings
  - **Done (`740c973`, `ae2f3a8`, `2057cd2`):** Centralized thumbnail/stream URL builders in `media-urls.ts` and moved raw `fetch()` calls (keymap, Vagalume, remote verify) to typed `httpClient` services.

- [ ] como resolver o prop drilling aonde o level for maior que 3? se eh que ta acontecendo
  - **Open:** Confirmed up to 6 levels deep (songs, Bible, Roteiro) and 4 levels (TopBar, media context menu). Refactor via composition slots + scoped contexts (`MediaGridContext` / `LiturgyTabContext`).

- [ ] como resolver o numero de props gigantesco nos componentes
  - **Open:** Confirmed up to 28 props (`MediaContextMenuProps`) and 21 props (`LiturgyScheduleColumnProps`, `OperatorTopBarProps`). Will shrink alongside the prop-drilling refactor above.

- [x] adicionar on start typing aonde for rlevante
  - **Done (`ae2f3a8`):** Added `useTypeToSearch` so typing a character outside inputs/modals opens Spotlight automatically.

- [x] Onde a gente já tiver o card verde, a gente não precisa também do Live Indicator, porque isso gera 
redundância e o usuário já consegue entender só com a borda verde. E acho que isso pode virar princípio do nosso design.md sobre a questão da redundância. Eu não preciso adicionar, por exemplo, duas coisas escritas na tela se lugar já tem, entende? Besides that on the songs, I would like to replace the icon with the green card, because I think it's more intuitive and easier to see.
  - **Done (`cb71a01`):** Added the Zero Visual Redundancy principle to `DESIGN.md`, removed duplicate `<LiveIndicator />` from green-bordered cards, and switched songs, liturgy, and media live cards to green border (`variant="positive"`).

![alt text](verse-construction)

- [x] Cara, isso aqui só tá muito feio. Vamos ver se a gente encontra pelo menos alguma referência visual bonita, porque não adianta só jogar as informações na cara do usuário. Da versão de João V8, completamente sem necessidade. Tá muito feio. Tá difícil de entender esse design desse jeito.
  - **Done (`cb71a01`):** Formatted references cleanly as `João 3:8 · ACF` (no `3:1-36 (v.8)`), removed the heavy floating pill, placed an understated caption beneath balanced text, and added a radial legibility scrim over photos/videos. *(Note: the typo `"étodo"` in João 3:8 comes from the source `pt_acrf.bib` file.)*

- [x] Por fim, eu queria também pegar a inspiração de como o holyrics faz para entrar no modo tela cheia. Porque basicamente no Rolirics, quando você clica duas vezes, ele meio que já começa a apresentar em algum dos monitores, sabe? E no nosso eu não entendi muito bem ele. Começa a apresentar, ele não bota nenhum dos meus monitores em tela cheia. Eu sei que tem botão de eu abrir e ver o preview, mas assim, eu queria pegar pouco de inspiração também do roleiro original e de como isso era feito.
  - **Done (`740c973`):** Fixed Tauri monitor ID matching and error logging, requested browser `window-management` permission on click, and added double-click fullscreen + discreet `Tela cheia` button on `/projector`.

![alt text](try-download-bible)
- [x] ao tentar baixar uma versão tive vamos entender e corrigir esses problemas
  - **Done (`740c973`):** Wired the existing `bible-online-sources.ts` downloader into `BibleDownloader.installVersionAsync` and removed the hardcoded `31.106` verse count for uninstalled translations.

- [x] Queria aproveitar para trocar o badge verdinho de instalado por algum ícone. Que seja equivalente ao encontro moderno que se usa para algo que tem instalado.
  - **Done (`740c973`):** Replaced the green `INSTALADA` badge with a `CircleCheck` icon (`aria-label="Instalada"`).

- [x] Sinal de automação. Então ação fsm que eu não entendi pra que parece um jargão técnico. E eu queria que você me ajudasse a entender se faz sentido. Porque provavelmente a gente deveria usar um nome mais adequado. Besides that it appears somewhere written OBS disconnected. What does this even mean? Where can I see the OBS connection for this to be written here? It's not very clear for the user. Also, I feel like we need more tests to cover the full automation flow process.
  - **Done (`9730384`):** Renamed `Ação FSM` → `Ação no Telão` (`Comando do Telão`, `OBS Studio`, `Requisição HTTP`, `Aguardar`), made the OBS status pill clickable opening `ObsConnectionModal` (host/port/password, Test, Save & Reconnect), and added UI unit tests.
  - **Still open:** Full Playwright E2E test (`e2e/automation.e2e.ts`) covering the entire automation flow end-to-end.

- [x] Last but not least, I would like a full log inspection for any automation flow where basically it's very similar to PowerAutomate, where I can inspect the nodes and I can see what was the input that node received and what was the output after it finished it.
  - **Done (`9730384`):** Captured per-node `input`/`output`/`error`/`durationMs` in `DagRunner` and upgraded `AutomationHistoryPanel` with expandable run → node JSON inspection cards.

- [x] ![alt text](native-input.png) And it seems almost kind of like a joke that it's using a native. Prompt input where I have to type the name of the new automation flow which is very ugly and it's not following our design.md and our patterns.
  - **Done (`740c973`):** Replaced all 11 native `window.prompt()` / `window.confirm()` calls (automation, media, PPTX) with the global Slate Pro Studio `DialogHost`.

- [~] I would like to start adding a built-in connection to LumKit. For that I will download and you have to inspect the source code to find the endpoints and how they are mapped.
  - **Deferred (out of scope):** User decided to leave Lumikit integration out for now.

- [ ] revisar a linguagem onipresente do sistema como um todo
  - **Open (partially done):** Automation jargon was cleaned up (`9730384`). Remaining mixed PT/EN terms (`Blackout`, `Lower Third`, `Reset`, `Preview`, `fallback`, `Timer`) still need a final consistency pass.

- [ ] **Media Player — Reverter waveform para barra linear + corrigir bug de estado vídeo ↔ áudio**
  - Eu queria reverter a situação do player de áudio barra vídeo, não tá tão legal essa questão das ondas. Eu prefiro só voltar pro controle nativo da linha reta estilo barra progresso com bolinha no final.
  - **Bug reportado:** Não mostrava o estado corretamente — o vídeo já estava passando e a barra continuava vazia, além de continuar exibindo modo Áudio quando era Vídeo (e vice-versa).
  - **Pontos mapeados:** `UnifiedMediaPlayerPanel.tsx` (`WaveformProgressBar` + `manualView` que não reseta para `'AUTO'` ao trocar mídia) e `media-playback-helpers.ts`.

- [ ] **Media Card — Redesign do card de mídia + confirmação ao deletar (`file-card.png`)**
  - Remover badge texto `"VÍDEO"`/`"IMG"`/`"ÁUDIO"` e trocar por ícones de imagem/vídeo/áudio.
  - Remover o footer separado e exibir o título sobre fundo preto bem transparente/semitransparente dentro da própria imagem.
  - Replicar padrão onde houver card semelhante (`MediaGridCard.tsx`, `ThemeBackgroundPicker.tsx`).
  - Adicionar `confirmDialog` ao deletar mídia individual (`media-grid-actions.ts`: `ids.length === 1` e `handleDeleteMedia` deletam direto hoje).

- [ ] **Modais & Excesso de Cards — Auditar com screenshots + simplificar com container e dividers (`monitor-view-cards.md`)**
  - Remover excesso de cards/caixas aninhadas nos modais e telas, trocando por container principal + `border-t` dividers (`MonitorConfigModal.tsx`, `MonitorTypographySection.tsx`, `MonitorCalibrationSection.tsx`, `ProjectionThemeModal.tsx`, `DiagnosticsModal.tsx`, `AutomationHistoryPanel.tsx`).
  - **Decisão:** Não fixar tamanho padrão agora — tirar screenshots dos modais e avaliar quais estão pequenos pelo conteúdo real dentro.

- [ ] **Media Player — Persistência de estado em JSON + botão quadrado de Stop**
  - Persistir último áudio/vídeo de introdução carregado entre sessões (como no Holyrics).
  - **Decisão:** Persistir em arquivo **JSON** no daemon (ex.: `media-player-state.json`, validado com Zod v4) para facilitar inspeção.
  - Adicionar botão quadrado de **Stop** em `PlayerTransportControls.tsx`.

- [ ] **CLI + Skills para Agentes — Comandos de automação/busca + tela em Ferramentas**
  - Expandir a CLI do Cordis (`apps/daemon/src/cli.ts`) priorizando: **`automation`** (incluindo **inspeção de logs**), **busca de músicas**, **roteiro de culto**, etc.
  - Criar tela dentro do menu **Ferramentas** com *skills*/prompts copiáveis (e caminhos) para o usuário colar no agente e automatizar fluxos.

- [ ] **Histórico de Automação — Visualização read-only estilo Power Automate**
  - Trocar a inspeção apenas em lista JSON (`AutomationHistoryPanel.tsx`) por um preview do grafo em modo **read-only**, onde clicar em cada node abre seus logs (`input`/`output`/`error`/`durationMs`) no painel direito.

- [ ] **Ícones — Padronizar cor (apenas 2 exceções) e unificar ícone de "Projetar"**
  - Remover cores decorativas em ícones, mantendo **apenas 2 exceções coloridas**: **projetar agora** (verde) e **deletar** (vermelho).
  - Pontos encontrados com cores extras: `MediaContextItemSection.tsx`, `MediaContextDirectorySections.tsx`, `MediaContextBatchSection.tsx`, `DiagnosticsModal.tsx`, `TopBarStageStatusButtons.tsx`, `MonitorConfigModal.tsx`, `UnifiedMediaPlayerPanel.tsx`, `SpotlightSongResults.tsx`, `SpotlightBibleResults.tsx`, `KeymapModal.tsx`, `RemotePairingModal.tsx`.
  - **Decisão (linguagem ubíqua):** Padronizar o ícone de **"Projetar / Enviar ao Palco"** para o **ícone da TV (`Tv`)** em todo o app (substituindo `Presentation` em mídia, `Play` na Bíblia/PPTX e `Send` em anotações de culto).

- [ ] **Confirmação + Lixeira recuperável (soft-delete)**
  - **Decisão:** Usar **`confirmDialog` + Lixeira** (recuperável).
  - A **Lixeira** deve ficar acessível pelo menu **Ferramentas** e também pelo **Command Palette (`SpotlightDialog`)**.
  - Pontos hoje sem confirmação: `media-grid-actions.ts` (delete individual), `useProjectionThemeDraft.ts` (delete fundo), `useLiturgyController.ts` (remover item roteiro), `BibleDownloadModal.tsx` (remover versão), `useAutomationModal.ts` (limpar histórico), e alinhar `AutomationModal.tsx` (hoje usa duplo clique inline).

- [ ] **Slide Cards — Implementar Opção A (Full-Bleed + Pílula) (`slide-big.png`, `slide-small.png`)**
  - Reduzir padding interno em volta da imagem (`SlidePreviewCard.tsx`, `LiveSlideThumbCard.tsx`) para preencher mais o card e colocar o número dentro da imagem.
  - **Decisão:** Protótipo `slide-card-mvp.html` aprovado com **Opção A — Full-Bleed + Pílula** (zero padding interno, imagem 100%, pílula escura translúcida discreta no canto superior esquerdo com o índice numérico).

- [ ] **Glassmorphism estilo VS Code em menus de contexto e Command Palette**
  - Aplicar efeito translúcido/`backdrop-blur` inspirado no VS Code em `context-menu.tsx` (right-click) e `SpotlightDialog` (`modal.tsx`).

- [ ] **Botões isolados sem borda (`variant="ghost"`)**
  - Remover bordas de botões isolados seguindo o padrão de `TopBarEventMenu.tsx` (`variant="ghost"`).
  - Exemplos: `Ferramentas` (`TopBarToolsMenu.tsx`), `Bíblia` (`OperatorTopBar.tsx`), `Monitor` (`OutputMonitorPanel.tsx` — também remover o texto `"1 Monitor"` e deixar apenas o ícone).

- [ ] **Tecla `ESC` — Sair da projeção (espelhar Holyrics original)**
  - **Bug atual:** `useOperatorShortcuts.ts` (`NAV_CLEAR`) só fecha o Spotlight; nunca despacha `CLEAR_SCREEN`.
  - **Evidência no histórico git (`e295f7b~1`, Holyrics legado):**
    - `PresentationControl.java:157`, `BiblePresentationControl.java:108`, `AutomaticShowControl.java:175`: `ESC (27) -> t::exit`.
    - `VLCView.java:34`: `ESC (27) -> this::stop`.
    - `PresentationJDialog.java:516-540`: `exit()` para mídia/áudio da apresentação, fecha a sobreposição e restaura `WallpaperView.update()` (fundo padrão global), distinto de `F8` (wallpaper), `F9` (sem letra) e `F10` (tela preta).
  - **Ajuste necessário:** Quando nenhum modal/Spotlight estiver aberto, `ESC` deve despachar `CLEAR_SCREEN` e garantir retorno ao fundo padrão global (`EMPTY`).

- [ ] **On-start-typing — Foco no Spotlight + redesign da navegação da Bíblia**
  - **Bug confirmado:** `<Command.Input>` em `SpotlightDialog.tsx:72` não tem `autoFocus`.
  - Na tela da Bíblia (`F7`), digitar deve acionar a busca de versículo.
  - **Decisão:** A coluna direita `BibleThreeClickNavigator` está ocupando muito espaço e visualmente poluída — repensar o layout antes de implementar.