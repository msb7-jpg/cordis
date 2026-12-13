# Rules & Reality Map — `new-holyrics`

> **Scope:** Runtime behavior as implemented in `new-holyrics/` (`packages/core`, `apps/daemon`, `apps/ui`, `apps/broadcast`, and all 12 `slices/*`).
> **Note:** Neither `docs/FLOWS.md` nor `docs/BUSINESS_RULES.md` exists in the repository; all findings below are derived directly from source code.
> **Paths:** All `file:line` citations are relative to `new-holyrics/`.

---

## System Topology Overview

- **Daemon (`apps/daemon/src/index.ts:38-110`):** Bun HTTP + WebSocket server on `0.0.0.0:${PORT || 4040}`. Uses SQLite (`lumenlite.db`, WAL mode) and atomic `.json` files in `cwd` / `data/`. Broadcasts state updates on WebSocket topic `'screen-state'`.
- **UI App (`apps/ui/src/App.tsx:139-199`):** Single-page React app routing by `window.location.pathname`:
  - `/` (or any unmatched path) → `OperatorView`
  - `/projector` → `ProjectorView`
  - `/stage` → `StageView`
  - `/remote/preacher` → `RemoteTokenGate(requiredRole="preacher")` → `PreacherRemoteView`
  - `/remote/operator` → `RemoteTokenGate(requiredRole="operator")` → `OperatorRemoteView`
- **Broadcast App (`apps/broadcast/src/`):** Standalone Vite/React overlay app (`BroadcastView`) connecting to `ws://localhost:4040/ws?type=broadcast`.

---

## 1. Active Business Rules & Validations

### 1.1 Core FSM, Engine & Daemon (`packages/core`, `apps/daemon`)

1. **Initial `ScreenState` (`packages/core/src/fsm/screen-state.ts:72-97`):**
   - `version: 1`, `projectedAt: null`, `mode: 'EMPTY'`, `activeItemId: null`.
   - `outputControl`: `{ blackout: false, clearText: false, clearBg: false, freeze: false }`.
   - `background` & `worshipBackground`: `{ type: 'color', source: '#0F172A' }`.
   - `foreground`: `{ content: [], slideIndex: 0, totalSlides: 0 }`.
2. **FSM Zod Schemas (`packages/core/src/fsm/screen-state.ts:22-44`):**
   - `SlideItemSchema` (`:22-28`) and `ForegroundLayerSchema` (`:32-44`) are defined and exported (`packages/core/src/index.ts:38-39`), but are **not** invoked at runtime in `fsmReducer`, `FsmEngine`, `fsm-router.ts`, or `ws-handler.ts`.
3. **FSM Reducer Transitions & Guards (`packages/core/src/fsm/fsm-reducer.ts`):**
   - Every valid transition increments `version = state.version + 1` and sets `timestamp = Date.now()` (`:44-45`).
   - `NAV_NEXT` (`:48-62`): no-op if `totalSlides <= 0` or `nextSlide === slideIndex`; clamps `Math.min(slideIndex + 1, totalSlides - 1)`.
   - `NAV_PREV` (`:64-75`): no-op if `totalSlides <= 0` or `prevSlide === slideIndex`; clamps `Math.max(slideIndex - 1, 0)`.
   - `NAV_GOTO` (`:77-90`): clamps `Math.max(0, Math.min(action.slideIndex, Math.max(0, totalSlides - 1)))`; no-op if unchanged.
   - `TOGGLE_OUTPUT_CONTROL` (`:92-102`): flips boolean `state.outputControl[action.target]`.
   - `SET_OUTPUT_CONTROL` (`:104-114`): merges partial `action.mask` into `state.outputControl`.
   - `CLEAR_OUTPUT_CONTROL` (`:116-128`): resets `blackout`, `clearText`, `clearBg`, `freeze` to `false`.
   - `PRESENT_ITEM` (`:130-174`): sets `projectedAt: timestamp`, `mode`, `activeItemId`; **forces `outputControl.blackout = false` and `outputControl.clearText = false`** (preserves `clearBg` and `freeze`, `:147-151`, `:168-172`). When `mode === 'MEDIA'` (`:131-153`), clears `foreground` (`content: []`, `slides: []`, `slideIndex: 0`, `totalSlides: 0`, keeps `title`) and uses `action.background ?? state.background`; otherwise uses `resolveForegroundSlide` and `action.background ?? state.worshipBackground` (`:155-173`).
   - `SET_BACKGROUND` (`:176-184`): updates both `background` and `worshipBackground`.
   - `CLEAR_SCREEN` (`:186-201`): sets `projectedAt: null`, `mode: 'EMPTY'`, `activeItemId: null`, resets `foreground`; restores `background` to `worshipBackground` only if `state.mode === 'MEDIA'`; preserves `outputControl`.
4. **`FsmEngine` & `ReturnStack` (`packages/core/src/fsm/fsm-engine.ts`, `return-stack.ts`):**
   - `dispatch` (`fsm-engine.ts:42-53`): notifies `listeners` only on referential inequality (`this.state !== prevState`).
   - `interrupt` (`:61-64`) & `returnFromInterrupt` (`:71-87`): push/pop `ReturnStack` (`maxSize = 10`, evicts oldest via `shift()` at `return-stack.ts:16,25-30`).
5. **Daemon Startup, SQLite & HTTP/WS Guards (`apps/daemon/src/`):**
   - SQLite (`db/db-client.ts:15-20`): `lumenlite.db` with `PRAGMA journal_mode = WAL;` and `PRAGMA synchronous = NORMAL;`.
   - Seeding (`index.ts:69-79`): seeds `default-songs.json` if `songs` empty; seeds `pt_acrf.bib` as `'ACF'` if `!bibleRepo.hasBibles()`.
   - CORS (`api/context.ts:42-46`, `api/router.ts:43-45`): `Access-Control-Allow-Origin: *`, `OPTIONS` returns `200`. No auth guard on core HTTP/WS routes.
   - `POST /api/fsm/dispatch` (`api/routes/fsm-router.ts:42-66`): rejects with `400` if `!body.command || !body.command.type`.
   - CLI (`cli.ts:14-593`): exits `0` on `--help` or empty args (`:105-108`); exits `1` on missing required args, `isNaN(targetIndex)` (`:189-193`), unknown commands (`:592-593`), or non-2xx HTTP responses (`:128-143`).

