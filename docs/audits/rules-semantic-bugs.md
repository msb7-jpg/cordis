# Rules & State — Semantic Bugs Audit (`.`)

> **Source of Truth:** Verified directly against `` source code referenced in [`docs/audits/rules-reality-map.md`](rules-reality-map.md).
> **Paths:** All `file:line` citations are relative to ``.
> **Scope:** Silent semantic failures, state desyncs, enabled controls for invalid/no-op actions, and inconsistent UI vs. daemon behavior where the app compiles cleanly without throwing uncaught runtime errors.

---

## CRITICAL

### 1. [FIXED] Automation Flow Create / Toggle / Delete Silently Reverts Itself (Stale Closure Overwrite)
- **Status:** `FIXED` (`slices/automation/ui/components/AutomationModal.tsx:84-90`)
- **Severity:** `CRITICAL`
- **Scenario:**
  1. Open the Automation modal (`AutomationModal`).
  2. Create a new flow (click "+ Novo Fluxo" and enter a name), toggle an existing flow's enabled switch, or delete a flow.
- **Expected vs. Actual Behavior:**
  - **Expected:** The new/updated/deleted flow list is persisted to `automation.json` via `PUT /api/automation` and reflected in the UI.
  - **Actual:** `PUT /api/automation` succeeds with `200 OK` and no errors, yet the flow immediately reverts to its previous state both in the UI and on disk.
- **Root Cause:** `slices/automation/ui/components/AutomationModal.tsx:84-140` (`handleSaveGraph`, `handleCreateFlow`, `handleToggleFlow`, `handleDeleteFlow`). Each handler builds `nextGraph` with `nextFlows`, calls `setGraph(nextGraph)`, and immediately calls `await handleSaveGraph(nextGraph)` in the same render tick. Inside `handleSaveGraph` (`:85-88`), `const withFlows = { ...updatedGraph, flows }` overwrites `updatedGraph.flows` with the stale `flows` variable captured from the pre-update render, sends that stale list to `PUT /api/automation`, and then calls `setGraph(withFlows)` (`:100`), reverting the local state.
- **Fix Direction:** In `handleSaveGraph`, preserve `updatedGraph.flows ?? flows` instead of unconditionally overwriting `updatedGraph.flows` with the closure's `flows`.

### 2. [FIXED] LAN Mobile Remote Clients Fail Because API and WebSocket URLs Hardcode `localhost:4040`
- **Status:** `FIXED` (`apps/ui/src/core/network/http-client.ts:97-112`, `apps/ui/src/core/sync/ws-client.ts:52-96`, `apps/broadcast/src/useBroadcastConnector.ts:11-94`)
- **Severity:** `CRITICAL`
- **Scenario:**
  1. Start the daemon on a host machine (e.g., `192.168.1.50:4040`).
  2. Open `/remote/preacher?token=...` or `/remote/operator?token=...` from a phone or tablet on the same LAN (`http://192.168.1.50:4040/remote/operator?token=...`).
- **Expected vs. Actual Behavior:**
  - **Expected:** Token verification, liturgy/bible requests, and WebSocket state sync connect to `192.168.1.50:4040`.
  - **Actual:** All HTTP requests (`httpClient`) and WebSocket connections (`wsStore`) attempt to connect to `localhost:4040` on the mobile device itself, causing token verification to fail or remote state to stay disconnected/stale.
- **Root Cause:**
  - `apps/ui/src/core/network/http-client.ts:97-103` (`DEFAULT_API_BASE_URL`, `rawKy`) hardcodes `'http://localhost:4040'`.
  - `apps/ui/src/core/sync/ws-client.ts:77` (`WebSocketStore.constructor`) hardcodes `'ws://localhost:4040/ws?type=operator'`.
  - `apps/broadcast/src/useBroadcastConnector.ts:11` (`DEFAULT_WS_URL`) similarly hardcodes `'ws://localhost:4040/ws?type=broadcast'`.
- **Fix Direction:** Derive the default HTTP base URL from `window.location.origin` (when in a browser) and the default WebSocket URL from `window.location.protocol` (`ws:`/`wss:`) + `window.location.host`, with env-var override support for Vite dev mode.

