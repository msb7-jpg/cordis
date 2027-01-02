# Business Rules & Domain Invariants — Cordis (`.`)

> Canonical specification of enforced business rules, state transitions, validation bounds, and operational invariants for ``.
> All `file:line` citations are relative to ``. Known implementation gaps flagged during the Stage 01 audit are marked explicitly with **`[AUDIT GAP]`**.

---

## 1. Projection State Machine (FSM) & Output Control

### BR-FSM-01: Single Primary Visual Stream Exclusivity
- Only **one** primary visual mode (`MasterMode`) may occupy the projection output at a time: `EMPTY`, `SONG`, `BIBLE`, `PPTX`, `MEDIA`, or `COUNTDOWN` (`packages/core/src/fsm/screen-state.ts:5-12`).
- Audio playback is the only media type allowed to run concurrently with lyrics, Bible verses, slides, or countdowns (`slices/media/ui/store/media-playback-store.ts:79-99`).

### BR-FSM-02: Deterministic Slide Navigation & Clamping
- `NAV_NEXT` and `NAV_PREV` are no-ops when `foreground.totalSlides <= 0` or when already at the boundary (`packages/core/src/fsm/fsm-reducer.ts:48-75`).
- `NAV_GOTO` clamps `slideIndex` to `[0, Math.max(0, totalSlides - 1)]` and is a no-op if the clamped index equals the current `slideIndex` (`fsm-reducer.ts:77-90`).
- Every state-changing transition increments `version` by 1 and updates `timestamp = Date.now()` (`fsm-reducer.ts:44-45`).

### BR-FSM-03: `PRESENT_ITEM` Output Reset & Background Policy
- Projecting any item via `PRESENT_ITEM` sets `projectedAt = timestamp`, `mode`, and `activeItemId`, and **automatically clears `outputControl.blackout = false`, `outputControl.clearText = false`, and `outputControl.showWallpaper = false`** while preserving `clearBg` and `freeze` (`fsm-reducer.ts:130-174`).
- When `mode === 'MEDIA'`, foreground text/slides are cleared (`content: []`, `slides: []`, `totalSlides: 0`) and `background` uses `action.background ?? state.background` (`fsm-reducer.ts:131-153`).
- For all other modes, `background` uses `action.background ?? state.worshipBackground` (`fsm-reducer.ts:155-173`).

### BR-FSM-04: `CLEAR_SCREEN` & Worship Background Restoration
- `CLEAR_SCREEN` resets `mode = 'EMPTY'`, `activeItemId = null`, `projectedAt = null`, and clears `foreground`.
- If the previous mode was `'MEDIA'`, `background` is restored to `worshipBackground`; otherwise `background` is preserved. `outputControl` flags are not altered (`fsm-reducer.ts:186-201`).
- `SET_BACKGROUND` updates both `background` and `worshipBackground` (`fsm-reducer.ts:176-184`).