### 1.2 UI Shell, Navigation, Display & Broadcast (`apps/ui`, `apps/broadcast`, `slices/navigation`, `slices/hitems`)

1. **Boot & Query Defaults (`apps/ui/src/`):**
   - `main.tsx:12`: connects `wsStore.connect()` once at module load.
   - `core/query/query-client.ts:7-16`: `staleTime: 30_000`, `gcTime: 300_000`, `retry: 1`, `refetchOnWindowFocus: false`.
   - `core/network/http-client.ts:49-103`: base URL hardcoded to `http://localhost:4040`, `timeout: 8000`, `retry: 0`; `sanitizeParams` strips `undefined | null | ''`; `unwrapAndParse` throws `ApiError` on `!response.ok || !body.ok` or Zod `safeParse` failure.
   - `core/sync/ws-client.ts:77-162, 187-193`: hardcoded `ws://localhost:4040/ws?type=operator`; no-op `connect()` if `OPEN | CONNECTING`; exponential reconnect backoff `1500ms * 1.5^n` capped at `10_000ms` (unless `explicitDisconnect`); `dispatch()` drops commands with `console.warn` if socket is not `OPEN`.
2. **Remote Token Gate (`apps/ui/src/App.tsx:20-68`):**
   - Reads `?token=` query param. Empty token immediately sets `status = 'denied'`.
   - Calls `remoteService.verifyToken(token.trim())`: denies if `!res.valid`, or if `requiredRole === 'operator' && res.role !== 'operator'` (`:52-56`). Note: `requiredRole === 'preacher'` accepts any valid token regardless of `res.role`.
3. **Operator Workspace & Projection Guards (`apps/ui/src/operator/`):**
   - Auto-selects `songs[0].id` when `!workspaceItem && !selectedSongId && !activeBible && songs.length > 0` (`useOperatorController.ts:100-107`).
   - 120ms search debounce; `useOperatorController.ts:97` and `useSpotlightController.ts:59,72` hardcode `'ACF'` for Bible queries; `Spotlight` disables song & Bible FTS queries when `bibleLookup` is truthy (`useSpotlightController.ts:67,75`).
   - Song slides prepend a `CAPA` cover slide (`slideIndex: 0`) before `song.sections` (`useOperatorController.ts:158-195`).
   - Fullscreen media projection ignores `AUDIO` items (`useOperatorController.ts:247-249`) and pauses audio via `mediaPlaybackStore.pauseAudio()` before projecting `VIDEO` (`:260-262`).
   - Global `Enter` keydown (`OperatorView.tsx:168-182`) projects `workspaceItem` at `workspaceFocusedIndex` unless focus is in `INPUT`, `TEXTAREA`, or `isContentEditable`.
4. **Projector & Broadcast Layer Precedence:**
   - `ProjectorScreen.tsx:48-52, 72-129`: (1) `freeze` renders `frozenStateRef.current` snapshot; (2) `blackout` overrides all layers with black screen; (3) `clearBg` or `mode === 'PPTX'` forces black background; (4) `clearText` hides countdown and foreground text; (5) `mode === 'MEDIA'` suppresses `ForegroundTextDisplay`; (6) `LowerThirdOverlay` renders whenever `!blackout`.
   - `BroadcastView.tsx:17-26`: renders transparent empty div if `!isConnected || state.outputControl.blackout`; hides slide text if `clearText || state.mode === 'EMPTY' || !foreground.content.length`.
5. **Theme, Calibration & Text Sanitization (`slices/navigation/`):**
   - `mergeProjectorWithTheme` (`projector-contracts.ts:148-173`): inherits `globalTheme` properties only when `projectorConfig` still matches `DEFAULT_PROJECTOR_CONFIG`.
   - `resolveEffectiveBackground` (`:183-218`): skips theme for `MEDIA`; uses `bibleBackground` for `BIBLE`; replaces `defaultBackground` only when `stateBackground` is default `#0F172A`.
   - Zod bounds (`projector-contracts.ts:27-66, 108-121`; `broadcast-contracts.ts:60-66`): `offsetX/Y ∈ [-400, 400]`, `scaleX/Y ∈ [0.5, 1.5]`, `width ∈ [640, 7680]`, `height ∈ [480, 4320]`, `safeAreaMarginPercent ∈ [0, 30]`, `fontSizeScale ∈ [0.5, 2.0]`, `maxLinesPerSlide ∈ [1, 10]`, `videoCrossfadeDurationMs ∈ [50, 1000]`, broadcast `fontSize ∈ [12, 120]`, `backgroundOpacity ∈ [0, 1]`.
   - `useAutoFitText` (`useAutoFitText.ts:32-111`): binary search on offscreen `div` + `ResizeObserver`; `ForegroundTextDisplay.tsx:52-63` scales result by `fontSizeScale` with floor `8px` (preview) / `16px` (live).
   - `text-sanitizer.ts:15-55`: strips section tags (`[V1]`, `[CORO]`, `[REFRÃO]`, etc.) and filters empty lines.
   - `DisplayRepository` (`display-repository.ts:71-199`): atomic `.tmp` + `renameSync` writes for `broadcast-settings.json`, `projector-settings.json`, `theme-settings.json`.