### 3. [FIXED] Quick Text Announcements and Remote-Projected `TEXT` Items Are Completely Invisible on Broadcast Overlay
- **Status:** `FIXED` (`packages/core/src/fsm/screen-state.ts:3`, `slices/liturgy/daemon/routes/liturgy-router.ts:147-157`, `slices/remote/ui/components/OperatorRemoteView.tsx:300-324`)
- **Severity:** `CRITICAL`
- **Scenario:**
  1. Open the Broadcast overlay (`BroadcastView`, e.g., in OBS Browser Source) alongside the Projector (`/projector`).
  2. Send an emergency announcement via Quick Text (`POST /api/liturgy/quick-text`, including with `broadcastOnly: true`) or click "Projetar" on a `TEXT` liturgy item in `OperatorRemoteView`.
- **Expected vs. Actual Behavior:**
  - **Expected:** The text announcement appears on the Broadcast overlay (and for `broadcastOnly: true`, targets broadcast without being suppressed).
  - **Actual:** The projector displays the text, but `BroadcastView` renders an empty transparent overlay with zero errors. Additionally, `broadcastOnly` and `category` in `POST /api/liturgy/quick-text` are ignored.
- **Root Cause:**
  - `slices/liturgy/daemon/routes/liturgy-router.ts:147-157` (`handleLiturgyRoutes`) dispatches `PRESENT_ITEM` with `mode: 'EMPTY'`.
  - `slices/remote/ui/components/OperatorRemoteView.tsx:303-315` (`OperatorRemoteView`) also dispatches `PRESENT_ITEM` with `mode: 'EMPTY'`.
  - `apps/broadcast/src/BroadcastView.tsx:22-26` (`BroadcastView`) gates rendering on `state.mode !== 'EMPTY'`, suppressing all content whenever `mode === 'EMPTY'`.
- **Fix Direction:** Dispatch a non-empty presentation mode (e.g., `'TEXT'` or `'ANNOUNCEMENT'` in `ScreenState['mode']`) for Quick Text and `TEXT` liturgy items, and update `BroadcastView` (and `liturgy-router.ts` for `broadcastOnly`) to render it consistently.

### 4. [FIXED] Offline Bible Installer Silently Clones Portuguese ACF Under Any Version ID, and Dual-Version Lookup Silently Duplicates Primary Text
- **Status:** `FIXED` (`slices/bible/daemon/bible-downloader.ts:111-125`, `slices/bible/daemon/routes/bible-router.ts:50-55`)
- **Severity:** `CRITICAL`
- **Scenario:**
  1. Open `BibleDownloadModal` and click "Instalar" on a non-ACF translation (e.g., `NVI` or `KJV`).
  2. Or select a Bible passage in the workspace and click "Comparar Versão" with an uninstalled secondary version (e.g., `NVI`).
- **Expected vs. Actual Behavior:**
  - **Expected:** Installing `NVI`/`KJV` either installs the actual `NVI`/`KJV` text or reports that the translation package is unavailable; comparing against an uninstalled version warns the operator or prompts installation.
  - **Actual:** Installing any catalog version succeeds silently, shows ~31,100 verses indexed as `INSTALADA`, and serves Portuguese ACF text labeled as `NVI`/`KJV`. Comparing against an uninstalled `dualVersion` silently renders the exact same primary verses twice, relabeled with `bibleId: dualVersionId`.
- **Root Cause:**
  - `slices/bible/daemon/bible-downloader.ts:96-120` (`BibleDownloader.installVersion`): when `extractedData` and `bibBuffer` are omitted, lines `:113-116` unconditionally read `../pt_acrf.bib` and seed it under `targetId` / `displayName`.
  - `slices/bible/daemon/routes/bible-router.ts:50-61` (`handleBibleRoutes`): when `lookupReference(parsedReference, dualVersionId)` returns `[]`, lines `:56-59` clone `verses` with `bibleId: dualVersionId`.
- **Fix Direction:** Remove the silent `pt_acrf.bib` fallback in `installVersion` (return an explicit error or require a `.bib` file/download source for non-ACF versions), and return `secondaryVerses: undefined` (or a `404`/warning flag) in `bible-router.ts` when `dualVersionId` is not installed.