### BR-FSM-05: Output Layer Precedence (Projector & Broadcast)
- Projector rendering (`slices/navigation/ui/components/ProjectorScreen.tsx:48-52, 72-129`) enforces strict precedence:
  1. **`freeze`**: Displays the last non-frozen `ScreenState` snapshot (`frozenStateRef`), ignoring live updates until unfrozen. For fullscreen videos (`mode === 'MEDIA'`), video and audio continue playing live on the projector while state/slide transitions stay locked until unfrozen. In the operator preview (`isPreview`), renders an animated procedural frost border (`FrostBorderOverlay`) without a status pill; the live projector remains clean and unchanged.
  2. **`blackout`**: Overrides every layer (including `LowerThirdOverlay`) with an animated borders-to-center black vignette (`BlackoutOverlay`). Unmounts the underlying stage once fully blacked out to save resources — **except** for active fullscreen video (`mode === 'MEDIA' && background.type === 'video'`), which stays mounted (visually hidden) and pauses automatically so position and player controls are preserved. Displays the centered `BLACKOUT ATIVO` badge exclusively in the operator preview (`isPreview`).
  3. **`showWallpaper` (`F3`) or `mode === 'EMPTY'` with `theme.wallpaper`**: Renders the dedicated `theme.wallpaper` layer above any active song/Bible/PPTX without clearing the selected slide or mutating `state.background`. For active fullscreen video, the video remains mounted (hidden) and pauses automatically while video wallpapers never attach fullscreen playback sync. `blackout` (`F1`) still takes precedence above the wallpaper. Fullscreen image media (`mode === 'MEDIA'`), wallpapers (`showWallpaper`/`EMPTY`), and rendered slide images (`foreground.imageUrl`) use `BlurredFillImage` (`object-contain` over a blurred, enlarged copy) so non-matching aspect ratios fill the projector smoothly without cropping or black bars.
  4. **`clearBg` or `mode === 'PPTX'` (when active slide has an image, or `!clearText` on text fallback)**: Hides `BackgroundVideoLoop` and renders a black scrim behind the slide.
  5. **`clearText`**: Hides `CountdownOverlayDisplay` and `ForegroundTextDisplay` — **except** when `mode === 'PPTX' && Boolean(foreground.imageUrl)` (Holyrics `F9` parity: full-frame slide images remain visible since there is no separate text overlay). For `text_fallback` PPTX decks (`!foreground.imageUrl`), `clearText` restores `effectiveBackground` instead of a solid black screen. Solid black is exclusive to **`blackout`**.
  5. **`mode === 'MEDIA'`**: Suppresses `ForegroundTextDisplay`.
  6. **`LowerThirdOverlay`**: Visible on all modes whenever `!blackout`.
- Broadcast overlay (`apps/broadcast/src/BroadcastView.tsx:17-26`) renders transparent/empty when `!isConnected || outputControl.blackout`, and hides slide text when `clearText || mode === 'EMPTY' || content.length === 0`.

### BR-FSM-06: FSM Payload Validation
- **Rule:** Commands dispatched to `POST /api/fsm/dispatch` (`apps/daemon/src/api/routes/fsm-router.ts:45-47`) require `body.command.type`.
- `ForegroundLayerSchema` (`packages/core/src/fsm/screen-state.ts`) is enforced at runtime for `PRESENT_ITEM` in both `fsm-router.ts` (HTTP `400`) and `ws-handler.ts` (warning + drop). `fsmReducer` clamps/guards `slideIndex` against negative, out-of-bounds, `NaN`, and `Infinity` values on `NAV_GOTO` and `PRESENT_ITEM`.

---

## 2. Operator Workspace vs. Live Projection

### BR-OPS-01: Workspace Isolation (Prepare vs. Project)
- Single-clicking an item in `LiturgyScheduleColumn`, `SongStanzaGrid`, `BibleVerseGrid`, `PptxFilesPanel`, or visual `MediaGridPanel` items (`IMAGE`/`VIDEO`) selects/focuses it without altering the live projector or `worshipBackground` (`apps/ui/src/operator/OperatorView.tsx:185-206`, `slices/media/ui/components/MediaGridCard.tsx`).
- Double-clicking an item/stanza/verse/slide/image/video or pressing global `Enter` (outside `INPUT`/`TEXTAREA`/`contentEditable`) dispatches `PRESENT_ITEM` (`mode: 'MEDIA'` for visual media) or `NAV_GOTO` to the live projector. Setting a worship background from the media grid requires the explicit context menu action **Definir como Fundo de Louvor** (`SET_BACKGROUND`).
- Exception: Single-clicking an `AUDIO` item in `LiturgyScheduleColumn` or `MediaGridPanel` starts audio playback immediately (`useOperatorController.ts:375-380`, `MediaGridCard.tsx`).
- `SpotlightDialog` labels reflect `Abrir / Executar` and route selection cleanly through its controller.

### BR-OPS-02: Song Cover Slide Generation
- When projecting a song from the operator UI, a cover slide (`slideIndex: 0`, `reference: 'CAPA'`, title + optional artist) is prepended before `song.sections` (`useOperatorController.ts:158-195`).

