# Spec: Round 9 — Stability, UX, Infrastructure & AI CLI

> **Status:** Approved — implementation in progress.
> **Origin:** `/grill-me` decisions on [`docs/notes/notes.md`](../notes/notes.md).
> **Rules:** [`docs/BUSINESS_RULES.md`](../BUSINESS_RULES.md), [`docs/FLOWS.md`](../FLOWS.md), [`docs/DESIGN.md`](../DESIGN.md), [`AGENTS.md`](../../AGENTS.md).

---

## 1. Wave 1 — A/V Playback, Freeze on Video & Snowflake Coverage
- **Remove `Vídeo | Áudio` selector** from `UnifiedMediaPlayerPanel`.
  - When `state.mode === 'MEDIA' && state.background.type === 'video'`, the player controls video.
  - Starting audio (`loadAndPlayAudio`, `playAudio`, `selectAudioTrack` with `autoplay`) while a fullscreen video is projected dispatches `CLEAR_SCREEN` first (`BR-MEDIA-02`).
- **Fix broken video controls:**
  - `sendVideoCommand` applies optimistic `videoStatus` even if `videoStatus` is initially `null`.
  - `fullscreen-video-sync.ts` supports `requestStatus` and emits status on `canplay`.
  - `useBackgroundVideo.ts` attaches a lightweight preview mirror when `isPreview && isFullscreenMedia` so play/pause/seek/mute/loop work cleanly even with zero external `/projector` window open.
- **Freeze (`F4`) on fullscreen video (`BR-FSM-05`):**
  - Video and audio continue running live on the projector; freeze locks screen-state transitions until unfrozen.
- **Snowflake coverage:**
  - Add `<FrozenIndicatorIcon />` to `PptxWorkspacePanel` slide thumbnails and `BibleStudioReadingPane` verse rows (joining the 6 existing surfaces).

## 2. Wave 2 — Automation `MERGE`, Unified Grid, Marquee, PDF Rescan & Bible Scroll
- **Automation `MERGE` (`Unir / OR`) (`BR-AUTO-01`):**
  - Add `'MERGE'` to `AutomationNodeKindSchema`.
  - `dag-validator.ts` enforces that flows with `> 1` `TRIGGER` node must converge through a `MERGE` node.
  - `dag-runner.ts` deduplicates `MERGE` execution per trace via `visitedMergeIds`.
- **Unified Folders + Files Grid:**
  - Unify `immediateChildFolders` and `filteredMedia` / `filteredDecks` inside a single virtualized/2-column grid with `LayoutGridItem` (`layout="position"`).
- **Windows-Style Marquee & Batch Liturgy:**
  - Add `MarqueeSelectionBox` primitive (`bg-marquee-fill border-marquee-border`).
  - Fix relative positioning inside `ScrollArea` wrappers in `MediaGridPanel` and `PptxFilesPanel`.
  - Add marquee selection + batch delete to `LiturgyRoteiroTab`.
- **PDF Discovery & Rasterization (`BR-PPTX-02`):**
  - `POST /api/pptx/rescan` discovers untracked `.pptx`/`.pdf` files in `assets/media/files/`.
  - Support direct PDF rasterization via OS rasterizer (`mutool`/`pdftoppm`/`gs`) and `GET /api/pptx/raw/:id` for client `pdf.js` fallback.
- **Detailed Liturgy Delete Confirmation & Bible Scroll Bug:**
  - Include item type + title/reference (and up to 3 names for batch deletes) in liturgy delete confirmation.
  - In `bible-studio-actions.ts`, stepping the live verse preserves an unrelated local selection.

## 3. Wave 3 — Desktop Infra, Hybrid Port, Logs, CLI IA, Auto-Present & Linux
- **Canonical App Version & Discrete Update Button:**
  - Read `__APP_VERSION__` from `apps/ui/src-tauri/tauri.conf.json`.
  - Top bar shows compact `Atualização` button (no version string); exact version + real Tauri v2 error detail live in `DiagnosticsModal`.
- **Hybrid Local Port (`4040` → `4041–4059`):**
  - Detect orphan `cordis-daemon` on `4040` and reclaim; if another app occupies `4040`, bind first free port in `4041..=4059`, write `<data_dir>/runtime.json`, expose `port`/`fallbackFromPort` on `GET /api/status`.
  - Expand Tauri capability `remote.urls` to loopback `4040..4059`.
  - Remove `porta local 4040` footer text from splash screen.
- **Unified Rotating JSONL Logs (`<data_dir>/logs/cordis.jsonl`):**
  - Unify `daemon`, `desktop` (Rust/Tauri), and `ui` (client-log endpoint) with `5 MB × 3` rotation.
  - Add `cordis logs` CLI command reading directly from disk, `open_logs_folder`, and on-demand `open_devtools` in `DiagnosticsModal`.
- **Auto-Present on Secondary Monitor & Linux Rounded Corners:**
  - Start `projector` window with `fullscreen: false, visible: false`; execute `set_fullscreen(false)` → `set_position` → `set_size` → `show()` → `set_fullscreen(true)` → focus `main`.
  - `useAutoPresentSecondary` waits for real WS `projectorConfig` sync before invoking.
  - Apply rounded corners on frameless non-maximized desktop window shell.
- **Complete Silent Liturgy Builder CLI:**
  - `liturgy set-title|clear|add-song|add-bible|add-media|add-pptx|add-text|add-countdown|reorder|save`, `media list [--folder]` / `media import`, `pptx list`.

## 4. Wave 4 — Performance Mode & CDP Profiling
- Add `performance: { reduceMotionUi: boolean, disableProjectorTransitions: boolean }` to `settings.json`.
- Wire `MotionProvider` `reduceMotion` prop, `data-reduce-motion="true"` CSS overrides, and static 1-frame `FrostBorderOverlay`.
- Expose toggles in `SettingsModal`.
- Benchmark in `vite build` + `vite preview` via CDP (`ui-motion-perf`).