---

## HIGH

### 5. [FIXED] Operator Remote "Projetar" Button Is Enabled for All Liturgy Types but Silently No-Ops for Non-`TEXT` Items
- **Status:** `FIXED` (`slices/remote/ui/components/OperatorRemoteView.tsx:300-326`)
- **Severity:** `HIGH`
- **Scenario:**
  1. Open `/remote/operator?token=...` and switch to the "Roteiro" (`liturgy`) tab.
  2. Click the enabled "Projetar" button next to any `SONG`, `BIBLE`, `MEDIA`, `PPTX`, or `COUNTDOWN` item.
- **Expected vs. Actual Behavior:**
  - **Expected:** Clicking "Projetar" projects the selected liturgy item (or unsupported item types have the button disabled with an explanation).
  - **Actual:** Clicking "Projetar" on any non-`TEXT` item produces no network request, no state change, and no user feedback.
- **Root Cause:** `slices/remote/ui/components/OperatorRemoteView.tsx:291-321` (`OperatorRemoteView`). The button renders unconditionally for every `liturgy?.items` entry, but its `onClick` handler (`:302-316`) wraps the dispatch in `if (item.type === 'TEXT') { ... }` with no `else` branch.
- **Fix Direction:** Either implement projection handlers for `SONG`, `BIBLE`, `MEDIA`, `PPTX`, and `COUNTDOWN` via the remote dispatch/API, or disable the button and display a tooltip for unsupported item types.

### 6. [FIXED] Custom Keybindings Saved via Keymap Settings Are Ignored at Runtime
- **Status:** `FIXED` (`slices/keymap/ui/hooks/useOperatorShortcuts.ts:10-125`)
- **Severity:** `HIGH`
- **Scenario:**
  1. Update a shortcut binding via `PUT /api/keymap` (persisted in `keybindings.json`).
  2. Press the newly configured key combination in `OperatorView`.
- **Expected vs. Actual Behavior:**
  - **Expected:** The operator console executes the action bound to the custom shortcut in `keybindings.json`.
  - **Actual:** Only the hardcoded `DEFAULT_KEYMAP_CONFIG` shortcuts work; all persisted custom bindings are silently ignored.
- **Root Cause:** `slices/keymap/ui/hooks/useOperatorShortcuts.ts:92-96` (`useOperatorShortcuts`) calls `useKeybindings({ enabled: true, isModalOpen: isSpotlightOpen, onAction: handleAction })` without fetching `GET /api/keymap` or passing `bindings`, so `useKeybindings` always defaults to `DEFAULT_KEYMAP_CONFIG`.
- **Fix Direction:** Query `GET /api/keymap` (e.g., via TanStack Query) in `useOperatorShortcuts` and pass the loaded `bindings` into `useKeybindings`, invalidating that query on `PUT /api/keymap` and `POST /api/keymap/reset`.

### 7. [FIXED] Projected Stage Countdown Timer Never Clears or Updates Projector on Pause, Reset, or Expiration
- **Status:** `FIXED` (`slices/stage/daemon/routes/stage-router.ts:88-120`)
- **Severity:** `HIGH`
- **Scenario:**
  1. Open Stage Control → Timer tab, enable "Projetar no telão" (`projectOnScreen: true`), and start a countdown timer.
  2. Pause the timer, reset the timer, or let it reach `00:00`.
- **Expected vs. Actual Behavior:**
  - **Expected:** Pausing/resetting/expiring the timer updates or clears the projected `COUNTDOWN` item on `/projector` so the screen does not stay stuck on a stale countdown.
  - **Actual:** The projector stays locked in `mode: 'COUNTDOWN'` (`itemId: 'stage_countdown'`) indefinitely after pause, reset, or expiration unless the operator manually clears the screen or projects another item.
- **Root Cause:** `slices/stage/daemon/routes/stage-router.ts:85-112` (`handleStageRoutes`). Lines `:100-112` only dispatch `PRESENT_ITEM` when `body.projectOnScreen && timerState.endTime` is truthy. On `pause` or `reset`, `timerState.endTime` is `null` and no `CLEAR_SCREEN` or state update is dispatched; likewise, expiration triggers no FSM transition.
- **Fix Direction:** When `action === 'reset'` (or when `projectOnScreen` is toggled off) while `context.fsm.getState().activeItemId === 'stage_countdown'`, dispatch `CLEAR_SCREEN`; on `pause`, reflect paused state or clear the projected countdown consistently.

