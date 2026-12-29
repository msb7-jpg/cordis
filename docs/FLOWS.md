# Screen Flows & User Journeys — Cordis (`.`)

> Canonical source of truth for end-to-end flows between screens, modals, remotes, and projection outputs.
> Per [`GEMINI.md`](../GEMINI.md), consult this document before changing any screen transition or business rule, and update it alongside the corresponding E2E tests whenever behavior changes.

---

## 1. Operator Console → Live Projector & Stage Sync

1. **Startup & Initial Sync:**
   - **Dev mode:** Operator opens `/` (`OperatorView`), Projector opens `/projector`, Stage opens `/stage`, Broadcast opens `:5174`.
   - **Packaged Desktop (Windows):** `Cordis.exe` enforces single-instance, shows the embedded Cordis Prism splash page (`src-tauri/splash/index.html`), spawns the `cordis-daemon` sidecar with `CORDIS_DATA_DIR` and `CORDIS_RESOURCES_DIR`, polls `GET http://127.0.0.1:4040/api/status`, and navigates `main`, `projector`, and `stage` to the same-origin daemon server (which also serves `/broadcast/` for OBS and `/remote/*` for LAN devices). Closing `main` exits Tauri and terminates the daemon process tree (waiting for port `4040` release). In-app updates download the package first, stop the daemon via `prepare_app_update`, and then launch the NSIS installer; `NSIS_HOOK_PREINSTALL` and `NSIS_HOOK_PREUNINSTALL` also stop any lingering `cordis-daemon.exe` before overwriting or removing files.
   - `CordisWebSocketStore` connects to `ws://<host>:4040/ws` and receives `SYNC_STATE` (`state`, `stageState`, `projectorConfig`, `globalTheme`).
2. **Workspace Preview vs. Live Projection:**
   - Selecting a song, Bible passage, media item, or PPTX deck in the left catalog loads it into the center **Workspace** without affecting the live projector.
   - Clicking a stanza, verse, slide, or media item (or pressing **Projetar**) dispatches `PRESENT_ITEM` / `JUMP_TO_SLIDE` via WebSocket (`POST /api/fsm/dispatch` or WS message).
   - Daemon FSM transitions `ScreenState` (incrementing `version`) and broadcasts `STATE_CHANGED` to all connected displays.
3. **Output Controls (`Controles de Saída`):**
   - Toggling **Blackout** (`F1`), **Ocultar Letra** (`F2` / `clearText`), **Papel de Parede** (`F3` / `showWallpaper`), or **Congelar** (`F4` / `freeze`) dispatches `TOGGLE_OUTPUT_CONTROL`. Clicking the 16:9 projection preview in `OutputMonitorPanel` also toggles **Congelar** (`freeze`), animating a procedural frost border around the preview (without affecting the live HDMI projector). **Blackout** animates a radial borders-to-center vignette on both preview and live output, displaying the centered `BLACKOUT ATIVO` badge only in the operator preview.
   - **Papel de Parede** (`F3`) displays `theme.wallpaper` above the active item without losing the selected slide or mutating the song/Bible background. Right-clicking media offers **Projetar em Tela Cheia**, **Definir como Papel de Parede** (`theme.wallpaper`), **Salvar em Fundos de Louvor**, and **Salvar em Fundos da Bíblia** — never mutating a hidden global `state.background`.
   - For `PPTX` image slides (`foreground.imageUrl`), **Ocultar Letra** preserves the slide artwork (Holyrics `F9` parity); for `text_fallback` PPTX decks, it hides text and restores the effective background instead of turning black. Solid black is exclusive to **Blackout**.
   - Active output control highlights exclusively with neutral/emerald studio indicators and immediately updates Projector, Stage, and Broadcast views.
4. **Bottom Live Slide Strip (`LiveSlideStrip`):**
   - Starts compact (`data-mode="empty"`) when nothing is live.
   - Expands automatically whenever any mode is live, mirroring `state.foreground.slides` independently of the center Workspace.
   - Single-clicking any 16:9 thumbnail dispatches `NAV_GOTO`; `Anterior`/`Próximo` navigate live slides; `ESC Sair` dispatches `CLEAR_SCREEN`; zoom (`-`/`+`) and `Minimizar`/`Expandir` persist in `localStorage`.