6. **`HItemSchema` (`slices/hitems/contracts/hitem-contracts.ts:16-117`):**
   - Discriminated union on `type`: `SONG`, `BIBLE` (default `version='ACF'`), `MEDIA` (default `mediaType='IMAGE'`), `PPTX`, `TEXT` (default `category='ANNOUNCEMENT'`), `COUNTDOWN` (default `targetDurationSeconds=300`).

### 1.3 Songs, Bible & Liturgy (`slices/songs`, `slices/bible`, `slices/liturgy`)

1. **Songs (`slices/songs/`):**
   - `SongSchema` (`song-contracts.ts:19-28`): requires `id`, `title`, `sections` (`index > 0`).
   - `SongRepository` (`song-repository.ts:29-271`): SQLite `songs` + FTS5 `songs_fts` (`unicode61 remove_diacritics 2`). `upsertSong` validates via `SongSchema.parse` and updates both tables in a transaction. `search` falls back to `LIKE` on FTS5 syntax error. `seedIfEmpty` inserts only when `count() === 0`.
   - `SongHistoryRepository` (`song-history-repository.ts:15, 59-89`): deduplicates plays per `songId` within `HISTORY_DEDUP_WINDOW_MS = 30 * 60 * 1000` (30 min).
   - `tag-cleaner.ts` (`:19-170`) & `holyrics-importer.ts` (`:18-102`): strips Holyrics HTML/formatting tags, splits on `\n{2,}`, maps 0-based `order` indices, falls back to `[cleanTitle || 'Letra vazia']`; `importHolyricsBatch` skips songs with empty title or 0 sections.
   - `VagalumeClient` (`vagalume-client.ts:68-251`): queries `lrclib.net/api/search`, skips tracks without `plainLyrics`, deduplicates by `title::band`, caps at 20 results.
   - `SongImporterModal.tsx:130-136`: requires non-empty `title` and `liveSlides.length > 0`.
2. **Bible (`slices/bible/`):**
   - `parseVerseReference` (`verse-parser.ts:185-215`): matches 66 Portuguese book names/abbreviations (`CANONICAL_BOOKS`), enforces `chapter > 0`, `verseStart > 0`, and `verseEnd >= verseStart`.
   - `extractHolyricsBibBuffer` (`bib-extractor.ts:20-98`): decrypts `.bib` with `aes-128-cbc` (key = first 16 chars of uppercase hex SHA-256 of `'$%#@keyOBJ*&¨bib'`, IV = `'AAAAAAAAAAAAAAAA'`) + `zlib.inflateSync`.
   - `BibleRepository` (`bible-repository.ts:48-374`): SQLite `bibles`, `bible_books`, `bible_verses`, `bible_verses_fts`. `seedFromExtractedData` skips if `versionId` exists. `removeVersion` refuses deletion (`false`) if total installed versions `<= 1` (`:358-363`).
   - `bible-router.ts:33-167`: `/lookup` requires valid `ref` (`400`); `/downloads/install` requires `versionId` (`400`).
3. **Liturgy (`slices/liturgy/`):**
   - `LiturgyFileSchema` (`liturgy-schema.ts:29-37`), `QuickTextPayloadSchema` (`:60-65`, `text.min(1)`), `validateLiturgy` (`preflight-validator.ts:16-33`).
   - `LiturgyRepository` (`liturgy-repository.ts:51-202`): persists `culto.json` atomically (`renameSync`). `getCurrentLiturgy` writes `DEFAULT_LITURGY` if missing and falls back to it on parse error. `reorderItems` appends any items omitted from `itemIds` (`:138-140`).
   - `liturgy-router.ts`: `/save` validates via `validateLiturgy` (`400`); `/title` requires non-empty string (`400`); `/quick-text` validates `QuickTextPayloadSchema`.

### 1.4 Media, PPTX & Keymap (`slices/media`, `slices/pptx`, `slices/keymap`)

1. **Media (`slices/media/`):**
   - `MediaRepository` (`media-repository.ts:58-678`): manages `assets/media/{images,videos,audios}` and `media-playlists.json` (atomic `.tmp` + `renameSync`).
   - Path traversal guard `resolveSafeMediaPath` (`:183-191`) blocks paths outside `baseDir`.
   - Supported extensions: Video (`.mp4/.webm/.mov/.mkv`), Image (`.png/.jpg/.jpeg/.webp/.svg`), Audio (`.mp3/.wav/.ogg/.flac/.m4a/.aac`).
   - `deleteFolder` (`:366`) refuses to delete category root. `createFolder` & `rename*` sanitize special characters and reject empty names.
   - `media-router.ts`: thumbnail cache in `.lumen-cache/thumbs/` with `inflightThumbJobs` deduplication (`:66-125`), ImageMagick `convert` (image) / `ffmpeg` (video); `206 Partial Content` Range streaming (`:244-288`).
   - `mediaPlaybackStore` (`media-playback-store.ts:79-497`): enforces Audio/Video mutual exclusion (playing unmuted video pauses audio and vice versa); Web Audio graph (`lowFilter` 120Hz, `midFilter` 1kHz, `highFilter` 6kHz, `masterGain`, `analyser`); clamps volume `[0, 1]`, EQ `[-12, 12]`; handles `repeatMode` (`off | all | one`) and `shuffle`.
   - `useMarqueeSelection` (`useMarqueeSelection.ts:77-239`): `>5px` drag threshold; `Shift+Click` range, `Ctrl/Meta+Click` toggle; `Escape` clears, `Delete`/`Backspace` triggers delete when not in text input.
2. **PPTX (`slices/pptx/`):**
   - `PptxPresentationSchema` (`pptx-contracts.ts:23-32`).
   - `pptx-extractor.ts:91-218`: unzips `.pptx`, sorts `ppt/slides/slideN.xml` numerically, extracts `<p>` runs, embeds slide `.rels` image **only when `textLines.length === 0`** (`:138`); PDF daemon fallback extracts `(...) Tj` strings. Client `pdf-renderer.ts:21-83` renders PDF pages to JPEG (`0.85`, scale `1.0..2.0`).
   - `PptxRepository` (`pptx-repository.ts:34-336`): persists `data/pptx-decks.json` and `assets/media/files/`, guards paths via `resolveSafePath`, refuses root folder deletion (`:267`).