### 8. [FIXED] Media Upload vs. Rescan Generates Different IDs, and Renaming Overwrites Existing Files with Stale IDs
- **Status:** `FIXED` (`slices/media/daemon/media-repository.ts:223-280, 340-358, 533`)
- **Severity:** `HIGH`
- **Scenario:**
  1. Upload an image/video/audio file (`POST /api/media/upload`) and add it to the liturgy or set it as background.
  2. Trigger a media rescan (`POST /api/media/rescan`) or restart the daemon.
  3. Separately, rename a media item to the name of an already existing file in the same folder.
- **Expected vs. Actual Behavior:**
  - **Expected:** Media IDs remain stable across rescans/restarts so liturgy and background URLs keep working; renaming to an existing filename is rejected with a collision error and updates any derived ID.
  - **Actual:** `saveUploadedMedia` assigns `media-${base}-${Date.now()}`, whereas `scanMediaDirectory` assigns `media-${folder}-${base}`, causing `/api/media/stream/:id` to return `404` for previously referenced uploads after rescan/restart. In `renameMediaItem`, `renameSync` silently overwrites any existing file at `nextPath` on disk while keeping the old `item.id`.
- **Root Cause:**
  - `slices/media/daemon/media-repository.ts:223-233` (`MediaRepository.scanMediaDirectory`) vs. `:510` (`MediaRepository.saveUploadedMedia`).
  - `slices/media/daemon/media-repository.ts:317-332` (`MediaRepository.renameMediaItem`) calls `renameSync(item.path, nextPath)` without checking `existsSync(nextPath)` and never reconciles `item.id`.
- **Fix Direction:** Extract a single deterministic ID generator (e.g., derived from category + relative path or a stable hash) used by both `scanMediaDirectory` and `saveUploadedMedia`, and guard `renameMediaItem` with an `existsSync(nextPath)` collision check before calling `renameSync`.

### 9. [FIXED] Spotlight "Projetar" Action Only Loads Item into Workspace Without Projecting
- **Status:** `FIXED` (`apps/ui/src/operator/spotlight/SpotlightBibleResults.tsx:48`, `apps/ui/src/operator/components/SpotlightDialog.tsx:145`)
- **Severity:** `HIGH`
- **Scenario:**
  1. Press `Ctrl+K` / `Cmd+K` to open `SpotlightDialog`.
  2. Type a Bible reference (e.g., `jo 3 16`) or song title; observe the badge `Projetar ↵` and footer `↵ Enter Executar / Projetar`.
  3. Press `Enter` or click the result.
- **Expected vs. Actual Behavior:**
  - **Expected:** Based on the `Projetar` label, the selected passage or song is immediately projected to `/projector` (or the UI clearly states "Abrir no Workspace").
  - **Actual:** Spotlight closes and loads the passage/song into the central workspace only; `/projector` remains unchanged.
- **Root Cause:**
  - UI labels: `apps/ui/src/operator/spotlight/SpotlightBibleResults.tsx:48` (`SpotlightBibleResults`) and `apps/ui/src/operator/components/SpotlightDialog.tsx:145` (`SpotlightDialog`).
  - Handlers: `apps/ui/src/operator/spotlight/useSpotlightController.ts:80-101` (`handleExecuteBibleLookup`, `handleSelectSongItem`, `handleSelectBibleSearchItem`) invoke `onSelectBible` / `onSelectSong`, which in `apps/ui/src/operator/OperatorView.tsx:530-531` are wired to `handleSelectSong` and `handleSelectBible` in `apps/ui/src/operator/hooks/useOperatorController.ts:109-123` (explicitly commented `NÃO dispara nada para o telão`).
- **Fix Direction:** Align UI copy and behavior: either relabel Spotlight actions to "Abrir no Workspace" (preserving preview-before-live safety) or wire an explicit project callback for Spotlight's `Enter` action.