### BR-OPS-03: Theme & Calibration Merge Rules
- `mergeProjectorWithTheme` (`slices/navigation/contracts/projector-contracts.ts:148-173`) inherits `globalTheme` properties only where `projectorConfig` still equals `DEFAULT_PROJECTOR_CONFIG`.
- `resolveEffectiveBackground` (`projector-contracts.ts:183-218`) ignores theme overrides for `mode === 'MEDIA'`, applies `bibleBackground` for `mode === 'BIBLE'`, and applies `defaultBackground` only when `state.background` is the default `#0F172A`.
- Calibration & layout bounds (`projector-contracts.ts:27-66, 108-121`; `broadcast-contracts.ts:60-66`):
  - `offsetX`, `offsetY` ∈ `[-400, 400]`
  - `scaleX`, `scaleY` ∈ `[0.5, 1.5]`
  - `width` ∈ `[640, 7680]`, `height` ∈ `[480, 4320]`
  - `safeAreaMarginPercent` ∈ `[0, 30]` (default `3`, matching Holyrics lateral fill; no fixed `max-w-6xl`/`max-w-5xl` clamps on live projector text)
  - `fontSizeScale` ∈ `[0.5, 2.0]`
  - `maxLinesPerSlide` ∈ `[1, 10]`
  - `videoCrossfadeDurationMs` ∈ `[50, 1000]`
  - Broadcast `fontSize` ∈ `[12, 120]`, `backgroundOpacity` ∈ `[0, 1]`

### BR-OPS-04: Bottom Live Slide Strip (`LiveSlideStrip`) & Output Controls Placement
- `LiveSlideStrip` (`slices/navigation/ui/components/LiveSlideStrip.tsx`) **always mirrors the Live projection** (`state.foreground.slides`), never the center Workspace, allowing the operator to prepare another item while controlling the live slides.
- It renders **only** for slide-based modes (`SONG`, `BIBLE`, `PPTX`, `TEXT`) and returns `null` in `EMPTY`, `MEDIA`, and `COUNTDOWN` (except during the interface tour demo step).
- Single-clicking any thumbnail dispatches `NAV_GOTO` immediately. Controls are kept lean (`Anterior`, `Próximo`, `ESC Sair`, zoom `- / +`, and `Minimizar / Expandir`), while `OutputControlsToolbar` (`secondary`/`default` `h-8` buttons with icon + always-visible `Kbd size="sm"` badges: `F1 Blackout` in `destructive` when active, `F2 Ocultar Letra`, `F3 Papel de Parede`, `F4 Congelar`; 4 columns when wide, 2×2 grid when narrow) lives directly beneath the 16:9 preview card in `OutputMonitorPanel`. `ESC Sair` stays exclusively in `LiveSlideStrip` (no duplicate button in `OutputControlsToolbar`).
- Zoom index and minimized state persist in `localStorage` (`cordis-live-strip-zoom`, `cordis-live-strip-minimized`).

---

## 3. Songs, Bible & Liturgy

### BR-SONG-01: Song Validation, FTS5 Indexing & Tag Cleaning
- Songs require `id`, `title`, and `sections` (`index > 0`) (`slices/songs/contracts/song-contracts.ts:19-28`); editor requires non-empty title and at least 1 slide block (`SongImporterModal.tsx:130-136`).
- Upserts atomically update both `songs` and `songs_fts` (`unicode61 remove_diacritics 2`); FTS5 syntax errors fall back to `LIKE` (`song-repository.ts:68-210`).
- Legacy Holyrics imports strip formatting tags (`<c>`, `<t>`, `<b>`, `##...`), map 0-based `order` indices, and skip songs with empty title or zero sections (`tag-cleaner.ts:19-117`, `holyrics-importer.ts:89-92`).
- Slide text sanitizer strips standalone and leading section tags (`[V1]`, `[CORO]`, `[REFRÃO]`, `[PONTE]`, etc.) (`slices/navigation/daemon/text-sanitizer.ts:15-55`).

