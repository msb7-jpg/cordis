# Design

## Context

See `proposal.md` plus screenshots `docs/notes/responsivity-breaking.png` and `docs/notes/no-icons-or-btn.png`. Exact root causes confirmed in codebase:
1. **TopBar timer collision**: `OperatorTopBar.tsx:97` uses `grid-cols-[minmax(0,1fr)_minmax(180px,auto)_minmax(0,1fr)]`. `TopBarSearchCenter` (col 2) lacks `min-w-0`. Col 3 has `flex shrink-0 items-center justify-end gap-2` inside a `minmax(0,1fr)` cell — so when its content (Update, ElapsedClock, Monitor, Stage pills, Tools, WindowControls) exceeds half the remaining width at `1024px+`, `justify-end` pushes `TopBarElapsedClock` leftward over `Ctrl K`.
2. **Song DnD into Roteiro**: `useLeftColumnTabs.ts:75-85` auto-switches from `LETRAS` to `ROTEIRO` after hovering the tab button for 350ms, which unmounts `LiturgyLettersTab`/`SongSearchList` — destroying the active HTML5 drag source node mid-drag! Also `useLiturgyController.ts:57` sets `dropEffect = 'move'` while `useLeftColumnTabs.ts` never sets it, and `LiturgyItemCard` mixes pointer-event `Reorder` with HTML5 drag handlers.
3. **`MediaThumbCard` sizing regression**: Inside `MediaVirtualizedRows.tsx:52`, `FolderCard` (`pt-2` ear + `h-20` + border = `90px`) renders next to `MediaThumbCard` (`h-20` + border = `82px`) — an 8px mismatch introduced in `55b522b45a`. Also `MediaThumbCard` added `gap-1` between `stem` and `meta` extension.
4. **`.webm` missing in `LiveSlideStrip`**: `LiveSlideThumbCard.tsx:50-56` unconditionally renders a blank `<Film>` icon for `background.type === 'video'`, never calling `extractMediaIdFromSrc`, `getMediaThumbUrl`, or `useVideoThumbnailFallback`. `ThemeBackgroundPicker.tsx`, `SongBackgroundCarousel.tsx`, and `SlidePreviewCard.tsx` share similar gaps.
5. **Diagnostics modal & `Inspecionar`**: `DiagnosticsModal.tsx` (212 lines) renders plain text buttons (`Abrir pasta de logs`, `Inspecionar`) alongside icon-labeled `CopyButton`, and `invokeDesktopTool` (lines 131–136) swallows rejections with `.catch(() => {})`. In Rust, `apps/ui/src-tauri/src/lib.rs:75-84` compiles `open_devtools` to a silent `Ok(())` no-op unless Cargo feature `devtools` is enabled — and NO release build script (`Makefile`, `package.json`, `.github/workflows/release-desktop.yml`) enables it.

## Goals / Non-Goals

**Goals:**
- Fix all 5 concrete bugs at their verified root causes with targeted regression tests.
- Extract one shared video-thumbnail fallback component/hook so `MediaGridCard`, `LiveSlideThumbCard`, `ThemeBackgroundPicker`, `SongBackgroundCarousel`, and `SlidePreviewCard` stop diverging.
- Ensure every touched file breaching the 200-line UI cap (`DiagnosticsModal.tsx`, `TopBarToolSlots.tsx`, `LiturgyRoteiroTab.tsx`, `useLiturgyController.ts`) is cleanly brought under budget where modified.

**Non-Goals:**
- Rewriting `motion/react` `Reorder` or removing `FolderCard`'s folder-ear silhouette.
- Changing unrelated `apps/broadcast` or remote-control views (note `AdjacentSlidePeekCard` / `SlideHoldLightbox` separately as optional follow-up if desired).

## Decisions

1. **TopBar layout**: Switch from equal `1fr_auto_1fr` fighting a `shrink-0` right cluster to a grid/flex layout where the center search shrinks gracefully (`min-w-0`), right-side controls cannot overflow leftward into col 2 (`min-w-0 overflow-hidden` or responsive compacting of secondary labels like hiding `"Cronômetro"` text / `Ctrl K` badge below `xl` before col 3 pushes col 2), and `TopBarElapsedClock` keeps clear spacing at `1024px`.
   - *Verification*: Playwright test checking bounding-box non-overlap (`searchRect.right <= rightColRect.left`) at `1024×720`, `1152×720`, and `1280×720`.