### 10. [FIXED] Multi-Item Drag-and-Drop to Liturgy Silently Drops All Items Except the First When `liturgy` Is Undefined
- **Status:** `FIXED` (`slices/liturgy/ui/hooks/useLiturgyController.ts:147-155`)
- **Severity:** `HIGH`
- **Scenario:**
  1. Drag multiple selected media/PPTX items (`application/lumen-items` batch payload) onto `LiturgyScheduleColumn` before the `liturgy` query has resolved (or after a query error/empty state where `liturgy` is `undefined`).
- **Expected vs. Actual Behavior:**
  - **Expected:** All dropped items are added to the liturgy in order.
  - **Actual:** Only `newItems[0]` is added via `addItem`; `newItems[1..n]` are silently discarded without error.
- **Root Cause:** `slices/liturgy/ui/hooks/useLiturgyController.ts:138-149` (`handleDrop`). When `liturgy` is falsy, line `:148` executes `addItem({ item: newItems[0], insertIndex: dropIndex })` instead of adding all `newItems`.
- **Fix Direction:** Iterate over `newItems` (or support batch insertion in the liturgy add endpoint/mutation) when `liturgy` is undefined.

### 11. [FIXED] Automation `regex` Condition Always Returns `false`, and Condition Errors Execute Both `true` and `false` Branches
- **Status:** `FIXED` (`slices/automation/daemon/dag-runner.ts:213-220, 276-285`)
- **Severity:** `HIGH`
- **Scenario:**
  1. Create an Automation `CONDITION` node using the `regex` operator (permitted by `AutomationConditionOperatorSchema`).
  2. Trigger the flow.
  3. (Second case) If `evaluateCondition` throws for any node, observe downstream execution.
- **Expected vs. Actual Behavior:**
  - **Expected:** `regex` evaluates `new RegExp(expectedValue, 'i').test(actualValue)`. If a condition node errors, downstream conditional branches should abort rather than execute both outcomes.
  - **Actual:** `regex` always returns `false` silently. If `evaluateCondition` throws, `conditionResult` remains `null`, causing `executeFromNode` to follow **both** `true` and `false` outgoing edges simultaneously.
- **Root Cause:**
  - `slices/automation/daemon/dag-runner.ts:262-279` (`DagRunner.evaluateCondition`): `regex` is missing from the `switch (config.operator)` and falls through to `default: return false`.
  - `slices/automation/daemon/dag-runner.ts:210-219` (`DagRunner.executeFromNode`): line `:213` checks `if (currentNode.kind === 'CONDITION' && conditionResult !== null)`, so when `conditionResult` is still `null` after a caught exception, line `:218` returns `true` for every outgoing edge.
- **Fix Direction:** Implement `case 'regex':` (with safe `RegExp` error handling) in `evaluateCondition`, and in `executeFromNode` return `false` for conditional edges whenever `currentNode.kind === 'CONDITION' && conditionResult === null`.

---

## MEDIUM

### 12. [FIXED] Bible Version Deletion Guard & Cache Invalidation Mismatch Between UI and Backend
- **Status:** `FIXED` (`slices/bible/ui/components/BibleDownloadModal.tsx:7-120`, `slices/bible/ui/queries/bible-query-keys.ts:9-10`)
- **Severity:** `MEDIUM`
- **Scenario:**
  1. Open `BibleDownloadModal`, install a second version (e.g., `NVI`), then close the modal and check version selectors elsewhere in the app.
  2. Attempt to delete `'ACF'` when another version is installed.
- **Expected vs. Actual Behavior:**
  - **Expected:** Installing or removing a Bible version immediately updates `bibleKeys.versions()` queries across the app; deletion is disallowed only when `installedCount <= 1` (matching `BibleRepository.removeVersion`).
  - **Actual:** `BibleDownloadModal` never invalidates `bibleKeys.versions()`, leaving other screens with stale cached versions (up to `staleTime: 30_000` / indefinitely without refetch). Meanwhile, the UI hardcodes `item.id !== 'ACF'` rather than checking installed count, diverging from the backend rule. Additionally, `bibleKeys.lookup` omits `dualVersion` from its cache key.