3. **Keymap (`slices/keymap/`):**
   - `matchesKeyCombo` (`keymap-contracts.ts:184-245`): exact modifier matching (`CommandOrControl` accepts `metaKey || ctrlKey`).
   - `KeymapRepository` (`keymap-repository.ts:38-84`): atomic `keybindings.json` persistence; falls back to `DEFAULT_KEYMAP_CONFIG` on missing/invalid file.
   - `useKeybindings` (`useKeybindings.ts:38-70`): skips all bindings in `INPUT`/`TEXTAREA`/`contentEditable` except `NAV_CLEAR`; skips `NAV_NEXT`/`NAV_PREV` when `isModalOpen === true`.

### 1.5 Automation, Stage & Remote (`slices/automation`, `slices/stage`, `slices/remote`)

1. **Automation (`slices/automation/`):**
   - `validateGraphAcyclic` (`automation-contracts.ts:194-256`): rejects missing source/target nodes, self-loops, and cycles (3-color DFS).
   - `AutomationRepository` (`automation-repository.ts:46-98`): atomic `automation.json` persistence; `load()` falls back to `DEFAULT_AUTOMATION_GRAPH` on cycle/parse error; `save()` throws on validation/cycle error.
   - `DagRunner` (`dag-runner.ts:101-372`): reloads `automation.json` on every trigger; skips if `!graph.enabled` or `nodes.length === 0`; skips disabled flows; runs matched trigger roots via `Promise.allSettled`; catches per-node errors without aborting; `evaluateCondition` compares `mode`, `slideIndex`, `tag`/`content`, `outputControl` (case-insensitive strings or `Number()` for `greater_than`/`less_than`); caps in-memory `history` at 50 entries; HTTP actions enforce `timeoutMs` (default `500ms`) via `AbortController`.
   - `ObsClient` (`obs-client.ts:62-268`): OBS WebSocket v5 auth (`base64(sha256(base64(sha256(password + salt)) + challenge))`), `1000ms` default request timeout, exponential reconnect `3s..30s`.
2. **Stage (`slices/stage/`):**
   - `CreateAlertInputSchema` (`stage-contracts.ts:38-44`): `message.min(1)`, `durationSeconds ∈ [3, 600]`.
   - `normalizeTargetTime` (`:60-86`) & `TimerActionInputSchema` (`:125-139`): validates `HH:mm[:ss]`, `durationSeconds ∈ [1, 86400]`.
   - `StageEngine` (`stage-engine.ts:37-309`): FIFO alert queue with `setTimeout` auto-dismissal; `TARGET_TIME` wraps to next day (`+86400s`) if `<= now`; `start` resumes `pausedRemainingSeconds` unless `TARGET_TIME` or explicit `durationSeconds`; empty `pastorMessage` clears to `null`.
3. **Remote (`slices/remote/`):**
   - `RemoteAuthManager` (`remote-auth.ts:37-256`): loads `data/remote-config.json`; forces `enabled: false` on startup if `autoStart === false` (`:117`); generates in-memory tokens `prc_<6>` and `opr_<6>` via `Math.random().toString(36)`.
   - `verifyToken` (`:190-224`) rejects when `!config.enabled`; `authorizeCommand` (`:229-251`) restricts `'preacher'` role to `PREACHER_ALLOWED_COMMANDS` (`NAV_NEXT`, `NAV_PREV`, `NAV_GOTO`).

---

## 2. Action -> Side-Effect Matrix

### 2.1 Core HTTP, WebSocket, CLI & Broadcast

| Trigger (`file:line`) | State Mutated | Network / API / WS Calls | Downstream Affected |
|---|---|---|---|
| `GET /ws?type=<t>` (`apps/daemon/src/api/router.ts:48-57`, `ws-handler.ts:46-59`) | Assigns connection `id`, `clientType`, subscribes to `'screen-state'` | Sends `SYNC_STATE` (`state`, `stageState`, `projectorConfig`, `globalTheme`) | Connecting WS client |
| `POST /api/fsm/dispatch` (`fsm-router.ts:42-66`) or WS `DISPATCH` (`ws-handler.ts:72-73`) | `FsmEngine.state` (`ScreenState`); SQLite `song_history` if `mode === 'SONG'` (`daemon/src/index.ts:117-124`) | WS publish `'STATE_CHANGED'` (`ws-handler.ts:101-110`); `dagRunner.executeTrigger` (`index.ts:126-158`) | All `'screen-state'` WS clients (Operator, Projector, Stage, Broadcast, Remote), SQLite, Automation/OBS |
| WS `MEDIA_PLAYBACK_COMMAND` / `MEDIA_PLAYBACK_STATUS` (`ws-handler.ts:74-78`) | None in daemon | Relays raw message to `'screen-state'` | Operator `UnifiedMediaPlayerPanel` & Projector `BackgroundVideoLoop` |
| `GET /api/status` (`status-router.ts:17-24`), `GET /api/fsm/state` (`fsm-router.ts:34-39`) | None (read-only) | HTTP JSON response | Caller / CLI `status` |
| CLI commands (`apps/daemon/src/cli.ts:173-589`) | Same as target HTTP endpoints | `fetch` to `http://localhost:4040/api/...` | Same as target endpoints |
| Broadcast WS `onmessage` (`apps/broadcast/src/useBroadcastConnector.ts:32-50`) | Local `state`, `stageState`, `isConnected` | Reconnect timer (3000ms) on `onclose` | `BroadcastView` & `LowerThirdOverlay` |

### 2.2 Operator UI, Projector & Display Config