5. **ESC Stop-Presentation Hierarchy & Auto-Present on Secondary Monitor (Holyrics Parity):**
   - Pressing `Escape` always dismisses the topmost overlay first (Radix Select/Popover/Menu, Spotlight, Lightbox, or Modal) without stopping projection. With no overlay open, pressing `Escape` in either `OperatorView` or `/projector` dispatches `CLEAR_SCREEN`, keeping the projector window open on the configured wallpaper.
   - In Tauri desktop builds, when `autoPresentOnSecondary` is enabled (default `true`) and a secondary display is detected, the `projector` window opens fullscreen on that display showing `globalTheme.wallpaper` without stealing focus from the operator console. Monitor labels prefer OS EDID friendly names with graceful fallback.

---

## 2. Songs & Bible Lookup Flows

1. **Song Search & Import:**
   - Operator searches in the **Músicas** tab (debounced FTS5 query via `GET /api/songs?q=...`).
   - Selecting a song renders clean stanzas in `SongStanzaGrid` (no `[CORO]`/`[V1]` badges).
   - Opening the importer modal (`SongImporterModal`) in Create mode exposes `Editor / Nova Música`, `Buscar na Internet`, and `Importar Backup (.zip)`; in Edit mode (`songToEdit`), header import tabs are hidden, saved `defaultBackground` is pre-selected in the horizontal 16:9 `SongBackgroundCarousel` (and can be cleared via **Nenhum**), saving calls `POST /api/songs`, invalidates `songs` query keys, and selects the song.
2. **Bible Studio Dialog (`Ctrl+B`), Range Selection (`X–Y`) & Mobile Remote:**
   - Operator clicks the **`Bíblia`** button in `OperatorTopBar` (or presses `Ctrl+B` / chooses **Passagem Bíblica...** in the Roteiro context menu) to open the wide **`BibleStudioModal`** (`Modal size="2xl" height="fixed-xl"`).
   - Inside `BibleStudioModal`, the operator can: (a) type references, ranges, chapters, or keywords in `BibleStudioSearchBar` with explicit disambiguation chips (`Qual livro? [João] [Jó] ...`), while accented `"Jó 3"` resolves immediately to Jó; (b) browse side-by-side via `BibleThreeClickNavigator` (66 books in `Siglas`/`Nomes` + `Capítulos` + `Versículos`); or (c) step verse-by-verse with `ArrowLeft`/`ArrowRight` and the toolbar chevrons, **projecting the next/previous verse live immediately** (matching lyric navigation, starting from the currently live verse if present in the chapter and seamlessly crossing chapter boundaries).
   - Selecting contiguous verse ranges **`X–Y`** works identically via `Shift+Click` (reading pane or verse grid), `De–Até` controls, or typing `Jó 3:1-10`; clicking **`Roteiro · X–Y`** saves that exact range (and optional `dualVersion`) to `culto.json`.
   - Selecting a Bible item from the Roteiro renders the lean `BibleWorkspacePanel` (`BibleVerseGrid` with sub-range selection and **`Abrir Bíblia (Ctrl+B)`** shortcut). Mobile `/remote/operator` reuses the upgraded `BibleSearchExplorer` with disambiguation chips and range action cards.

---

## 3. Liturgy Schedule (`Roteiro Litúrgico`) Flow

1. Operator adds songs, Bible passages, media, or PPTX items to the **Roteiro** (`culto.json` via `PUT /api/liturgy`).
2. Reordering or clicking an item in `LiturgyScheduleColumn` focuses it in the Workspace or projects it directly.
3. ReturnStack (`PUSH_INTERRUPT` / `POP_RETURN`) allows interrupting a liturgy item with an urgent notice or verse and returning to the exact previous slide.
4. **Service Notes (`Anotação de Culto`):** Right-clicking the Roteiro and selecting **Anotação de Culto** opens `LiturgyNoteModal` to create a `TEXT` item (blank lines split multiple slides). Clicking a `TEXT` item opens `TextNoteWorkspacePanel` in the center Workspace (focus/double-click project with `mode: 'TEXT'`, `Editar`, or `Enviar ao Palco`). `QuickTextModal` also supports optional *"Adicionar também ao Roteiro"*.

---