- **Root Cause:**
  - `slices/bible/ui/components/BibleDownloadModal.tsx:46-64, 106` (`handleInstall`, `handleRemove`, `BibleDownloadModal`).
  - `slices/bible/ui/queries/bible-query-keys.ts:9` (`bibleKeys.lookup`).
- **Fix Direction:** Invalidate `bibleKeys.versions()` after install/remove in `BibleDownloadModal`, gate the delete button on `installedItems.length > 1`, and include `dualVersion` in `bibleKeys.lookup(ref, version, dualVersion)`.

### 13. [FIXED] PPTX Extractor Silently Drops Embedded Slide Images Whenever Any Text Exists on the Slide
- **Status:** `FIXED` (`slices/pptx/daemon/pptx-extractor.ts:138`)
- **Severity:** `MEDIUM`
- **Scenario:**
  1. Upload a `.pptx` deck containing slides that have both an embedded image (background/graphic/photo) and text (e.g., a heading or slide number).
  2. Present the slide in `PptxDeckModal` or `OperatorView`.
- **Expected vs. Actual Behavior:**
  - **Expected:** The slide's embedded image is preserved alongside its text lines (or rendered as background/media).
  - **Actual:** The image is silently discarded during extraction and only plain text lines are projected.
- **Root Cause:** `slices/pptx/daemon/pptx-extractor.ts:135-143` (`extractPptxFromBuffer`). Line `:138` checks `if (imgBytes && textLines.length === 0)`, skipping `imageUrl` extraction whenever any text is present on the slide.
- **Fix Direction:** Remove the `&& textLines.length === 0` guard so `imageUrl` is populated whenever a slide has an image relationship, letting the renderer display image + text appropriately.

### 14. [FIXED] Saving Broadcast Settings Persists to Disk Without Notifying Live WebSocket Clients
- **Status:** `FIXED` (`slices/navigation/daemon/display-repository.ts:112-118`)
- **Severity:** `MEDIUM`
- **Scenario:**
  1. Update broadcast overlay settings via `POST /api/navigation/broadcast-settings` while a broadcast/UI client is connected.
- **Expected vs. Actual Behavior:**
  - **Expected:** Connected clients receive a real-time config update over WebSocket (matching `saveProjectorSettings` and `saveThemeSettings`).
  - **Actual:** `broadcast-settings.json` is written to disk, but no WebSocket notification is sent; live clients continue using stale settings until reload/reconnect.
- **Root Cause:** `slices/navigation/daemon/display-repository.ts:112-117` (`DisplayRepository.saveBroadcastSettings`) updates disk and memory without calling `this.notifySubscribers()`.
- **Fix Direction:** Call `this.notifySubscribers()` at the end of `saveBroadcastSettings` and include `broadcastSettings` in the `DISPLAY_CONFIG_CHANGED` / `SYNC_STATE` payload.

### 15. [FIXED] Editing a Different Song in `SongImporterModal` Retains the Previous Song's `selectedBgId`
- **Status:** `FIXED` (`slices/songs/ui/components/SongImporterModal.tsx:94-100`)
- **Severity:** `MEDIUM`
- **Scenario:**
  1. Open `SongImporterModal` to edit Song A and select a custom background (`selectedBgId`).
  2. Close the modal and open `SongImporterModal` to edit Song B.
