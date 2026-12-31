# Component Reusability & Storybook Coverage Report

**Date:** 2026-12-31
**Scope:** `apps/ui/src/components/ui/**` and `slices/*/ui/components/**`

## Summary

| Category | Count | Notes |
| --- | --- | --- |
| UI primitive stories (`apps/ui/src/components/ui/**`) | 36 | Core controls, inputs, surfaces, overlays, and motion primitives |
| Slice component stories (`slices/*/ui/components/**`) | 22 | Pure or lightly coupled reusable components across 7 slices |
| **Total story files created** | **58** | Co-located `*.stories.tsx`, strictly typed with `tsc --noEmit` |
| Coupled slice components (static scan) | 25 | Direct context, query, store, or controller dependencies |

---

## 1. Slice Components Blocked by Coupling (Refactor Candidates)

These 25 components currently cannot render standalone in Storybook without mocking providers, queries, external stores, or controllers. Splitting each into a **thin connected wrapper** + a **pure presentational view** unlocks both reuse and isolated stories.

### A. Tightly Coupled to Slice Contexts
- `slices/media/ui/components/MediaGridCard.tsx` (`useMediaGridContext`)
  - **Issue:** Pulls drag handlers, selection state, and live/frozen status from `MediaGridContext`.
  - **Refactor:** Extract a pure `MediaThumbCard`-backed `MediaGridCardView` accepting explicit display props (`title`, `ext`, `thumbUrl`, `kind`, `isSelected`, `isLive`, `isFrozen`) and callbacks. Already a great candidate to share with `PptxDeckRow`.
- `slices/bible/ui/components/BibleStudioFooter.tsx` (`useBibleStudioContext`)
- `slices/bible/ui/components/BibleStudioReadingPane.tsx` (`useBibleStudioContext`)
- `slices/bible/ui/components/BibleThreeClickNavigator.tsx` (`useBibleStudioContext`)
- `slices/liturgy/ui/components/LiturgyLettersTab.tsx` (`useLiturgyTabContext`)
- `slices/liturgy/ui/components/LiturgyScheduleTabContent.tsx` (`useLiturgyTabContext`)
  - **Refactor pattern:** Keep context consumption in the tab/studio container, and pass explicit `state` + `actions` command objects into pure `*View` components.

### B. Tightly Coupled to TanStack Query Hooks / Settings Hook
- `slices/bible/ui/components/BibleDownloadModal.tsx`
- `slices/bible/ui/components/BibleVerseGrid.tsx`
- `slices/media/ui/components/MediaPreviewModal.tsx`
- `slices/navigation/ui/components/CliAccessModal.tsx`
- `slices/navigation/ui/components/DiagnosticsModal.tsx`
- `slices/navigation/ui/components/ThemeTypographyFields.tsx`
- `slices/navigation/ui/components/TopBarToolSlots.tsx`
- `slices/remote/ui/components/OperatorRemoteSecondaryTabs.tsx`
- `slices/songs/ui/components/SongHistoryModal.tsx`
- `slices/trash/ui/components/TrashModal.tsx`
  - **Refactor pattern:** Pass loaded data (`items`, `isLoading`, `error`, `onRetry`) as props into pure modal/section bodies so loading, empty, error, and populated states can all be previewed in Storybook without mocking HTTP/Ky endpoints.

### C. Tightly Coupled to External Stores (`wsStore`, `mediaPlaybackStore`, `useFrozenSnapshot`)
- `slices/media/ui/components/MediaGridPanel.tsx`
- `slices/media/ui/components/UnifiedMediaPlayerPanel.tsx`
- `slices/pptx/ui/components/PptxDeckRow.tsx` (imports `useFrozenSnapshot` directly)
- `slices/liturgy/ui/components/LiturgyItemCard.tsx` (imports `useFrozenSnapshot` directly)
- `slices/songs/ui/components/SongStanzaGrid.tsx` (imports `useFrozenSnapshot` directly)
  - **Refactor pattern:** Accept `isFrozen?: boolean` directly on card/row components instead of calling `useFrozenSnapshot()` inside leaf cards. This eliminates redundant store subscriptions per row and makes cards 100% pure.