## 4. Media, Audio & PPTX Flows

1. **Media Folders, Caching & Playback:**
   - Left-column catalogs (`MediaGridPanel`, `PptxFilesPanel`, `LiturgyRoteiroTab`, `SongSearchList`) use TanStack Query v5 caching with 4-state UI (`animate-pulse` skeleton → error with retry → empty → populated), preventing empty-state flashes on tab switches.
   - Media is isolated by category (`images/`, `videos/`, `audios/`) with path containment checks.
   - Video thumbnails resolve from daemon cache or optional `ffmpeg`; when `ffmpeg` is unavailable (returning `204`), `useVideoThumbnailFallback` captures a `480x270` JPEG frame client-side via offscreen `<video>` + `<canvas>` and uploads it to `POST /api/media/thumb/:id` for shared caching.
   - Single-clicking an `IMAGE`/`VIDEO` item selects it in the grid without altering `worshipBackground`; double-clicking projects it fullscreen (`mode: 'MEDIA'`, clearing foreground text). Setting a background from the media grid uses the explicit context menu action **Definir como Fundo de Louvor**. Single-clicking an `AUDIO` item loads `mediaPlaybackStore` via origin-aware `getMediaStreamUrl()` (resolving real media IDs from Roteiro `mediaSrc`), decodes waveform duration as fallback, supports `HEAD`/clamped HTTP `Range` streaming, queues pending seeks before `loadedmetadata`, and plays through the Web Audio equalizer (`[-12, +12] dB`).
   - Playback controls relay `MEDIA_PLAYBACK_COMMAND` / `MEDIA_PLAYBACK_STATUS` over `'screen-state'` WS.
   - Native `window.prompt()` and `window.confirm()` dialogs are replaced by the global Slate Pro Studio `DialogHost` (`dialogStore`, mounted in `App.tsx`) across automation flows, media folders/items, and PPTX/PDF folders/decks.
   - **Delete → Trash → Restore (`BR-MEDIA-03`):** Deleting any media file/folder, PPTX deck, or automation flow moves a backup snapshot into `.trash/` (`data/trash.json`) before removing the original. Opening **Ferramentas → Lixeira** (`TrashModal`) lists deleted items; clicking **Restaurar** puts the file/metadata back, rescans media on the daemon, and refreshes `media`, `pptx`, and `automation` UI caches.
   - Browser `/projector` window supports double-click or a discreet `Tela cheia` button to toggle fullscreen, requests `window-management` permission on user click, and matches Tauri monitor IDs consistently via `resolveTauriMonitorId`.
2. **PPTX/PDF Decks (Convert-Once High Fidelity):**
   - Uploading a `.pptx` extracts text metadata via OpenXML and runs serialized convert-once rasterization (`PowerPoint COM` → `LibreOffice Headless + mutool/pdftoppm/gs` → explicit `text_fallback`).
   - Rendered slides (PPTX and client-rendered PDFs) are stored under `assets/media/files/.renders/<deckId>/` and streamed via `GET /api/pptx/slides/:deckId/:slideIndex`.
   - Fallback decks display an amber warning in `PptxDeckRow` and `PptxWorkspacePanel` with a **Re-renderizar** action (`POST /api/pptx/rerender`), and detected engines are reported in `DiagnosticsModal` (`GET /api/pptx/capabilities`).
   - Selecting a deck shows slide thumbnails in the center Workspace and Live Slide Strip; clicking any slide projects it.

---

## 5. Spotlight, Remotes, Stage & Automation Flows

