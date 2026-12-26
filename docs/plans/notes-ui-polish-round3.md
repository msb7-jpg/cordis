# Plan: Round-3 UI Polish, Recoverable Trash, Motion Overhaul & Radix Select

> Consolidated execution plan derived from the new backlog items in [`docs/notes/notes.md`](../notes/notes.md), the motion principles in [`no-janky-animations.md`](no-janky-animations.md), and user-approved decisions.

---

## Approved Decisions

1. **Shadcn Select (`radix-ui`):** Approved adding the `radix-ui` dependency. Rewrite `apps/ui/src/components/ui/select.tsx` in the official shadcn `new-york` style with `motion/react` open animation and glassmorphism styling.
2. **Scope of larger features:**
   - **Slide transitions:** Spec only (`docs/plans/slide-transitions.md`), no code in this round.
   - **Smart song splitting (`1x`/`2x` repeats):** Spec only (`docs/plans/song-auto-split.md`), no code in this round.
   - All UI polish, motion, layout, and Trash bug fixes are implemented now.
3. **Projector lateral margin:** Remove the `max-w-6xl` clamp from live projector text (`ForegroundTextDisplay`) and lower default `safeAreaMarginPercent` from `6` to `3` (remains configurable per theme).

---

## Backlog Item Audit, Root Causes & Fixes

