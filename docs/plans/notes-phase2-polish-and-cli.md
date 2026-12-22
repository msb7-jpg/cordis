# Plan: Cordis UX Polish, Trash, Media Persistence, ESC Parity & Agent CLI

> Consolidated technical specification derived from [`notes.md`](../../notes.md), the live modal screenshot audit (`1440×900`), legacy Holyrics git history (`e295f7b~1`), and user-approved decisions.

---

## Approved Decisions
1. **Slide Cards (`slide-big` / `slide-small`):** **Option A — Full-Bleed + Corner Pill** (zero internal padding, 100% fill `aspect-video`, translucent dark pill with numeric index in top-left corner).
2. **Project Action Icon:** Standardize **"Projetar / Enviar ao Palco"** to **`Tv`** (`@ui/components/ui/icons`) across all slices.
3. **Icon Color Exceptions:** Remove decorative colored icons everywhere except **2 strict exceptions**: **project now** (emerald) and **delete** (destructive red).
4. **Destructive Actions & Trash:** Always show `confirmDialog` **and** move deleted items to a recoverable **Trash** (soft-delete), accessible from **Ferramentas** and **Command Palette (`SpotlightDialog`)**.
5. **Modal Sizing & Cards:** Do **not** impose one global modal size — resize only the modals proven cramped by screenshots (`MonitorConfigModal`, `ProjectionThemeModal`, `DiagnosticsModal`) and replace stacked/nested `<Card>` boxes with single-container + `divide-y` / `border-t` hairlines (matching `KeymapModal`).
6. **`ESC` Behavior (Holyrics parity, `e295f7b~1`):** When no modal/Spotlight is open, `ESC` dispatches `CLEAR_SCREEN`, stops presentation media/audio, and restores the global default background (`WallpaperView.update()` equivalent), distinct from `F8` (wallpaper), `F9` (clear text), and `F10` (blackout).
7. **Media Player Persistence:** Persist last loaded audio track/queue and last projected intro video in strict **JSON** inside the daemon data directory (e.g., `media-player-state.json`, validated with Zod v4) + add square **Stop** button + revert waveform to native linear progress bar with thumb + fix video↔audio state switch bug.
8. **Agent CLI & Skills:** Add a **Skills / CLI** screen inside **Ferramentas** with copyable prompts + paths; prioritize CLI commands for **`automation`** (including **log inspection**), **song search**, and **liturgy (`roteiro`)**.
9. **Lumikit:** Explicitly **out of scope / deferred**.

---

## Live Modal Audit Findings (`1440×900`)

| Modal | Current (`W×H`) | `<Card>` Count | Audit Verdict & Action |
|---|---:|---:|---|
| `SpotlightDialog` | `672×239` | 0 | Size OK. Add `autoFocus` on `<Command.Input>`, VS Code-style glassmorphism, and Trash quick action. |
| `MonitorConfigModal` | `672×607` | 1 (+ 3 bordered surfaces) | **Cramped width & nested boxes.** Expand to `xl` (`max-w-4xl`); replace `<Surface border="all">` wrappers with `border-t` dividers (including D-pad). |
| `ProjectionThemeModal` | `672×704` | **6** (+ 3 bordered surfaces) | **Most cramped modal.** Expand to `xl` (`max-w-4xl`); replace nested bordered boxes with `border-t` dividers; upgrade `ThemeBackgroundPicker` thumbs to larger 16:9 Option A cards (icon badge + translucent title overlay). |
| `BibleStudioModal` | `1152×810` | **36** | Width OK (`2xl`). Redesign right-side `BibleThreeClickNavigator` (too dense/noisy with 36+ bordered pills); switch `Projetar` icon `Play` → `Tv`; fix type-to-search focus. |
| `BibleDownloadModal` | `672×630` | **7** | Size OK. Replace 7 stacked `<Card>` boxes with `divide-y` list rows. Verify why `NVI` displays `31.106` verses (check `bible-repository.ts` count query). |
| `AutomationModal` | `1152×810` | 4 | Size OK. **Visual bug found:** ReactFlow `<Controls>` buttons at bottom-left render **solid white** on dark canvas (icons invisible). Keep toolbar single-row where possible. |
| `AutomationHistoryPanel` | `1152×810` | **50** | **50 stacked cards.** Replace raw JSON list with read-only Power Automate-style graph view + right-hand node I/O log inspector. |
| `KeymapModal` | `896×720` | 0 | **Reference gold standard** (`divide-y`, clean spacing). Neutralize `RotateCcw` warning icon color. |
| `StageControlModal` | `672×371` | 0 (+ 2 bordered surfaces) | Size OK. Switch `Projetar` icon `Play` → `Tv`, remove warning yellow from `MessageSquare`, soften borders to dividers. |
| `RemotePairingModal` | `512×627` | 0 | Size OK. Clean QR and balanced controls. |
| `PptxDeckModal` | `896×720` | 0 | Size OK. Clean split layout. |
| `DiagnosticsModal` | `448×350` | **4** | **Too narrow (`sm`) with 4 cramped cards.** Expand to `md` (`max-w-lg`) and convert to clean `divide-y` key/value rows. |
| `SongHistoryModal` | `672×459` | **5** | Size OK. Convert 5 stacked `<Card>` rows to `divide-y` list. |