### BR-SONG-02: Song Play History Deduplication
- When the FSM enters or updates `mode === 'SONG'` with an `activeItemId`, `songHistoryRepo.recordPlay` records a play in `song_history` (`apps/daemon/src/index.ts:117-124`).
- Plays for the same `songId` within **30 minutes** (`HISTORY_DEDUP_WINDOW_MS = 1_800_000`) are deduplicated (`song-history-repository.ts:15, 71-73`).

### BR-BIBLE-01: Unicode Parsing, Disambiguation, Range Lookup & Minimum Installed Version Guard
- `bible-books-catalog.ts` is the single canonical source of truth for all 66 Portuguese books, aliases, and exact accented matches.
- `parseVerseReference` / `parseChapterOrVerseReference` (`slices/bible/daemon/verse-parser.ts`) use Unicode regex (`\p{L}+/u`), accept `:`, `,`, `.`, space, ordinals (`1º`, `1o`), and ranges (`X-Y`, `X a Y`, `X até Y`), and **preserve accents** so `"Jó 3"` / `"Jó 3:1-10"` always resolve directly to **Jó (18)** without colliding with **João (43)**.
- Ambiguous unaccented prefixes (e.g. `"jo 3"`) return `isAmbiguous: true` with candidate books (`João`, `Jó`, `Josué`, `Joel`, `Jonas`) and accept `book=<bookNumber>` in `GET /api/bible/lookup` and `GET /api/bible/suggest` for explicit 1-click disambiguation without losing the typed chapter/verse.
- Desktop `BibleStudioModal (Ctrl+B)` combines unified search, disambiguation chips, a 3-click navigator (`Livros | Capítulos | Versículos`), verse-by-verse Left/Right arrow navigation (and toolbar chevron buttons) that **immediately project the stepped verse live** (advancing from the active live verse when one is on screen in the current chapter, crossing chapter boundaries smoothly), and contiguous range selection `X–Y` (`Shift+Click`, `De–Até` controls, or typed range). Adding a passage to the Roteiro preserves the exact range `X–Y` and optional `dualVersion`.
- `BibleRepository.removeVersion` (`bible-repository.ts:358-363`) **forbids removing the last remaining Bible version** (`totalVersions <= 1` returns `false`).
- `.bib` files are decrypted via AES-128-CBC (SHA-256 derived key of `'$%#@keyOBJ*&¨bib'`, IV `'AAAAAAAAAAAAAAAA'`) + `zlib.inflateSync` (`bib-extractor.ts:20-98`).
- `BibleDownloader.installVersionAsync` installs bundled `ACF` (`pt_acrf.bib`), uploaded `.bib` buffers, or fetches supported online translations (`NVI`, `ARA`, `NAA`, `NVT`, `ARC`, `KJV`) via `bible-online-sources.ts` (`fetchOnlineBibleData`). Uninstalled catalog items report `verseCount: 0` and their `source` (`ONLINE` / `BUNDLED` / `CUSTOM`) rather than hardcoded counts.
- `GET /api/bible/lookup` omits both `dualVersion` and `secondaryVerses` when the requested `dualVersion` is not installed (matching `GET /api/bible/chapter`). `BibleVerseGrid` and `BibleStudioModal` derive secondary candidates strictly from installed versions and disable comparison with an explicit hint when only 1 version is installed.