| Trigger (`file:line`) | State Mutated | Network / API / WS Calls | Downstream Affected |
|---|---|---|---|
| `RemoteTokenGate` submit (`apps/ui/src/App.tsx:96-102`) | Local `token`, `status` | `GET /api/remote/verify` | `PreacherRemoteView` / `OperatorRemoteView` |
| `OperatorTopBar` Rename / Import / New Culto (`OperatorTopBar.tsx:131-220`, `OperatorView.tsx:87-124`) | `draftTitle`, `isEditingTitle`, React Query `liturgyKeys.current()` | `POST /api/liturgy/title` or `POST /api/liturgy/save` | `OperatorTopBar`, `LiturgyScheduleColumn`, `culto.json` |
| `OperatorTopBar` Tools menu & Spotlight button (`OperatorTopBar.tsx:240-416`) | Modal open flags (`isSpotlightOpen`, `isStageControlOpen`, etc.) | None | Respective modal |
| `LiturgyScheduleColumn` 1-click item (`OperatorView.tsx:185-206`, `useOperatorController.ts:354-387`) | `selectedLiturgyItemId`, `workspaceItem`, `workspaceFocusedIndex = 0`, `selectedSongId` / `activeBible` | `SONG`: `GET /api/songs/:id`; `BIBLE`: `GET /api/bible/lookup`; `AUDIO`: `mediaPlaybackStore.loadAndPlayAudio`; `PPTX`: opens `PptxDeckModal` | Central Workspace, Audio Player, `PptxDeckModal` |
| `LiturgyScheduleColumn` 2-click item (`OperatorView.tsx:209-280`) | `selectedLiturgyItemId`, `workspaceItem`, `workspaceFocusedIndex` | `AUDIO`: plays audio; `IMG/VID/SONG/BIBLE/TEXT`: WS `PRESENT_ITEM`; `COUNTDOWN`: `POST /api/stage/timer`; `PPTX`: opens `PptxDeckModal` | Projector, `OutputMonitorPanel`, `StageView`, Audio Player |
| Global `Enter` (`OperatorView.tsx:168-182`) or Workspace 2-click (`:435-502`) | `workspaceFocusedIndex` | WS `PRESENT_ITEM` or `NAV_GOTO` | Projector, `OutputMonitorPanel`, `StageView` |
| `SpotlightDialog` select Bible/Song (`useSpotlightController.ts:80-101`) | `isSpotlightOpen = false`, `workspaceItem`, `activeBible` / `selectedSongId` | `GET /api/bible/lookup` or `GET /api/songs/:id` | Central Workspace only (does **not** project) |
| `SpotlightDialog` Quick Actions (`SpotlightQuickActions.tsx:26-60`) / `OutputControlsToolbar` (`OutputControlsToolbar.tsx:28-68`) | `isSpotlightOpen = false` | WS `TOGGLE_OUTPUT_CONTROL` (`blackout`/`clearText`/`freeze`) | Projector, `OutputMonitorPanel`, `OutputControlsToolbar` |
| `OutputMonitorPanel` "Abrir Telão" (`OutputMonitorPanel.tsx:120-128`, `useMultiMonitor.ts:144-192`) | None | Tauri `WebviewWindow` or `window.open('/projector', ...)` | Opens `/projector` window |
| `MonitorConfigModal` Apply / Nudge (`MonitorConfigModal.tsx:119-129, 478-485`) | `draft`, `isSaving`, `savedNotice`, `projector-settings.json` | `POST /api/navigation/projector-settings` → WS `DISPLAY_CONFIG_CHANGED` | `ProjectorView`, `OutputMonitorPanel` |
| `ProjectionThemeModal` Save (`ProjectionThemeModal.tsx:180-189, 353-360`) | `isSaving`, `savedNotice`, `theme-settings.json` | `POST /api/navigation/theme-settings` → WS `DISPLAY_CONFIG_CHANGED` | `ProjectorView`, `OutputMonitorPanel` |
| `ProjectorView` `F1`/`F2` keydown (`ProjectorView.tsx:49-57`) | None | WS `TOGGLE_OUTPUT_CONTROL` (`blackout`/`clearText`) | `ProjectorView`, `OutputMonitorPanel` |
| `ResizableSplitPane` drag (`ResizableSplitPane.tsx:52-98`) | `sizes`, `localStorage[storageKey]` | None | Panel layout widths/heights |

### 2.3 Songs, Bible & Liturgy

| Trigger (`file:line`) | State Mutated | Network / API / WS Calls | Downstream Affected |
|---|---|---|---|
| `SongImporterModal` Save / Online Import / `.zip` Import (`SongImporterModal.tsx:129-303`) | Local form/status; SQLite `songs` + `songs_fts`; invalidates `songKeys.all` (`OperatorView.tsx:569`) | `POST /api/songs` or `POST /api/songs/import` | `SongSearchList`, `SongStanzaGrid` |
| `SongImporterModal` Online Search / Fetch (`SongImporterModal.tsx:198-244`) | `onlineResults`, `previewOnlineSong`, `VagalumeClient.lrclibCache` | `GET /api/vagalume/search` / `fetch` → `lrclib.net` | `SongImporterModal` |
| `SongHistoryModal` Open / "Abrir" (`SongHistoryModal.tsx:34-45, 122-125`) | `stats`, `entries` | `GET /api/songs/history/stats`, `GET /api/songs/history` | `SongHistoryModal`, `OperatorView` |
| `BibleDownloadModal` Install / Remove (`BibleDownloadModal.tsx:46-64`) | `loadingId`, `items`; SQLite `bibles`/`bible_books`/`bible_verses`/`bible_verses_fts` | `POST /api/bible/downloads/install` or `DELETE /api/bible/downloads/:id` + `GET /api/bible/downloads` | `BibleDownloadModal` |
| `BibleVerseGrid` "Comparar Versão" (`BibleVerseGrid.tsx:62`, `useOperatorController.ts:327-341`) | `dualBibleVersion`, `activeBible`, `workspaceItem` | `GET /api/bible/lookup?dualVersion=NVI` | `BibleVerseGrid` |
| `LiturgyScheduleColumn` OS file drop (`LiturgyScheduleColumn.tsx:144-183`) | `culto.json`, `liturgyKeys.current()` | `POST /api/pptx/ingest` or `POST /api/media/upload`, then `POST /api/liturgy/item` | `LiturgyScheduleColumn`, Media/PPTX catalogs |
| `LiturgyScheduleColumn` Drag/Reorder/ContextMenu (`useLiturgyController.ts:121-186`, `LiturgyContextMenu.tsx:96-260`) | `draggedIndex`, `culto.json`, `liturgyKeys.current()` | `POST /api/liturgy/save`, `item`, `reorder`, or `DELETE /api/liturgy/item/:id` | `LiturgyScheduleColumn` |
| `QuickTextModal` Send (`QuickTextModal.tsx:38-55`) | Clears `text`, closes modal; FSM `ScreenState` | `POST /api/liturgy/quick-text` → `fsm.dispatch(PRESENT_ITEM)` → WS `STATE_CHANGED` | `ProjectorView`, `OutputMonitorPanel`, `StageView` |