### D. Tightly Coupled to Slice Controllers
- `slices/bible/ui/components/BibleStudioModal.tsx`
- `slices/holyrics-import/ui/components/HolyricsImportModal.tsx`
- `slices/liturgy/ui/components/LiturgyScheduleColumn.tsx`
- `slices/navigation/ui/components/SettingsModal.tsx`
- `slices/pptx/ui/components/PptxFilesPanel.tsx`
- `slices/shader-studio/ui/components/ShaderStudioModal.tsx`
- `slices/songs/ui/components/SongImporterModal.tsx`

### E. Runtime-Gated Chrome Components
- `slices/navigation/ui/components/WindowControls.tsx`
  - **Issue:** Returns `null` whenever `useWindowControls().isTauri` is `false` (i.e., in browsers and Storybook).
  - **Refactor:** Extract `WindowControlsView` accepting `{ isMaximized, onMinimize, onToggleMaximize, onClose }` so desktop titlebar buttons can be visually audited in Storybook and reused in mockups.

---

## 2. Duplicated Patterns That Should Reuse Design-System Primitives

1. **Thumbnail Card Shell (`MediaThumbCard`):**
   - `slices/pptx/ui/components/PptxDeckRow.tsx` manually builds a `Card` + `Surface` + `img` + overlay footer instead of reusing `apps/ui/src/components/ui/media-thumb-card.tsx` (`MediaThumbCard`).
   - Refactoring `PptxDeckRow` onto `MediaThumbCard` unifies aspect ratio, `topLeft`/`topRight` slots, and the `glass-card` footer bar across media items, PPTX decks, and shader presets.
2. **Status Views (Loading / Error / Empty):**
   - `slices/media/ui/components/MediaGridStatusView.tsx` and `slices/pptx/ui/components/PptxFilesStatusView.tsx` follow the exact same `mode: 'loading' | 'error' | 'empty'` structure with skeletons, `AlertCircle` retry block, and `EmptyState`.
   - **Opportunity:** Extract a generic `CollectionStatusView` (or `AsyncStateView`) in `apps/ui/src/components/ui/` that accepts `mode`, `skeleton`, `errorTitle`, `onRetry`, and `emptyProps`.
3. **Overlay / Ambient Frames:**
   - `BlackoutOverlay.tsx` requires an external `overlayRef` for imperative animation rather than a declarative `isBlackout` prop alone. Making `overlayRef` optional allows standalone previewing and reuse.

---

## 3. Recommended Refactoring Roadmap

1. **Quick wins (high reuse, low risk):**
   - Replace `useFrozenSnapshot()` calls inside `PptxDeckRow`, `LiturgyItemCard`, and `SongStanzaGrid` with an explicit `isFrozen?: boolean` prop.
   - Refactor `PptxDeckRow` to compose `MediaThumbCard`.
   - Extract `WindowControlsView` from `WindowControls`.
2. **Shared primitive extraction:**
   - Promote the shared loading/error/empty pattern from `MediaGridStatusView` + `PptxFilesStatusView` into a generic `AsyncStateView` primitive.
3. **Medium-term decoupling:**
   - Split `MediaGridCard` into `MediaGridCardView` (pure) + `MediaGridCard` (context adapter).
   - Extract pure `*Body` components from query-coupled modals (`DiagnosticsModal`, `CliAccessModal`, `TrashModal`, `SongHistoryModal`, `BibleDownloadModal`).
4. **Add stories as each refactor lands:**
   - Pair every newly pure `*View`/`*Body` component with a co-located `*.stories.tsx` covering `default`, `loading`, `empty`, `error`, and `active/frozen` states.
