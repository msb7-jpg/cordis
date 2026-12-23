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

- [x] **Media Player — Reverter waveform para barra linear + corrigir bug de estado vídeo ↔ áudio**
  - **Done (`531f4ec`):** Removidos `WaveformProgressBar.tsx` e `useWaveformData.ts`, voltando para barra linear com `unified-player-helpers.ts` e reset automático de `manualView` ao trocar mídia.
  - **Follow-up aberto:** Bug de duração/progresso/seek em vídeo ainda persiste (ver item `video-bug.png` abaixo).

- [x] **Media Card — Redesign do card de mídia + confirmação ao deletar (`file-card.png`)**
  - **Done (`ef7d403`, `531f4ec`, `93d947a`):** Ícones substituindo badges de texto, título sobre scrim semitransparente na própria imagem (`MediaGridCard.tsx`, `ThemeBackgroundPicker.tsx`) e `confirmDialog` ao deletar mídia (`media-grid-actions.ts`).

- [x] **Modais & Excesso de Cards — Auditar com screenshots + simplificar com container e dividers (`monitor-view-cards.md`)**
  - **Done (`ef7d403`, `7c4041b`, `a1b1ad9`, `93d947a`):** Simplificados modais principais com container + `border-t`/`Separator` e rails alinhados.
  - **Follow-up aberto:** Remover cards aninhados restantes na aba/modal de **Cronômetro/Palco/Alertas** (ver item abaixo).

- [x] **Media Player — Persistência de estado em JSON + botão quadrado de Stop**
  - **Done (`531f4ec`):** Persistência em JSON via `media-player-state-repository.ts` / `media-player-state-handlers.ts` + `media-playback-persistence.ts` e botão quadrado de **Stop** em `PlayerTransportControls.tsx`.

- [x] **CLI + Skills para Agentes — Comandos de automação/busca + tela em Ferramentas**
  - **Done (`578b21e`):** Expandida a CLI (`automation-commands.ts`, `content-commands.ts`) e adicionada a tela `AgentSkillsModal.tsx` em Ferramentas.

- [x] **Histórico de Automação — Visualização read-only estilo Power Automate**
  - **Done (`578b21e`):** Adicionados `AutomationHistoryGraphView.tsx`, `AutomationHistoryInspector.tsx` e `automation-history-helpers.ts` com grafo read-only e inspeção de logs no painel direito.

- [x] **Ícones — Padronizar cor (apenas 2 exceções) e unificar ícone de "Projetar"**
  - **Done (`ef7d403`):** Padronizados ícones para `Tv` e removidas cores decorativas nos menus de mídia, diagnóstico, topbar, keymap, remote e spotlight.
  - **Follow-up aberto:** Botão direito do roteiro de culto (`LiturgyContextMenu.tsx`) ainda tem ícones coloridos (ver item abaixo).

- [x] **Confirmação + Lixeira recuperável (soft-delete)**
  - **Done (`531f4ec`):** Criado slice `slices/trash/` (`TrashModal.tsx`, `trash-repository.ts`, `trash-router.ts`) acessível em Ferramentas + `confirmDialog` nas exclusões.

- [x] **Slide Cards — Implementar Opção A (Full-Bleed + Pílula) (`slide-big.png`, `slide-small.png`)**
  - **Done (`ef7d403`):** `SlidePreviewCard.tsx` e `LiveSlideThumbCard.tsx` atualizados para Opção A (full-bleed + pílula escura com índice).

- [x] **Glassmorphism estilo VS Code em menus de contexto e Command Palette**
  - **Done (`ef7d403`):** Aplicado em `context-menu.tsx` e `modal.tsx` (`SpotlightDialog`).

- [x] **Botões isolados sem borda (`variant="ghost"`)**
  - **Done (`ef7d403`):** Atualizados `TopBarToolsMenu.tsx`, `OperatorTopBar.tsx` e `OutputMonitorPanel.tsx`.