### 2.4 Media, PPTX & Keymap

| Trigger (`file:line`) | State Mutated | Network / API / WS Calls | Downstream Affected |
|---|---|---|---|
| `MediaGridPanel` Filter / Search / Upload / Folder / Rename / Move / Delete / Rescan (`MediaGridPanel.tsx:132-829`) | `selectedType`, `searchQuery`, `selectedIds`, `mediaList`, `folders`; disk files in `assets/media/` | `GET/POST/DELETE /api/media*` | `MediaGridPanel`, OS explorer (on open/reveal) |
| `MediaGridPanel` Click card (`MediaGridPanel.tsx:232-246, 675-680`) | `AUDIO`: `mediaPlaybackStore` (`audioQueue`, `currentTrack`, `isAudioPlaying`); `IMG/VID`: none locally | `AUDIO`: `<audio>` `/api/media/stream/:id`; `IMG/VID`: WS `SET_BACKGROUND` | `UnifiedMediaPlayerPanel`, `ProjectorView`, `OutputMonitorPanel` |
| `UnifiedMediaPlayerPanel` Play/Pause/Seek/Volume/EQ/Repeat/Shuffle (`UnifiedMediaPlayerPanel.tsx:82-413`) | `mediaPlaybackStore` snapshot (`isAudioPlaying`, `audioVolume`, `equalizer`, optimistic `videoStatus`) | Audio: Web Audio / `<audio>`; Video: WS `MEDIA_PLAYBACK_COMMAND` | Audio output / Projector `BackgroundVideoLoop` |
| `PptxDeckModal` & `PptxFilesPanel` Upload/Manage/Present (`PptxDeckModal.tsx:37-211`, `PptxFilesPanel.tsx:58-629`) | `decks`, `folders`, `selectedDeck`, `selectedIds`; `data/pptx-decks.json` + `assets/media/files/` | `GET/POST/DELETE /api/pptx*`; slide click dispatches WS `PRESENT_ITEM` (`mode: 'PPTX'`) | `PptxDeckModal`, `PptxFilesPanel`, `ProjectorView`, `OutputMonitorPanel` |
| Global `keydown` (`useKeybindings.ts:41-66`, `useOperatorShortcuts.ts:41-97`) | `isSpotlightOpen` (on `OPEN_SPOTLIGHT`/`NAV_CLEAR`) | WS `NAV_NEXT`, `NAV_PREV`, `TOGGLE_OUTPUT_CONTROL` | `ProjectorView`, `OutputMonitorPanel`, `SpotlightDialog`, Modals |
| `KeymapModal` Open / Reset (`KeymapModal.tsx:39-92`) | `bindings`, `resetFeedback`; `keybindings.json` | `GET /api/keymap`, `POST /api/keymap/reset` | `KeymapModal` |

### 2.5 Automation, Stage & Remote

| Trigger (`file:line`) | State Mutated | Network / API / WS Calls | Downstream Affected |
|---|---|---|---|
| `AutomationCanvas` "Salvar Regras" / `AutomationModal` Flow CRUD (`AutomationCanvas.tsx:274-325`, `AutomationModal.tsx:103-140`) | `graph`, `flows`, `saveStatus`, `automation.json` | `PUT /api/automation` | `AutomationCanvas`, `AutomationModal`, `DagRunner` |
| `AutomationCanvas` "Testar Fluxo" / `POST /api/automation/webhook/:id` / `fsm.subscribe` (`AutomationCanvas.tsx:327-342`, `automation-router.ts:82-131`, `daemon/src/index.ts:115-159`) | `DagRunner.history` (in-memory, max 50) | `POST /api/automation/test-trigger` → OBS WebSocket, HTTP `fetch`, or `fsm.dispatch` | OBS Studio, external HTTP, Projector/Stage/Remote |
| `AlertsTabPanel` "Projetar" / "Limpar" (`AlertsTabPanel.tsx:33-89`) | `StageEngine.state.activeAlert` / `alertQueue` | `POST /api/stage/alert` or `DELETE /api/stage/alert?all=true` → WS `STAGE_STATE_CHANGED` | `LowerThirdOverlay` (`/projector`, `/broadcast`, `/remote/*`) |
| `TimerTabPanel` Start/Pause/Reset (`TimerTabPanel.tsx:67-135`) | `StageEngine.state.timer`; FSM `ScreenState` if `projectOnScreen && endTime` | `POST /api/stage/timer` → WS `STAGE_STATE_CHANGED` (+ `STATE_CHANGED` if projected) | `TimerTabPanel`, `StageView`, `PreacherRemoteView`, `/projector`, `/broadcast` |
| `StageTabPanel` Pastor Message / Uppercase (`StageTabPanel.tsx:39-80`) | `StageEngine.state.pastorMessage` / `uppercaseMode` | `POST /api/stage/pastor-message` or `uppercase` → WS `STAGE_STATE_CHANGED` | `StageView`, `PreacherRemoteView` |
| `RemotePairingModal` Config / Rotate (`RemotePairingModal.tsx:80-178`) | `RemoteAuthManager.config` / tokens, `data/remote-config.json` | `POST /api/remote/config`, `POST /api/remote/rotate` | `RemotePairingModal`, invalidates existing remote tokens |
| `PreacherRemoteView` / `OperatorRemoteView` Nav & Controls (`PreacherRemoteView.tsx:134-208`, `OperatorRemoteView.tsx:168-393`) | `ScreenState` | `POST /api/remote/dispatch` → `fsm.dispatch` → WS `STATE_CHANGED` | All connected views |
| `OperatorRemoteView` Alert buttons (`OperatorRemoteView.tsx:98-107, 362-368`) | `StageEngine.state` | `POST /api/stage/alert`, `DELETE /api/stage/alert?all=true` → WS `STAGE_STATE_CHANGED` | `LowerThirdOverlay` across all views |