### BR-LIT-01: Liturgy Persistence & Preflight Validation
- `culto.json` must conform to `LiturgyFileSchema` (`liturgy-schema.ts:29-37`), where items conform to the 6-variant `HItemSchema` union (`SONG`, `BIBLE`, `MEDIA`, `PPTX`, `TEXT`, `COUNTDOWN` — `hitem-contracts.ts:16-117`).
- `POST /api/liturgy/save` validates via `validateLiturgy` before writing (`liturgy-router.ts:50-71`).
- `reorderItems` preserves any existing items omitted from `itemIds` by appending them (`liturgy-repository.ts:138-140`).
- Adding or dropping an item whose natural key (`SONG`: `songId`; `BIBLE`: `reference` + `version` + `dualVersion`; `MEDIA`: `mediaSrc`; `PPTX`: `fileSrc`) already exists in the liturgy prompts for confirmation via `confirmDialog` (`slices/liturgy/ui/utils/liturgy-duplicate-guard.ts`). Explicit **Duplicar no Roteiro** bypasses the prompt.
- Drag & Drop from Bible (`BibleVerseGrid`, `BibleStudioReadingPane`, `BibleStudioKeywordResults`) preserves optional `dualVersion` and drags multi-verse ranges (`X–Y`) intact without clearing the selection; dropping onto an empty liturgy area moves an existing item to the end with a visual insertion indicator.
- `POST /api/liturgy/quick-text` requires non-empty `text`, splits blank-line-separated blocks into multi-slide `slides[]`, dispatches `PRESENT_ITEM` (`mode: 'TEXT'`), and optionally appends the note to `culto.json` when `addToLiturgy === true` (`liturgy-router.ts`).
- Right-clicking the Liturgy and choosing **Anotação de Culto** opens `LiturgyNoteModal` (create/edit); selecting a `TEXT` item opens `TextNoteWorkspacePanel` in the center Workspace (with slide cards, `Editar`, and `Enviar ao Palco`). Projecting any `TEXT` item always dispatches `mode: 'TEXT'`.
- **`[AUDIT GAP]`:** `broadcastOnly` field in `QuickTextPayloadSchema` is currently ignored on dispatch, and `LiturgyRepository` lacks concurrency locking for parallel multi-file drops.

---

## 4. Media, Audio/Video Playback, PPTX & Keymap

### BR-MEDIA-01: Category & Scope Isolation & Filesystem Security
- Service media files (`scope: 'MEDIA'`) are segregated into `assets/media/images/`, `videos/`, and `audios/`; legacy root files are auto-migrated on daemon startup (`media-repository.ts`).
- Theme background libraries are isolated into `assets/media/backgrounds/worship/` (`scope: 'WORSHIP_BG'`) and `assets/media/backgrounds/bible/` (`scope: 'BIBLE_BG'`), accepting only visual media (`IMAGE`/`VIDEO`). Deterministic IDs are prefixed by scope (`media-*`, `bg-worship-*`, `bg-bible-*`) to prevent collisions. On daemon boot, `seedDefaultBackgrounds` idempotently copies any missing bundled Cordis default wallpapers (static `.jpg`/`.svg` and animated `.webm` loops with matching `.jpg` poster sidecars) into `worship/` and `bible/`, without overwriting existing user files. Matching `<name>.jpg` sidecars alongside `<name>.webm` files are served directly as video thumbnails (no `ffmpeg` required) and are not indexed as duplicate `IMAGE` items.
- Supported extensions: Video (`.mp4/.webm/.mov/.mkv`), Image (`.png/.jpg/.jpeg/.webp/.svg`), Audio (`.mp3/.wav/.ogg/.flac/.m4a/.aac`).
- Path operations (including `POST /api/media/open-folder`) must stay inside the resolved media/scope root (`resolveSafeMediaPath`); category root directories cannot be deleted.
- **Writable Data Directory & Portable Mode:** In packaged builds, all daemon state (`cordis.db`, JSON configs, `assets/media/`, `.cordis-cache/thumbs/`) is rooted at `CORDIS_DATA_DIR` (`%APPDATA%\com.cordis.desktop` by default, or `<exe_dir>/data` when `portable.txt` sits beside `Cordis.exe`), never inside `Program Files`.
- **Client Thumbnail Cache Upload (`POST /api/media/thumb/:id`):** Accepts only existing `VIDEO`/`IMAGE` items, MIME prefixes `image/jpeg`, `image/png`, or `image/webp`, and payloads in `(0, 512 KB]`, written atomically (`.tmp` + rename) to `.cordis-cache/thumbs/<safeId>.jpg`.
- **`[AUDIT GAP]`:** `POST /api/media/rescan` may reassign IDs only if duplicate filenames collide across folders.