- [x] **Tecla `ESC` — Sair da projeção (espelhar Holyrics original)**
  - **Done (`ef7d403`):** `useOperatorShortcuts.ts` despacha `CLEAR_SCREEN` quando nenhum modal/Spotlight está aberto.
  - **Evidência no histórico git (`e295f7b~1`, Holyrics legado):**
    - `PresentationControl.java:157`, `BiblePresentationControl.java:108`, `AutomaticShowControl.java:175`: `ESC (27) -> t::exit`.
    - `VLCView.java:34`: `ESC (27) -> this::stop`.
    - `PresentationJDialog.java:516-540`: `exit()` para mídia/áudio da apresentação, fecha a sobreposição e restaura `WallpaperView.update()` (fundo padrão global), distinto de `F8` (wallpaper), `F9` (sem letra) e `F10` (tela preta).

- [x] **On-start-typing — Foco no Spotlight + redesign da navegação da Bíblia**
  - **Done (`ef7d403`, `531f4ec`, `a1b1ad9`):** Adicionado `autoFocus` em `SpotlightDialog.tsx`, removida busca rápida e redesenhada a barra/navegação da Bíblia (`BibleStudioSearchBar.tsx`, `BibleThreeClickNavigator.tsx`, `BibleStudioChapterToolbar.tsx`).

- [x] **Bíblia — Remover busca rápida definitivamente**
  - **Done (`a1b1ad9`):** Removidos `BibleFastLookupOverlay.tsx`, `BibleFastLookupPreview.tsx`, `useBibleFastLookup.ts`, `fast-lookup-machine.ts` e `fast-lookup-book-helpers.ts`.

- [ ] **Música — Fundo não recarrega imediatamente após salvar**
  - Ao clicar em salvar no plano de fundo de uma música, ele não recarrega o fundo logo em seguida — apenas ao clicar novamente na música duas vezes.
  - **Pontos prováveis:** `slices/songs/ui/` (fluxo de save/invalidação da query de música selecionada e atualização do estado local/projeção ao salvar `defaultBackground`).

- [ ] **Música — Salvar não fecha o modal de edição**
  - Ao salvar uma música, o modal de edição permanece aberto em vez de fechar automaticamente.
  - **Pontos prováveis:** `slices/songs/ui/` (callback `onSuccess` / `onClose` do modal de edição de música).

- [ ] **Letras / Roteiro — Remover busca de versículos bíblicos da aba Letras**
  - Não faz sentido na parte de Letras permitir pesquisar versículos da Bíblia.
  - **Pontos prováveis:** `slices/liturgy/ui/components/LiturgyLettersTab.tsx` / busca embutida de músicas/letras.

- [ ] **Roteiro — Remover cores restantes no menu de contexto (botão direito)**
  - O botão direito do roteiro de culto ainda exibe ícones coloridos (fora do padrão de apenas 2 exceções: projetar=verde, deletar=vermelho).
  - **Ponto mapeado:** `slices/liturgy/ui/components/LiturgyContextMenu.tsx`.

- [ ] **Rebrand — Migrar referências restantes de `lumen` para `cordis`**
  - Ainda existem várias referências a `lumen` no repositório (pacotes, caminhos de runtime, logs, comentários e UI/broadcast/daemon).
  - **Pontos mapeados:** `AGENTS.md`, `apps/broadcast/*`, `apps/daemon/package.json`, `apps/daemon/src/runtime-paths.ts`, `apps/daemon/src/cli*.ts`, `apps/daemon/src/api/*`, `apps/daemon/src/db/db-client.ts`, `apps/daemon/src/index.ts`, `apps/ui/package.json`, entre outros.

- [ ] **Feedback UX — Avaliar substituição de mensagens de erro/sucesso por toasts**
  - **Aberto (decisão):** Definir se banners/alertas inline de erro/sucesso devem migrar para um sistema global de toasts.