---

## Phased Implementation Roadmap

### Phase 1 — Visual Tokens, Icons, Ghost Buttons, Glassmorphism & Slide/Media Cards
- **Slide Cards (Option A):** Update `SlidePreviewCard.tsx` and `LiveSlideThumbCard.tsx` to zero internal padding, full-bleed `aspect-video` artwork, and translucent top-left index pill. Live state uses **only** emerald border (`variant="positive"`).
- **Media Card (`file-card.png`):** Update `MediaGridCard.tsx` and `ThemeBackgroundPicker.tsx` to remove `"VÍDEO"`/`"IMG"`/`"ÁUDIO"` text badges (replace with type icon) and move filename onto a subtle semi-transparent black bottom scrim (removing the solid footer bar).
- **Icon Standardization:** Replace `Presentation`/`Play`/`Send` with **`Tv`** on all project actions; strip decorative colors outside the 2 exceptions (project = emerald, delete = red) across `MediaContextItemSection`, `MediaContextDirectorySections`, `MediaContextBatchSection`, `DiagnosticsModal`, `TopBarStageStatusButtons`, `MonitorConfigModal`, `UnifiedMediaPlayerPanel`, `SpotlightSongResults`, `SpotlightBibleResults`, `KeymapModal`, `RemotePairingModal`.
- **Borderless Isolated Buttons (`variant="ghost"`):** Switch `Bíblia F7` (`OperatorTopBar`), `Ferramentas` (`TopBarToolsMenu`), and `Monitor` (`OutputMonitorPanel` — icon-only, remove `"1 Monitor"` text) to `variant="ghost"`, matching `TopBarEventMenu`.
- **VS Code Glassmorphism:** Add translucent surface + `backdrop-blur` styling in `context-menu.tsx` and `SpotlightDialog` (`modal.tsx` variant).
- **Modal De-Carding & Resizing + ReactFlow Bug:** Apply the table actions above to `MonitorConfigModal`, `ProjectionThemeModal`, `DiagnosticsModal`, `BibleDownloadModal`, `SongHistoryModal`, and fix white ReactFlow `<Controls>` styling in `index.css`.

### Phase 2 — Keyboard Shortcuts, `ESC` Parity, Spotlight Focus & Bible Navigator
- **`ESC` Parity:** Update `useOperatorShortcuts.ts` (`NAV_CLEAR`) to close Spotlight/modals first; when none are open, dispatch `CLEAR_SCREEN`. Verify `fsm-reducer.ts` and `ProjectorScreen.tsx` restore `globalTheme.defaultBackground` on `EMPTY` (distinct from `Blackout` and `Ocultar Letra`).
- **Spotlight Focus:** Add `autoFocus` on `<Command.Input>` in `SpotlightDialog.tsx` so type-to-search always focuses the input immediately.
- **Bible Studio (`F7`) Redesign:** Replace the cluttered 36-pill `BibleThreeClickNavigator` with a compact, calm selector (dropdown/inline command flow) and focus the search input when typing outside inputs inside `BibleStudioModal`.