2. **Song DnD without unmounting the drag source**:
   - *Option A (Preferred)*: Keep `LETRAS` mounted offscreen/visually hidden during an active HTML5 drag (CSS `hidden`/`invisible`? Note: `display: none` can cancel drag too — prefer keeping the dragged node rendered with `sr-only`/`opacity-0 pointer-events-none` OR **switching tabs cleanly inside `drop` / rendering a compact drop-zone overlay directly on the `Roteiro` tab button** so users can drop straight onto the `Roteiro` tab without auto-switching!).
   - *Option B*: Let `Roteiro` tab button itself accept the song `drop` immediately (adding the song + switching to `Roteiro` **after** `drop`), eliminating the 350ms unmount race completely while keeping `LiturgyRoteiroTab` open if already active!
   - *Decision*: Combine immediate drop handling on the `Roteiro` tab button + guarding `useLeftColumnTabs` so an HTML5 drag never unmounts its own active source node (`dragSourceTab` check) + consistent `dropEffect = 'copy'` for external song drops vs `'move'` for internal moves.

3. **Unified `MediaThumbCard` & `FolderCard` height alignment**:
   - Wrap/reserve the `8px` top ear offset on non-folder cards inside unified grid rows (or give `MediaThumbCard` an optional/consistent outer alignment slot `pt-2` in unified mode while preserving `FolderCard`'s silhouette) and match footer `stem`/`extension` spacing with no unwanted `gap-1`.

4. **Shared video poster thumbnail component**:
   - Promote the `<img>` + `onError` + `useVideoThumbnailFallback` pattern from `MediaGridCard.tsx` into a single reusable component (e.g. `MediaVideoThumb` in `apps/ui/src/components/ui/` or `slices/media/ui/components/`), and reuse it in `LiveSlideThumbCard.tsx` (replacing lines 50–56 `<Film>` hardcode). Also harden `GET /api/media/thumb/:id` in `media-stream-handlers.ts` to try `-ss 0` if `-ss 1` fails on very short or metadata-sparse `.webm` clips.

5. **Diagnostics `Inspecionar` availability & error surfacing**:
   - Expose a tiny Tauri command `is_devtools_available` (returning `cfg!(any(debug_assertions, feature = "devtools"))`) OR decide whether release builds should enable `devtools` feature intentionally.
   - *Decision*: Check security/distribution tradeoff — keep `devtools` disabled by default in public end-user release builds, query availability from Tauri (hiding or disabling `Inspecionar` with a tooltip `"Indisponível nesta build de produção"` when compiled out), OR provide an explicit diagnostic build workflow with `--features devtools` if troubleshooting Windows issues. Always replace `.catch(() => {})` in `DiagnosticsModal.tsx:135` with structured logging + visible toast/inline error feedback.
   - Standardize footer buttons with `Button variant="ghost"/"secondary" size="sm"` and explicit Lucide icons (`FolderOpen`, `Terminal` or `Bug`, plus `CopyButton`).

## Risks / Trade-offs

- **[Risk]** Disabling `Inspecionar` on production builds removes one-click debugging when a user hits a Windows-only bug → **Mitigation**: Document a `--features devtools` diagnostic release option (or ask before enabling `devtools` unconditionally in `Cargo.toml`, since Tauri DevTools is harmless for desktop church operators and could be preferred if they frequently debug WebView2). Mark exact policy in Open Questions below? Actually this doesn't block planning — wait: keep task explicit about querying `is_devtools_available` + gating cleanly, noting that flipping `devtools` default-on is a 1-line decision if desired during review.
- **[Risk]** HTML5 drag-and-drop behaves differently in headless Chromium vs WebView2 → **Mitigation**: Write both unit tests (verifying source is NOT unmounted on dragOver) and Playwright DnD E2E tests.