- [ ] **Mobile Remote (Operador & Pastor) — Melhorar ergonomia touch e carrossel de slides**
  - Versão de celular precisa de botões/topo maiores (parte inferior está coerente).
  - Unificar preview do telão e slides em um carrossel horizontal apenas: **arrastar não deve trocar o slide automaticamente** (exigir toque / duplo toque para trocar).
  - Corrigir pré-renderização da imagem do próximo slide ao arrastar e remover rótulos `"slide 2"` / `"slide 3"` que não aparecem no slide ativo.
  - **Pontos mapeados:** `slices/remote/ui/components/OperatorRemoteView.tsx`, `OperatorRemoteControlTab.tsx`, `PreacherRemoteView.tsx`, `SlideStageCarousel.tsx`, `RemoteSlideStrip.tsx`, `hooks/useSlideStageCarousel.ts`.

- [ ] **Mobile Remote (Bíblia) — Aumentar alvos de toque (livros e barra de pesquisa)**
  - Nomes dos livros e barra de pesquisa estão pequenos demais para uso em celular/tablet.
  - **Ponto mapeado:** `slices/remote/ui/components/OperatorRemoteBibleTab.tsx`.

- [ ] **Stage / Cronômetro — Remover cards aninhados nos diálogos**
  - Remover excesso de cards dentro de cards nas abas **Palco**, **Cronômetro** e **Alertas** (seguir padrão de container + `border-t` dividers).
  - **Pontos mapeados:** `slices/stage/ui/components/StageTabPanel.tsx`, `TimerTabPanel.tsx`, `TimerReadoutCard.tsx`, `AlertsTabPanel.tsx`.

- [ ] **Video Player — Tempo travado em `00:00 / 00:00` e seek não funciona (`video-bug.png`)**
  - ![alt text](video-bug.png)
  - O vídeo está reproduzindo no telão e o título aparece correto, mas a barra fica em `00:00 / 00:00` e não permite avançar/retroceder.
  - **Pontos mapeados:** `slices/media/ui/components/UnifiedMediaPlayerPanel.tsx`, `PlayerTransportControls.tsx`, `media/ui/store/media-playback-store.ts`, `media/ui/store/media-playback-helpers.ts`.

- [ ] **Mídia — Avaliar breadcrumb `"Raiz"` e coerência visual (`raiz.png`)**
  - ![alt text](raiz.png)
  - Questionamento: o que é `"Raiz"`, é realmente necessário, e por que as cores/estilo não parecem coerentes com o restante?
  - **Pontos mapeados:** `slices/media/ui/components/MediaFolderBreadcrumbs.tsx:58`, `MediaContextBatchSection.tsx:47`.

- [ ] **Atalhos (`KeymapModal`) — Remover ou desabilitar botão "Restaurar Padrões" enquanto edição não existe**
  - Não faz sentido exibir botão de restaurar atalhos se o usuário ainda não consegue editar os atalhos.
  - **Ponto mapeado:** `slices/keymap/ui/components/KeymapModal.tsx:81`.

- [ ] **PPTX / Workspace — Simplificar botões `"Foco Anterior"` / `"Próximo Foco"`**
  - Simplificar os botões de seta: não precisam de texto (`Anterior`/`Próximo`/`Foco Anterior`/`Próximo Foco`) nem cor diferente.
  - **Ponto mapeado:** `apps/ui/src/operator/components/PptxWorkspacePanel.tsx:105-108`.

- [x] **Desktop (Tauri) — Barra de título nativa / custom titlebar**
  - **Done:** Desativada decoração nativa (`"decorations": false`) na janela `main` em `apps/ui/src-tauri/tauri.conf.json`, adicionadas permissões em `apps/ui/src-tauri/capabilities/default.json`, criados `WindowControls.tsx` e `useWindowControls.ts`, e integrado `data-tauri-drag-region` na `OperatorTopBar.tsx`.

- [x] **Desktop / Web — Desabilitar menu de contexto padrão do navegador (`contextmenu`)**
  - **Done:** Criado `apps/ui/src/core/platform/native-context-menu.ts` (com teste unitário) e instalado em `apps/ui/src/main.tsx` para suprimir o menu nativo fora de campos editáveis (`input`/`textarea`/`contentEditable`), preservando menus customizados do Cordis.