- **Expected vs. Actual Behavior:**
  - **Expected:** `selectedBgId` resets (or loads Song B's own background setting).
  - **Actual:** `selectedBgId` retains Song A's selected background ID because the `useEffect` only resets `selectedBgId` when `songToEdit` is null/undefined.
- **Root Cause:** `slices/songs/ui/components/SongImporterModal.tsx:92-106` (`SongImporterModal`). Lines `:94-98` update `title`, `artist`, `rawLyrics`, and `activeTab` when `songToEdit` is truthy, but only line `:103` (inside the `else` branch) calls `setSelectedBgId('')`.
- **Fix Direction:** Reset `setSelectedBgId(songToEdit.backgroundId || '')` (or `''`) inside the `if (songToEdit)` branch.

### 16. [FIXED] Stage Panel Retains Stale Pastor Message After External Clear & Submits Unclamped Alert Durations
- **Status:** `FIXED` (`slices/stage/ui/components/StageTabPanel.tsx:32-37`, `slices/stage/ui/components/AlertsTabPanel.tsx:33-59`)
- **Severity:** `MEDIUM`
- **Scenario:**
  1. Open `StageTabPanel` while a pastor message is active; clear the pastor message from another client/API call.
  2. Open `AlertsTabPanel`, enter a duration `< 3` or `> 600` seconds, and click "Projetar".
- **Expected vs. Actual Behavior:**
  - **Expected:** Clearing `pastorMessage` externally clears `pastorNote` in `StageTabPanel`; `AlertsTabPanel` clamps duration to `[3, 600]` or displays a validation error if the API rejects it.
  - **Actual:** `StageTabPanel` keeps the old message in the textarea after `stageState.pastorMessage` becomes `null`. `AlertsTabPanel` sends out-of-range durations without client validation or `try/catch`, resulting in an unhandled promise rejection (`400`) and no inline error message.
- **Root Cause:**
  - `slices/stage/ui/components/StageTabPanel.tsx:32-37` (`StageTabPanel`): `useEffect` only updates `pastorNote` when `stageState.pastorMessage?.message` is truthy, ignoring transitions to `null`.
  - `slices/stage/ui/components/AlertsTabPanel.tsx:33-49` (`handleTriggerAlert`): calls `await stageService.triggerAlert(...)` without validating `durationSeconds ∈ [3, 600]` or catching `ApiError`.
- **Fix Direction:** In `StageTabPanel`, sync `setPastorNote(stageState.pastorMessage?.message || '')` unconditionally in the `useEffect`. In `AlertsTabPanel`, validate `alertDuration >= 3 && alertDuration <= 600` (and wrap the request in `try/catch` to populate `alertError`).

### 17. [FIXED] Audio Files Containing `'video'` in Their Path/ID Silently Render Fake Fallback Waveforms
- **Status:** `FIXED` (`slices/media/ui/components/WaveformProgressBar.tsx:18-19, 123, 137-157`)
- **Severity:** `MEDIUM`
- **Scenario:**
  1. Upload an audio track whose filename or folder contains the substring `video` (e.g., `video-abertura.mp3` or folder `video-trilhas/`).
  2. Play the track in `UnifiedMediaPlayerPanel`.
- **Expected vs. Actual Behavior:**
  - **Expected:** `WaveformProgressBar` decodes and renders the actual audio waveform peaks.
  - **Actual:** Decoding is skipped and a deterministic fake fallback waveform is displayed silently.
- **Root Cause:** `slices/media/ui/components/WaveformProgressBar.tsx:135-139` (`WaveformProgressBar`). Line `:136` checks `if (!sourceUrl || sourceUrl.includes('video'))`, conflating media type with an arbitrary URL substring match.
- **Fix Direction:** Pass an explicit `mediaType: 'AUDIO' | 'VIDEO'` (or `disableDecode?: boolean`) prop to `WaveformProgressBar` instead of inspecting `sourceUrl.includes('video')`.

### 18. [FIXED] Navigating to `/broadcast` on the UI App Silently Renders `OperatorView`
- **Status:** `FIXED` (`apps/ui/src/App.tsx`)
- **Severity:** `MEDIUM`
- **Scenario:**
  1. Open `http://localhost:4040/broadcast` (or the UI dev server at `/broadcast`), matching the `/broadcast` route referenced by `display-router.ts`.
- **Expected vs. Actual Behavior:**
  - **Expected:** Either renders `BroadcastView` or displays a clear notice/redirect to the broadcast app.
  - **Actual:** Falls through all route checks and renders the full `OperatorView` operator console.
- **Root Cause:** `apps/ui/src/App.tsx:139-199` (`App`) handles `/projector`, `/stage`, `/remote/preacher`, and `/remote/operator`, then unconditionally falls through to `<OperatorView />` for every other path including `/broadcast`.
- **Fix Direction:** Either mount `BroadcastView` on `path === '/broadcast'` in `apps/ui/src/App.tsx` or ensure the daemon serves the built `apps/broadcast` bundle exclusively on `/broadcast`.