---

## 3. Anomalies Observed

### 3.1 Security, Auth & Data Integrity Bugs

1. **Unauthenticated Remote Management & Stage Bypass (`slices/remote/`, `slices/stage/`):**
   - `GET /api/remote/info`, `POST /api/remote/rotate`, and `GET/PUT/POST /api/remote/config` (`remote-router.ts:35-77`) are unauthenticated even when `config.enabled === false`.
   - `OperatorRemoteView` (`:98-107, 366`) calls unauthenticated `/api/stage/alert` endpoints directly, bypassing `remoteDispatch` token checks.
   - `RemoteTokenGate` (`apps/ui/src/App.tsx:52`) allows any valid token (even `operator` token) on `/remote/preacher`, and tokens are ephemeral `Math.random().toString(36)` strings (`remote-auth.ts:253-256`).
2. **Hardcoded `localhost:4040` URLs Break LAN Clients (`apps/ui`, `apps/broadcast`):**
   - `apps/ui/src/core/network/http-client.ts:97`, `apps/ui/src/core/sync/ws-client.ts:77`, and `apps/broadcast/src/useBroadcastConnector.ts:11` hardcode `localhost:4040` instead of `window.location.host`, breaking mobile `/remote/*` clients over LAN.
3. **Path Traversal & Missing `decodeURIComponent` (`slices/media`, `slices/songs`, `slices/bible`, `slices/pptx`):**
   - `POST /api/media/open-folder` (`media-router.ts:435`) uses `join(baseDir, body.folder)` without `resolveSafeMediaPath`.
   - `songs-router.ts:105`, `bible-router.ts:155`, `media-router.ts:245,510,181`, and `pptx-router.ts:245,255` do not call `decodeURIComponent` on URL path params while UI services call `encodeURIComponent`.
   - `renameMediaItem` (`media-repository.ts:323-329`) overwrites existing files on disk without collision check and leaves `item.id` stale.
   - `GET /api/media/stream/:id` (`media-router.ts:256-260`) does not validate `Range` byte bounds (`NaN`, negative, or `startByte > endByte`).
4. **Stubbed Offline Bible Installer & Silent Dual-Version Fallback (`slices/bible/`):**
   - `BibleDownloader.installVersion` (`bible-downloader.ts:111-120`) falls back to `pt_acrf.bib` when no buffer is passed, seeding Portuguese ACF text under any requested `versionId` (e.g., `NVI`, `KJV`).
   - `GET /api/bible/lookup` (`bible-router.ts:54-60`) clones primary `verses` with `bibleId: dualVersionId` when `dualVersion` is not installed.
5. **Unstable Media IDs on Rescan (`slices/media/daemon/media-repository.ts:223-232, 510`):**
   - `saveUploadedMedia` assigns `media-${base}-${Date.now()}`, whereas `scanMediaDirectory` assigns `media-${folder}-${base}`, invalidating active URLs and liturgy references after `POST /api/media/rescan`.
6. **Overly Permissive Daemon HTTP Fallback & Unvalidated FSM Payloads (`apps/daemon/`):**
   - `apps/daemon/src/api/router.ts:113` returns `200 OK` (`'LumenLite Daemon Active'`) for unknown paths/methods instead of `404`.
   - `POST /api/fsm/dispatch` (`fsm-router.ts:44-49`) and WS `DISPATCH` (`ws-handler.ts:72-73`) never validate against `ForegroundLayerSchema`. `cli.ts:279-287` (`song play`) omits `totalSlides`, `slides`, and `title`.

### 3.2 Dead / Unwired Code & Features

1. **Custom Keybindings Ignored (`slices/keymap/`):** `useOperatorShortcuts.ts:92-96` calls `useKeybindings` without passing `bindings`, so `keybindings.json` changes via `PUT /api/keymap` are never applied at runtime. `OUTPUT_CLEAR` and `QUICK_TEXT` actions (`keymap-contracts.ts:27,31`) have no default bindings or handlers.
2. **`ReturnStack` & `LumenEventBus` Unused (`packages/core/src/`):** `FsmEngine.interrupt()`, `returnFromInterrupt()`, and `globalEventBus` are never called anywhere in `apps/` or `slices/`.
3. **Unreachable `/broadcast` Route in UI App (`apps/ui/src/App.tsx:139-199` vs `display-router.ts:98-108`):** `display-router.ts` serves `/broadcast`, `/stage`, `/remote/preacher`, whereas `App.tsx` handles `/projector`, `/stage`, `/remote/preacher`, `/remote/operator` (falling through `/broadcast` to `OperatorView`).
4. **Dead Automation Features (`slices/automation/`):**
   - `regex` condition operator (`automation-contracts.ts:36`) falls through to `default: return false` in `DagRunner.evaluateCondition` (`dag-runner.ts:262-279`).
   - `ACTION_FSM` (`SET_BACKGROUND`) is unhandled in `DagRunner.executeFsmAction` (`:354-372`), and `AutomationCanvas` has no UI to create or edit `ACTION_FSM` nodes.
   - `AutomationCanvas` OBS Inspector (`:609-656`) only edits `requestType` and `sceneName` (missing `sceneItemId`, `sceneItemEnabled`, `inputName`, `inputMuted`).
   - `PUT /api/automation` does not reconnect `context.obsClient`.