### BR-MEDIA-02: Audio/Video Mutual Exclusion, Clamping & Preview Safety
- Starting unmuted fullscreen video (`mode === 'MEDIA'` with video background, or `sendVideoCommand('play')`) **automatically pauses** background audio (`media-playback-store.ts:79-99, 382-384`; `useOperatorController.ts:260-262`).
- Starting background audio (`playAudio`, `selectAudioTrack` with `autoplay = true`) while a fullscreen video is projected **automatically dismisses the video (`CLEAR_SCREEN`)** and gives exclusive control to the audio player (`UnifiedMediaPlayerPanel` has no manual `Vídeo | Áudio` selector).
- **Preview safety (live service assumption):** Opening a video in `MediaPreviewModal` (`Lightbox`) MUST always start **`muted`** (`autoPlay muted loop`); opening an audio preview MUST NOT `autoPlay` (manual play only) so previews never leak sound over an ongoing live projection.
- Card actions (preview, rename, delete, project, copy to background) on `MediaGridCard` live exclusively in the right-click context menu (`MediaContextMenu`) to keep thumbnails unobstructed.
- Audio volume is clamped to `[0, 1]`, seek time `>= 0`, and 3-band EQ (`120Hz`, `1kHz`, `6kHz`) to `[-12, 12]` dB (`media-playback-store.ts:288-322`).
- Track end follows `repeatMode`: `'one'` loops current track; `'all'` wraps queue; `'off'` stops at end; `shuffle` picks random next index (`:466-497`).

### BR-MEDIA-03: Recoverable Deletion via Trash (`Lixeira`)
- Every single, batch, and folder deletion of media (`IMAGE`/`VIDEO`/`AUDIO`), PPTX/PDF decks (`DECK`), and automation flows (`FLOW`) MUST record a recoverable backup entry in `TrashRepository` (`data/trash.json` + `.trash/`) **before** deleting the original file or metadata.
- If creating the Trash backup fails (e.g., path outside the allowed `dataDir`), the deletion MUST abort and return an HTTP error rather than deleting silently.
- Restoring a `MEDIA` item copies the file back to its original path and triggers `mediaRepo.scanMediaDirectory(true)`; restoring a `DECK` or `FLOW` also restores its metadata in `pptx-decks.json` or `automation.json`. The UI restore mutation invalidates `['trash']`, `['media']`, `['pptx']`, and `['automation']`.

### BR-PPTX-01: Deck Extraction & Storage
- `.pptx` slides are sorted numerically (`slide1.xml`, `slide2.xml`, ...) and stored with metadata in `data/pptx-decks.json` and binaries in `assets/media/files/` (`pptx-extractor.ts`, `pptx-repository.ts`). Decks and folders are sorted deterministically in natural `pt-BR` order (`title` → `filename` → `id`) across scanner, repository, and UI.
- Client PDF ingestion renders pages at scale `[1.0, 2.0]` to JPEG (`0.85`) (`pdf-renderer.ts:21-83`).
- Root `files/` directory cannot be deleted (`pptx-repository.ts`).

### BR-PPTX-02: Convert-Once Visual Fidelity & Disk Slide Serving
- `.pptx` ingestion must NOT replace a slide with a single extracted embedded image (`extractSlideImage` removed); OpenXML extraction provides text metadata (`title`, `textLines`) only.
- On import, daemon startup, browser reload (automatic idempotent `POST /api/pptx/rescan` returning the current progress snapshot), or manual rerender, the daemon serializes conversion (`concurrency = 1`) via `pptx-render-coordinator.ts` + `pptx-renderer.ts`: **PowerPoint COM** (read-only, windowless; quits only if daemon created the instance) → **LibreOffice Headless + PDF rasterizer (`mutool`/`pdftoppm`/`gs`)** (isolated temp profile) → explicit **`text_fallback`** warning with UI rerender action. Directory cleanup (`prepareDeckRenderDir`) runs strictly inside the queue with retries and child-file fallback against Windows `EBUSY` locks, and manual/batch/rescan actions refresh cached capabilities and stream `PPTX_RENDER_PROGRESS` over WebSocket. Full-library **Reprocessar Tudo** (`mode: 'all'`) is exposed only via the `Arquivos` right-click context menu.
- Rendered PPTX/PDF slide images are persisted on disk under `assets/media/files/.renders/<deckId>/slide-NNN.(png|jpg|webp)` (never as base64 in `pptx-decks.json` or WebSocket payloads) and served via `GET /api/pptx/slides/:deckId/:slideIndex` with immutable caching and strict path containment checks.
- Dot-prefixed directories (such as `.renders`) are excluded from `PptxRepository.listFolders()`, and deck/folder deletions clean up corresponding render directories.