1. **Spotlight (`Cmd/Ctrl+K` or start typing):** Opens quick command & content search (`useSpotlightController`, plus `useTypeToSearch` when typing printable characters outside inputs/modals), allowing keyboard-only jump to songs, Bible verses, or output commands.
2. **Stage Display & Alerts:** Operator sends preacher messages or countdown timers from Stage controls (`STAGE_STATE_CHANGED`), rendered on `/stage` and `/preacher`.
3. **LAN Remotes:** Operator opens QR pairing modal (`RemotePairingModal`), generating role-scoped tokens (`OPERATOR` vs `PREACHER`). Remotes authenticate via `RemoteAuthManager` and dispatch authorized commands only. Both `/remote/operator` and `/remote/preacher` display a single unified 16:9 `SlideStageCarousel` showing actual rendered background artwork on every slide (dragging inspects without auto-switching slides; tapping selects explicitly) alongside `Anterior`/`Próximo` buttons. Preacher timer stays hidden when idle and uses ghost styling when running. Mobile `/remote/operator` places its 4 output controls (`Blackout`, `Ocultar letra`, `Papel de parede`, `Congelar`) as rounded icon-above-label pill buttons in the lower thumb zone above `Anterior`/`Próximo`, stacks navigation tabs vertically so icons never crush on narrow screens, uses full-width minimalist `BibleSearchExplorer` without an outer card border (single `LiveIndicator` dot instead of duplicate banners and sticky feedback), renders stateful `Projetar` / `No ar` buttons with shared order-aware live matching (`resolveLiveLiturgyItemId`) in the `Culto` tab, supports projecting `SONG`/`BIBLE`/`PPTX`/`TEXT` (multi-slide parity) and `COUNTDOWN` items (with icon-only `Pause`/`Play` resume and `RotateCcw` restart controls), and includes a duration selector (`10s/15s/30s`) on the `Alertas` tab. Pairing validation uses an explicit async request with a `4s` timeout and inline error feedback so re-submitting a wrong code never hangs loading.
4. **Automation DAG:** Operator edits visual trigger→action graphs in `AutomationModal` (`AutomationCanvas`), saved atomically to `automation.json` (`PUT /api/automation`) and executed on FSM events by `dag-runner.ts`. Domain labels avoid exposing internal `FSM` jargon (`Ação no Telão`, `Comando do Telão`, localized status/triggers). Clicking the OBS status button opens `ObsConnectionModal` to configure host/port/password, run `POST /api/automation/obs/test`, and trigger `POST /api/automation/obs/reconnect`. `NOTIFY_OPERATOR` action nodes can be wired after any trigger or `CONDITION` branch to publish `OPERATOR_TOAST` events over WebSocket (`screen-state`), surfaced globally in the operator console via Sonner (`useOperatorToastBridge`). Clicking any entry in `AutomationHistoryPanel` expands Power Automate-style per-node **Input/Output** JSON trace cards. Clicking **Testar Fluxo** replays `ExecutionTraceStep[]` sequentially (~500ms per node) with animated dashed edges, pulsing running nodes, emerald/rose completion badges, duration, and dimmed non-taken branches.
5. **Holyrics Configuration & Data Import:** Operator opens **Ferramentas → Importar do Holyrics** (`HolyricsImportModal`), which automatically calls `GET /api/holyrics-import/detect` to probe standard host installation paths (`C:\Holyrics\files`, `AppData`, `Program Files`, `~/Holyrics/files`, WSL `/mnt/c/...`). When detected, the primary install is scanned automatically (`POST /api/holyrics-import/scan`) so the operator lands directly on the transparent 3-state review (`Importáveis`, `Parciais`, `Não suportados` with explicit reasons) with zero manual work. Clicking **Voltar** shows detected installs as 1-click cards alongside manual folder path and `.hbac`/`.zip` upload fallbacks. Applying calls `POST /api/holyrics-import/apply` and displays the final report.
6. **CLI Access Control (`Linha de Comando (CLI)`):** Replaces the former `Skills & CLI` modal. Operator opens **Ferramentas → Linha de Comando (CLI)** (`CliAccessModal`), toggles **Acesso da CLI** via the same `Power` on/off control card as `RemoteServerControls` (`Ativa neste computador` / `Desativada`, default `false` saved to `data/cli-config.json`), reads the concise AI-agent/automation/OBS/liturgy workflow description and fixed note that commands only work while the Cordis window is open, and copies grouped prompts with a single **Copiar prompt** button per group. Mutating CLI commands always require the Operator UI window to stay connected (`OPERATOR_UI_CLOSED`), warn when no `/projector` is attached, and fail with `DAEMON_UNREACHABLE` when the app is closed. CLI content/stage commands align directly with `/api/bible/lookup`, `/api/stage/alert`, `/api/stage/timer`, `/api/stage/pastor-message`, and `/api/media/stream/:id`, while unknown `/api/*` routes return `404` JSON. `cordis status` stays available on loopback for diagnostics.