### Phase 3 — Media Player Linear Bar, Video↔Audio Fix, Stop Button & JSON Persistence
- **Linear Progress Bar:** Replace `WaveformProgressBar` in `UnifiedMediaPlayerPanel.tsx` with a native-style linear slider bar with thumb (matching volume/seek expectations).
- **Fix Video↔Audio State Bug:** Reset `manualView` to `'AUTO'` whenever a new video projects or a new audio track starts; key progress bar by active media mode/source so time and duration never stay stale or empty when switching modes.
- **Stop Button:** Add square `Stop` button (`Square` icon) to `PlayerTransportControls.tsx` that pauses playback and resets `currentTime = 0` while keeping the track/video loaded.
- **JSON Persistence:** Persist `{ lastAudioTrack, audioQueue, lastIntroVideo, repeatMode, shuffle, volume, updatedAt }` in `data/media-player-state.json` validated with Zod v4 via new daemon routes (`GET/PUT /api/media/player-state`) so the operator reopens Cordis with the last pre-service audio/video ready.

### Phase 4 — Destructive Confirmations & Recoverable Trash (`Lixeira`)
- **Uniform `confirmDialog`:** Add confirmations to all unconfirmed destructive actions (`media-grid-actions.ts` single delete, `useProjectionThemeDraft.ts`, `useLiturgyController.ts`, `BibleDownloadModal.tsx`, `useAutomationModal.ts` clear history, and align `AutomationModal.tsx` flow delete).
- **Trash Slice / Storage (`.trash/` + `trash.json`):** Soft-delete real files/decks/flows with original path/metadata, `deletedAt`, restore, permanent delete, and empty-trash actions (strict Zod v4 JSON schema + `resolveSafeMediaPath`).
- **Access Points:** Add **`Lixeira`** menu entry inside **Ferramentas** (`TopBarToolsMenu`) and as a quick command inside **`SpotlightDialog`**.

### Phase 5 — Power Automate Read-Only Run Inspector, Agent CLI & Skills Screen
- **Automation History Read-Only Graph:** Replace the 50-card list in `AutomationHistoryPanel.tsx` with a run selector + read-only flow preview (`ReactFlow` with `nodesDraggable={false}`, `nodesConnectable={false}`) where clicking any node displays its `input`/`output`/`error`/`durationMs` in a right-hand inspector panel.
- **CLI Expansion (`apps/daemon/src/cli/`):** Add `automation` commands (`list`, `get`, `run`/`test`, `logs`/`history`, `node` inspection), improve `song` search/play payload (`totalSlides`/`slides`/`title` audit gap fix), and expand `liturgy` CRUD commands.
- **Skills / CLI Screen in Ferramentas:** Add a dedicated modal/view inside **Ferramentas** listing copyable agent prompt templates ("skills") with CLI usage examples and file paths.
- **E2E Coverage:** Add `new-holyrics/e2e/automation.e2e.ts` covering flow creation, test execution, and read-only log inspection.

### Phase 6 — Prop-Drilling & Ubiquitous Language Cleanup
- Introduce scoped contexts / composition slots to collapse 4–6 level prop drilling and oversized prop interfaces (`MediaContextMenuProps`, `LiturgyScheduleColumnProps`, `OperatorTopBarProps`).
- Final PT/EN consistency pass across remaining UI labels (`Blackout`, `Lower Third`, `Reset`, `Preview`, `fallback`, `Timer`).
- Update `docs/BUSINESS_RULES.md`, `docs/FLOWS.md`, and `docs/ARCHITECTURE.md` alongside each phase.

---

## Verification Gate
Every phase must exit `0` on `make check` (`tsc --noEmit`, `biome format`, `eslint`, `fallow`, `bun test`) plus relevant Playwright E2E checks (`make test-e2e`) before committing.