### BR-KEY-01: Keybinding Focus & Modal Guards
- Global shortcuts (`useKeybindings.ts`) are suppressed when focus is inside `INPUT`, `TEXTAREA`, or `contentEditable`, **except** `NAV_CLEAR` (`Escape`).
- When any overlay is open (`isModalOpen === true`, `[role="dialog"]`, `[role="alertdialog"]`, `[role="menu"]`, or `[data-radix-popper-content-wrapper]`), `NAV_NEXT`, `NAV_PREV`, and `NAV_CLEAR` (`Escape`) are suppressed in capture phase so the topmost overlay handles and dismisses itself first without stopping the live projection (Holyrics `ESC` hierarchy parity).
- When no overlay is open, pressing `Escape` in either the operator console or the projector window (`useProjectorShortcuts.ts`) dispatches `CLEAR_SCREEN`, keeping the projector window open displaying the configured wallpaper.
- `useOperatorShortcuts.ts` dynamically loads saved bindings from `keymapService.getKeymap()` and refreshes on `cordis:keymap-updated`.

---

## 5. Automation, Stage & Remote Control

### BR-AUTO-01: Acyclic DAG Enforcement & Resilient Execution
- Automation graphs must be strictly acyclic with valid `source`/`target` nodes and no self-loops (`validateGraphAcyclic`, 3-color DFS — `automation-contracts.ts:194-256`). Flows containing multiple `TRIGGER` nodes must converge through a `MERGE` (`Unir / OR`) node, deduplicated per execution trace via `visitedMergeIds`.
- `AutomationRepository.save()` rejects cyclic or invalid graphs; `load()` falls back to `DEFAULT_AUTOMATION_GRAPH` on corruption (`automation-repository.ts:46-98`).
- Disabled graphs or disabled flows are skipped; per-node execution errors are caught and logged in `history` (capped at 50 entries) without aborting sibling nodes (`dag-runner.ts`).
- `DagRunner.executeTrigger` returns structured `ExecutionTraceResult` (`steps[]` with `nodeId`, `viaEdgeId`, `conditionResult`, `durationMs`, `summary`) for step-by-step playback animation (`POST /api/automation/test-trigger` accepts optional `flowId`).
- Condition evaluator supports `regex`, `tag` (`title`/`reference`/`content`), and targeted `outputControl` mask flags (`any`, `blackout`, `clearText`, `clearBg`, `freeze`). `ACTION_FSM` supports `SET_BACKGROUND` alongside navigation and output controls.
- `useAutomationModal` uses typed `automationService` (`httpClient` + Zod v4) and reads live `graph.value` on every flow CRUD action (no stale closure).
- HTTP actions enforce `timeoutMs ∈ [50, 10000]` (default `500ms`), and non-2xx responses (`!response.ok`) mark the step as `status: 'error'` and increment `trace.errors` without aborting sibling nodes; Delay actions enforce `durationMs ∈ [1, 60000]`; OBS requests enforce `1000ms` timeout (`automation-contracts.ts:82-106`, `obs-client.ts:210-242`, `dag-runner.ts`).

