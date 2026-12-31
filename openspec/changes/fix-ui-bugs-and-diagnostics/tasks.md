# Tasks

## 1. Fix TopBar Timer Collision (`responsivity-breaking.png`)

- [x] 1.1 Update `slices/navigation/ui/components/OperatorTopBar.tsx` (adding `min-w-0` on `TopBarSearchCenter` and preventing `shrink-0` column 3 from overflowing leftward into column 2) and compact secondary controls at narrow widths (`1024px+`); trim `TopBarToolSlots.tsx` to `<= 200` lines if touched; verify no overlap with Playwright bounding-box checks at `1024×720`, `1152×720`, and `1280×720`

## 2. Fix Song Drag-and-Drop into Roteiro

- [x] 2.1 Update `slices/liturgy/ui/hooks/useLeftColumnTabs.ts`, `LiturgyColumnTabsBar.tsx`, and `useLiturgyController.ts` (bringing `useLiturgyController.ts` `<= 200` lines if modified) so dragging a song from `SongSearchList` over the `Roteiro` tab never unmounts the active HTML5 drag source mid-drag, allow direct drop onto the `Roteiro` tab button (switching after drop), and align `dropEffect` (`copy` for external song drops vs `move` for internal); verify existing `Reorder` pointer-event sorting still works
- [x] 2.2 Add unit tests covering drag preservation across `Roteiro` tab hover/drop and a Playwright E2E test dragging a song from `Letras` into `Roteiro`; verify with `bun test slices/liturgy` and `make test-e2e`

## 3. Fix `MediaThumbCard` Alignment & `.webm` Thumbnails in `LiveSlideStrip`

- [x] 3.1 Align `MediaThumbCard` and `FolderCard` row heights in `slices/media/ui/components/MediaVirtualizedRows.tsx` / `apps/ui/src/components/ui/media-thumb-card.tsx` (fixing the 8px `pt-2` ear-tab mismatch) and restore stem/extension spacing (removing unintended `gap-1`); add a unit test asserting matching outer alignment height
- [x] 3.2 Extract the reusable `<img>` + `onError` + `useVideoThumbnailFallback` pattern from `MediaGridCard.tsx` into a shared component/hook and use it in `slices/navigation/ui/components/LiveSlideThumbCard.tsx` (replacing hardcoded `<Film>` at lines 50–56) and `SlidePreviewCard.tsx`; add fallback `-ss 0` retry in `slices/media/daemon/routes/media-stream-handlers.ts` when `-ss 1` fails on short/sparse `.webm` clips; verify via unit tests (`bun test slices/media slices/navigation`)

## 4. Standardize Diagnostics Modal & Fix `Inspecionar` (`no-icons-or-btn.png`)

- [x] 4.1 Split `slices/navigation/ui/components/DiagnosticsModal.tsx` to `<= 200` lines, add standardized Lucide icons (`FolderOpen`, `Terminal`/`Bug`) to `Abrir pasta de logs` and `Inspecionar` matching `CopyButton` height/alignment, and replace silent `.catch(() => {})` (line 135) with explicit toast/inline error feedback + logger warning
- [x] 4.2 Add a Tauri availability command (`is_devtools_available`) in `apps/ui/src-tauri/src/lib.rs` (or enable documented opt-in build feature) so release builds without Cargo feature `devtools` disable/hide `Inspecionar` with an explicit explanation instead of acting as a silent `Ok(())` no-op; add unit tests for `DiagnosticsModal` error surfacing and unavailable DevTools state (`bun test slices/navigation`)

## 5. Final Verification & Docs

- [x] 5.1 Update `docs/DESIGN.md` (TopBar responsive rule) and `docs/FLOWS.md` if behavior changed, then verify `make check` and `make test-e2e` exit `0`

## Workflow follow-up

- Test the rebuilt Windows native installer/portable binary to confirm `Inspecionar` state and `LiveSlideStrip` `.webm` posters on real WebView2.
- Archive the change after implementation and review pass.