| # | Backlog Item (`docs/notes/notes.md`) | Root Cause | Fix | Phase |
|---|---|---|---|---|
| 1 | Deleted video doesn't appear in **Lixeira** (`lixeira-empty.png`) + E2E for all media types | `TrashRepository.recordDeletedMedia` is never called by production code. `MediaRepository.deleteMediaItem`, `deleteMediaItems`, and `deleteFolder` call `unlinkSync`/`rmSync` directly. | Inject shared `TrashRepository` into `ApiContext` (`apps/daemon/src/index.ts`), remove per-router cache in `trash-router.ts`, record backups before deleting media/decks/flows, rescan/invalidate media on restore, add unit + `e2e/media-trash.e2e.ts` tests for `IMAGE`, `VIDEO`, `AUDIO`. | Phase 1 |
| 2 | Dialog open animations don't feel smooth; apply `no-janky-animations.md` globally | `Modal` animates `backdrop-blur-xs` on full-screen backdrop (expensive in WebView), uses symmetric enter/exit timing, and lacks `will-change-transform` and `scrollbar-gutter: stable`. | Add `STUDIO_EASE_IN`, `overlayIn` (`240ms`), `overlayOut` (`150ms`); remove backdrop blur from modal backdrop; add `will-change-transform` to dialog; add `AnimatedHeight` (`ResizeObserver` in `hooks/`) and `height="content"` variant; add `scrollbar-gutter: stable` to scrollable `ModalBody`. | Phase 2 |
| 3 | Excess blank space in dialogs (`dialog-weird-height.png`, `other-broken-modals.png`) | Utility/tabbed modals use rigid `fixed-md`/`fixed-lg` heights instead of fitting content; workspace modals (`SongImporterModal`) don't stretch the lyrics textarea/preview to fill fixed height. | Utility/tabbed modals (`Trash`, `CLI`, `Stage`, etc.) use `align="top"` + `height="content"` + `AnimatedHeight`. Workspace modals keep fixed height and flex-fill content (`flex-1 min-h-0` textarea and `h-full` preview column). | Phase 3 |
| 4 | **StageControlModal** (`Palco`, `Cronômetro`, `Alertas`): unorganized, blank space, shaking on tab switch | Centered modal + differing tab heights + inconsistent button positions + scrollbar appearing/disappearing. | Top-aligned `height="content"` + `AnimatedHeight` + `scrollbar-gutter: stable`; unified `StageTabLayout` with consistent form stack spacing and pinned bottom-right primary action row across all 3 tabs. | Phase 3 |
| 5 | **Importar do Holyrics** modal doesn't appear animated | Step transitions inside `HolyricsImportModal` swap without `PresencePanel`. | Wrap active step body in `PresencePanel` (`mode="enter-only"`, `direction="up"`). | Phase 3 |
| 6 | Replace native dropdown/`select` with shadcn Select + open animation | `apps/ui/src/components/ui/select.tsx` wraps a raw `<select>`. | Install `radix-ui`; rewrite `select.tsx` using Radix Select primitives + `motion/react` open animation + glass content; migrate all usages (zero native shims); map empty-string options to typed sentinel constants; update unit/E2E tests. | Phase 4 |
| 7 | **Ferramentas** & other menus translucent glassmorphism (`ferramentas-menu.png`) | `PopoverMenu` and `ContextMenu` use opaque `bg-canvas`. | Switch to static `bg-canvas/75 backdrop-blur-md border-border/60` (blur is never animated; only opacity/transform animate). Verify WCAG contrast via axe. | Phase 4 |
| 8 | CLI **Copiar prompt** feedback & layout shift (`layout-shift-on-select-btn.png`) + active toggle color | Button label swaps `"Copiar prompt"` → `"Copiado"` causing width change and description text reflow; neutral color gives weak feedback; power/switch active states are muted. | Use `variant="positive"` + `Check` icon for `1.5s`; lock width (`shrink-0 whitespace-nowrap` + stacked invisible grid labels) so zero reflow occurs; use `variant="positive"` for active CLI power button and accent color for checked `Switch`. | Phase 4 |
| 9 | Image preview modal disproportionate (`weird-image-preview.png`) | Uses full `Modal` (`xl`/`fixed-lg`) with header, footer, padding, and borders around a square image. | Add borderless fullscreen `Lightbox` primitive (dark scrim without blur, floating top-right close button, caption, bottom-right `"Projetar no Telão"` accent button, Esc/backdrop close) for `IMAGE`/`VIDEO`; keep compact `Modal` for `AUDIO`. | Phase 5 |
| 10 | Media tabs (`VÍDEOS`, `IMAGENS`, `ÁUDIO`) jarring transition | Reusing `MediaGridPanel` without `key` triggers uncached query reload → skeleton flash → abrupt swap; thumbnails pop in instantly with no fade. (Documented after inspection in Phase 5.) | Prefetch all 3 media catalogs (`IMAGE`, `VIDEO`, `AUDIO`) on liturgy mount; wrap/key panel by `filterType` inside `PresencePanel mode="enter-only"`; fade thumbnails `opacity 0 → 1` over `160ms` via `data-loaded`; align skeleton geometry with real card geometry. | Phase 5 |
| 11 | Roteiro reorder drag animation (`drag-items` vibe) | HTML5 DnD swaps rows instantaneously without layout interpolation. | Keep HTML5 DnD (required for OS file drops & library drops); wrap rows in `LayoutList`/`LayoutItem` (`m.div layout="position"` with `tabSpring`); elevate/scale dragged card (`1.02`). | Phase 6 |
| 12 | Automation flow side panel (`directional-drawer` vibe) | `AutomationNodeInspector` mounts abruptly inside canvas layout. | Add non-modal `SideDrawer` primitive (right-edge slide `x: 100% → 0` with `overlayIn`/`overlayOut`, `AnimatePresence`, Esc to close, no backdrop blur) and render `AutomationNodeInspector` inside it. | Phase 6 |
| 13 | Projector lateral margin too wide | `ForegroundTextDisplay` caps width with `max-w-6xl`, compounded by default `safeAreaMarginPercent: 6`. | Remove `max-w-6xl` (check `SongCoverDisplay` and sibling containers too); lower default `safeAreaMarginPercent` from `6` to `3` in `projector-contracts.ts` (persisted themes preserved). | Phase 6 |
| 14 | Slide transitions selector & types | Not implemented yet. | Spec only: [`docs/plans/slide-transitions.md`](slide-transitions.md). | Phase 0 |
| 15 | Smart song splitting & `1x`/`2x` repeats | Not implemented yet; needs practical examples. | Spec only: [`docs/plans/song-auto-split.md`](song-auto-split.md). | Phase 0 |

---

## Verification Gate

- Every phase exits `0` on `make check` (`tsc --noEmit`, `biome format`, `eslint`, `fallow`, `bun test`).
- Final phase passes `make test-e2e` (including new `e2e/media-trash.e2e.ts` and updated Radix Select interactions + WCAG 2.1 A/AA axe checks).
- Live visual verification of modals (Song Editor, Trash, CLI, Stage, Holyrics Import), Lightbox preview, translucent menus, CLI copy button, and media tab switches.
