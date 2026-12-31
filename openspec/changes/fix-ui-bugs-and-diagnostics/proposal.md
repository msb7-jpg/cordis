# Proposal

## Why

Several concrete UI and desktop bugs reported in `docs/notes/notes.md` (with screenshots `responsivity-breaking.png` and `no-icons-or-btn.png`) degrade day-to-day worship operation: the topbar timer overlaps the `Ctrl K` search bar on narrower screens, dragging a song from the `Letras` tab into the `Roteiro` fails in real usage, `MediaThumbCard` has an 8px height mismatch next to `FolderCard` and footer spacing drift, `.webm` backgrounds disappear in `LiveSlideStrip` (showing only a blank `<Film>` icon), and the `Diagnóstico & Sobre o Cordis` footer lacks standardized icons and ships an `Inspecionar` button that silently does nothing in Windows release builds.

## What Changes

- **TopBar responsive collision (`responsivity-breaking.png`)**: Fix `OperatorTopBar` grid/column sizing so column 3 (`TopBarElapsedClock`, `TopBarMonitorButton`, `TopBarStageStatusButtons`, `TopBarToolsMenu`, `WindowControls`) never overflows leftward into `TopBarSearchCenter` at `1024px+` (add `min-w-0`, responsive hiding/compacting of secondary labels/pills, and strict overflow containment).
- **Song drag-and-drop into Roteiro**: Fix HTML5 drag-and-drop from `SongSearchList` (`LETRAS` tab) into `LiturgyRoteiroTab`: stop `useLeftColumnTabs.ts` from unmounting the active HTML5 drag source node when auto-switching tabs after 350ms, align `dropEffect` handling, clarify separation from `motion/react` `Reorder` pointer-event drags, and add real drag-and-drop unit/E2E coverage.
- **`MediaThumbCard` grid sizing & spacing regression**: Align `MediaThumbCard` row height with `FolderCard` inside `MediaVirtualizedRows` (resolve the 8px `pt-2` ear-tab mismatch: `82px` vs `90px`), restore footer stem/extension spacing, and verify unified grid consistency across images, videos, and folders.
- **`.webm` / video thumbnails in `LiveSlideStrip` (and preview consistency)**: Replace the hardcoded `<Film>` icon in `LiveSlideThumbCard.tsx` (lines 50–56) for `background.type === 'video'` with `extractMediaIdFromSrc` + `getMediaThumbUrl` + client video thumbnail fallback (`useVideoThumbnailFallback`), and ensure `POST /api/shader-studio/save-webm` (or daemon media scan) / `GET /api/media/thumb/:id` safely handle short or metadata-sparse `.webm` files where `-ss 1` fails. Apply the same fallback helper to `SlidePreviewCard` and `SongBackgroundCarousel` (or coordinate with `bundle-webgl-backgrounds-dev-exporter`).
- **Diagnostics modal standardization & Windows `Inspecionar` fix (`no-icons-or-btn.png`)**:
  - Standardize footer actions in `DiagnosticsModal.tsx` with explicit icons matching the rest of Cordis (`FolderOpen` for `Abrir pasta de logs`, `Terminal`/`Bug` or `PanelBottomOpen` for `Inspecionar`, `Copy` via `CopyButton`).
  - Fix the silent no-op: `apps/ui/src-tauri/src/lib.rs:open_devtools` compiles to `Ok(())` without Cargo feature `devtools`, and `DiagnosticsModal.tsx:135` swallows errors with `.catch(() => {})`. Explicitly either hide/gate `Inspecionar` when devtools are unavailable or enable a documented opt-in debug/diagnostic flag, and surface real errors to the user via toast/inline message instead of silent `.catch(() => {})`.
  - Split `DiagnosticsModal.tsx` (212 lines) and `TopBarToolSlots.tsx` (220 lines) / `useLiturgyController.ts` (219 lines) where touched to respect the 200-line UI cap.

## Capabilities

### New Capabilities
- `operator-topbar-layout`: Collision-free responsive layout for `OperatorTopBar` down to minimum supported desktop width (`1024px`).
- `liturgy-song-drag-and-drop`: Reliable drag-and-drop from the `Letras` song list into the `Roteiro` across tab switching without unmounting the active drag source.
- `media-and-slide-thumbnails`: Consistent card dimensions across folders and media in unified grids plus video/WebM poster thumbnails across `LiveSlideStrip` and preview cards.
- `desktop-diagnostics-actions`: Standardized icon-labeled diagnostics footer actions with explicit error feedback and accurate release-build availability for DevTools inspection.

### Modified Capabilities
<!-- None — no existing specs under openspec/specs/. -->

## Impact

- **UI**: `slices/navigation/ui/components/OperatorTopBar.tsx`, `TopBarElapsedClock.tsx`, `TopBarStageStatusButtons.tsx`, `TopBarToolSlots.tsx`, `LiveSlideThumbCard.tsx`, `DiagnosticsModal.tsx`, `apps/ui/src/components/ui/media-thumb-card.tsx`, `apps/ui/src/components/ui/folder-card.tsx`, `slices/media/ui/components/MediaVirtualizedRows.tsx`, `slices/liturgy/ui/hooks/useLeftColumnTabs.ts`, `useLiturgyController.ts`, `slices/liturgy/ui/components/LiturgyRoteiroTab.tsx`, `slices/songs/ui/components/SongSearchList.tsx`.
- **Daemon / Tauri**: `slices/media/daemon/routes/media-stream-handlers.ts`, `apps/ui/src-tauri/src/lib.rs`, `apps/ui/src-tauri/Cargo.toml`, `.github/workflows/release-desktop.yml`.
- **Tests**: New unit tests for `LiveSlideThumbCard` video thumbnail, `MediaThumbCard`/`FolderCard` height alignment, `useLeftColumnTabs` drag preservation, `DiagnosticsModal` error surfacing, and Playwright narrow-viewport (`1024×720`) + song-to-roteiro DnD E2E checks.