### BR-STAGE-01: Alert Queue, Timer & Pastor Messages
- **Alerts:** `message` must be non-empty, `durationSeconds ∈ [3, 600]` (`stage-contracts.ts:38-44`). Active alerts auto-dismiss via `setTimeout` and advance the FIFO `alertQueue` (`stage-engine.ts:107-171`).
- **Timers:** `durationSeconds ∈ [1, 86400]`; `TARGET_TIME` (`HH:mm[:ss]`) wraps to next day (`+86400s`) if `<= now` (`stage-engine.ts:37-56`). `start` resumes `pausedRemainingSeconds` unless `TARGET_TIME` or explicit `durationSeconds` is provided (`:217-240`). When `projectOnScreen && endTime`, `POST /api/stage/timer` dispatches `PRESENT_ITEM` (`mode: 'COUNTDOWN'`) (`stage-router.ts:100-112`).
- **Pastor Messages:** Empty/whitespace-only messages clear `pastorMessage` to `null` (`stage-engine.ts:283-309`).

### BR-REM-01: Remote Access & Role-Based Command Authorization
- On boot, `remote-config.json` sets `enabled = autoStart` (`remote-auth.ts`): `autoStart === false` always boots with `enabled: false` (even if `enabled` was saved as `true`), and `autoStart === true` always boots with `enabled: true` (even if manually paused in the previous session). Config writes are atomic (`.tmp` + `renameSync`) and log failures via `createLogger`.
- When `enabled === false`, `verifyToken` rejects all tokens (`remote-auth.ts:190-200`).
- **RBAC (`remote-auth.ts:18-22, 229-251`):**
  - `'preacher'` role is strictly limited to `NAV_NEXT`, `NAV_PREV`, and `NAV_GOTO`.
  - `'operator'` role is permitted all `ActionCommand` types.
- Rotating tokens (`POST /api/remote/rotate`) immediately invalidates previously issued tokens on subsequent verify/dispatch calls.
- `/api/remote/info|rotate|config` and `/api/cli/config` require loopback origin (`403 LOOPBACK_ONLY`). Shared mutating routes (`/api/stage/*` except `GET /state`, `/api/liturgy/quick-text`, `/api/liturgy/item`) accept either the loopback Operator UI WS session nonce (`X-Cordis-Ui-Session`), a valid `operator` remote token (`X-Cordis-Remote-Token`), or authorized CLI calls.

### BR-CLI-01: Opt-In CLI Access & Fixed Operator UI Invariant
- `data/cli-config.json` (validated via `CliConfigSchema`) holds `{ enabled: boolean, autoStart: boolean }` and defaults fail-closed to `{ enabled: false, autoStart: false }` across all environments. On boot, `enabled = autoStart` (matching `BR-REM-01`).
- Direct CLI/API mutations (`POST /api/fsm/dispatch` and unauthorized shared mutations) enforce three sequential checks: (1) loopback origin (`403 LOOPBACK_ONLY`), (2) `cliConfig.enabled === true` (`403 CLI_DISABLED`), and (3) at least one active loopback `operator` WebSocket client (`403 OPERATOR_UI_CLOSED`). Requiring the Operator UI is a fixed, non-toggleable invariant.
- Non-operator WebSocket sockets (`projector`, `stage`, `broadcast`) and non-loopback `operator` sockets are strictly read-only and cannot dispatch WS `DISPATCH` messages.
- `GET /api/status` stays readable on loopback for Tauri boot polling and `cordis status`, exposing `clientCounts` and `cli.enabled`. When a CLI command succeeds with `clientCounts.projector === 0`, the CLI prints a non-fatal warning (`NO_PROJECTOR_CONNECTED`).
- When the daemon is unreachable (e.g. packaged `.exe` closed), the CLI fails cleanly with `DAEMON_UNREACHABLE` instead of launching the desktop app. Unknown `/api/*` routes return HTTP `404` JSON (never the `200` root fallback), and CLI argument/parse/response errors emit structured JSON error codes (`INVALID_ARGUMENT`, `UNKNOWN_COMMAND`, `INVALID_RESPONSE`) when `--json` is passed.