5. **Dead Audio Hook & Playlist APIs (`slices/media/`):** `useAudioEngine` (`useAudioEngine.ts:51`) is unused (all UI uses `mediaPlaybackStore`), and `GET/POST /api/media/audio/playlists` (`media-router.ts:147-202`) has no UI caller.
6. **Dead `letras:` Scraper (`slices/songs/daemon/vagalume-client.ts:91-125, 213-248`):** `search()` never returns `letras:` IDs.
7. **Dead `os-explorer.ts` (`apps/daemon/src/utils/os-explorer.ts:16-78`):** Never imported in `apps/daemon/src`.
8. **CLI Help Mismatch (`apps/daemon/src/cli.ts:69` vs `:293-332`):** Documents `bible project`, which falls through to unknown command.
9. **Ignored Quick Text Fields & Unwired Title Handler (`slices/liturgy/`):** `liturgy-router.ts:136-158` ignores `category` and `broadcastOnly`; `LiturgyScheduleColumn.tsx:90-109` does not wire `useLiturgyController.handleUpdateTitle`.
10. **Dead Non-TEXT Liturgy Button (`slices/remote/ui/components/OperatorRemoteView.tsx:300-319`):** "Projetar" button renders for all liturgy item types but only acts when `item.type === 'TEXT'`.

### 3.3 Race Conditions, Stale Closures & State Mismatches

1. **Stale Closure Reverts Automation Flows (`slices/automation/ui/components/AutomationModal.tsx:84-140`):** `handleCreateFlow`, `handleToggleFlow`, and `handleDeleteFlow` call `setGraph(nextGraph)` then `handleSaveGraph(nextGraph)`, which reads the stale `flows` memo from the previous render and overwrites `nextGraph.flows` back to the old list.
2. **Liturgy Concurrency & ID Collisions (`slices/liturgy/`):** `LiturgyRepository` performs unlocked read-modify-write on `culto.json`; concurrent `POST /api/liturgy/item` calls during multi-file OS drop (`LiturgyScheduleColumn.tsx:144-183`) risk lost updates. `Date.now()` IDs (`:125,136,161,172,477`) can collide within 1ms. Batch drop (`useLiturgyController.ts:138-149`) drops all items after `newItems[0]` if `liturgy` is undefined.
3. **Spotlight "Projetar" Label Mismatch (`slices/navigation/`, `apps/ui/`):** `SpotlightBibleResults.tsx:48` and `SpotlightDialog.tsx:145` say "Projetar", but `useSpotlightController.ts:80-101` only loads the item into `workspaceItem` without projecting.
4. **Broadcast Reconnect Leak (`apps/broadcast/src/useBroadcastConnector.ts:52-66`):** Unmount cleanup closes the socket without cancelling pending `setTimeout`, and `onclose` schedules another `setTimeout` after unmount.
5. **Repeated Song History Write (`apps/daemon/src/index.ts:115-124`):** `fsm.subscribe` calls `songHistoryRepo.recordPlay` on every FSM transition while `mode === 'SONG'` (mitigated only by the 30-min DB dedup window).
6. **UI / Backend Guard & Cache Mismatches:**
   - `BibleDownloadModal.tsx:106` blocks deleting `'ACF'` specifically, whereas `BibleRepository.removeVersion` (`:361`) blocks deleting the last remaining version regardless of ID. `BibleDownloadModal` also never invalidates `bibleKeys.versions()`, and `bibleKeys.lookup` (`bible-query-keys.ts:9`) omits `dualVersion`.
   - `SongImporterModal.tsx:94-106` does not reset `selectedBgId` when switching `songToEdit`, and mixes raw `fetch()` with `songsService`.
   - `WaveformProgressBar.tsx:136` skips waveform decoding if `sourceUrl.includes('video')`, breaking audio files with `'video'` in their path/ID.
   - `PptxDeckModal.tsx:37-48` has `selectedDeck` in `useEffect` deps, re-fetching `GET /api/pptx` on every deck click.
   - `extractPptxFromBuffer` (`pptx-extractor.ts:138`) drops slide images whenever `textLines.length > 0`.
   - `DisplayRepository.saveBroadcastSettings` (`display-repository.ts:112-117`) does not notify subscribers.
   - `text-sanitizer.ts:32` omits `tag|ministração|ministracao` from the inline leading-tag regex (present in `SECTION_TAG_REGEX` at `:15`).
   - `DagRunner.executeTrigger` (`dag-runner.ts:105`) calls `readFileSync` on `automation.json` on every slide/item/output-control change; `executeFromNode` (`:213-218`) follows both `true` and `false` edges if `evaluateCondition` throws.
   - `Stage` `projectOnScreen` (`stage-router.ts:100-112`) only dispatches `PRESENT_ITEM` when `endTime` is set and never clears/updates the projector on pause/reset/expiration.
   - `AlertsTabPanel` allows `durationSeconds < 3` or `> 600` (causing uncaught 400 from `CreateAlertInputSchema`), and `StageTabPanel` does not clear `pastorNote` when `pastorMessage` becomes `null` externally.
