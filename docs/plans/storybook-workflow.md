# Storybook Workflow & Reusability Audit

**Date:** 2026-12-31
**Status:** In Progress

## Goal

Establish a Storybook workflow for the Cordis monorepo covering:
1. All shared design-system primitives and motion primitives in `apps/ui/src/components/ui/**`.
2. Reusable, presentational (or lightly mocked) components across all vertical slices (`slices/*/ui/components/**`) — including media thumbnail previews, slide previews, cards, toolbars, indicators, badges, lightboxes, empty states, and flow nodes.
3. A documented reusability audit report (`docs/audits/component-reusability-report.md`) cataloguing components that are currently tightly coupled to controllers, contexts, queries, or WebSocket stores and could be refactored into reusable components with stories.

## Architecture & Integration

- **Framework:** Storybook (`@storybook/react-vite`) + `@storybook/addon-a11y`, sharing the Vite plugins and path aliases from `apps/ui/vite.config.ts` (`@cordis/core`, `@slices`, `@ui`, `@tailwindcss/vite`, `@preact/signals-react-transform`, `vite-plugin-glsl`).
- **Location:** `.storybook/` at the monorepo root (`main.ts`, `preview.tsx`, `preview-head.html` if needed), keeping co-located `*.stories.tsx` files alongside their components in `apps/ui/src/components/ui/` and `slices/*/ui/components/`.
- **Global Decorators (`preview.tsx`):**
  - Imports `@fontsource-variable/geist`, `@fontsource-variable/geist-mono`, and `apps/ui/src/index.css` (Slate Pro Studio `@theme` tokens).
  - Wraps stories in `MotionProvider`, `TooltipProvider`, and a fresh `QueryClientProvider` (with `retry: false`, `staleTime: Infinity`) so components with tooltips or query hooks render safely in isolation without needing the daemon.
  - Configures dark Slate Pro Studio canvas background (`#09090b` / `bg-canvas`).
  - Enables `a11y` addon with `test: 'todo'` so WCAG issues surface visually without blocking builds during incremental adoption.
- **Zero-Overlap Gate Integration:**
  - `tsconfig.json` strictly typechecks all `*.stories.tsx` files (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`).
  - `biome.json` formats all `*.stories.tsx` files (since they live in `apps/ui/src/**` and `slices/**`).
  - `eslint.config.js` adds a narrow `storiesOverrideConfig` for `**/*.stories.tsx` (matching `testsOverrideConfig`) so story exports (`meta`, `Default`, etc.), inline layout wrappers, and `jsdoc/require-jsdoc` don't conflict with component export rules, while keeping TypeScript strictness and `no-explicit-any` enabled.
  - `.fallowrc.json` ignores `**/*.stories.tsx` so Fallow does not flag Storybook named exports as dead code.
- **Scripts & Makefile:**
  - `bun run storybook` (`storybook dev -p 6006 --no-open`)
  - `bun run build-storybook` (`storybook build -o storybook-static`)
  - `make storybook` / `make storybook-build`
  - `.gitignore` ignores `storybook-static/`.

## Scope of Stories

### 1. Core UI Primitives (`apps/ui/src/components/ui/**`)
Every primitive with visual surface/interaction gets a co-located `*.stories.tsx`:
- Actions & Inputs: `button`, `stateful-button`, `copy-button`, `refresh-button`, `input`, `textarea`, `label`, `checkbox`, `switch`, `select`, `slider`, `color-input`, `file-input`, `segmented-control`
- Surfaces & Display: `badge`, `card`, `surface`, `kbd`, `skeleton`, `separator`, `empty-state`, `live-indicator`, `list-item`, `folder-card`, `media-thumb-card`, `aspect-fit-frame`, `marquee-selection-box`, `table`, `breadcrumb`, `icons`
- Overlays & Navigation: `modal`, `side-drawer`, `popover-menu`, `context-menu`, `tooltip`, `lightbox`, `sonner`, `scroll-area`, `resizable`
- Code/Config: `json-editor`
- Motion Primitives (`motion/`): `animated-height`, `presence-primitives`, `SlidingHighlight`, `layout-list`, `layout-grid-item`, `reorder-list`, `slide-transition-stage`, `tour-overlay`

### 2. Reusable Slice Components (`slices/*/ui/components/**`)
Audit all 13 slices and create stories for every component that accepts props directly (or needs only minimal pure providers/signals) and can be meaningfully rendered in isolation — including `MediaGridCard`, `FolderPreviewCard`, `MediaFolderBreadcrumbs`, `MediaGridStatusView`, `PlayerTransportControls`, `UnifiedPlayerEmptyState`, `LiveSlideThumbCard`, `SlidePreviewCard`, `BroadcastStylePreview`, `BlackoutOverlay`, `BlurredFillImage`, `CountdownOverlayDisplay`, `DualBibleColumns`, `ForegroundTextDisplay`, `FrostBorderOverlay`, `FrozenIndicatorIcon`, `PreviewAmbientGlow`, `SongCoverDisplay`, `ThemeTypographyPreview`, `TopBarElapsedClock`, `WindowControls`, `CliCommandRow`, `BibleShortcutHint`, `BibleSearchRangeCard`, `BibleBookGridSection`, `BibleVerseGridHeader`, `LiturgyItemCard`, `LiturgyColumnTabsBar`, `PptxDeckRow`, `PptxFilesStatusView`, `PptxFilesToolbar`, `TimerReadoutCard`, `TimerModeInput`, `StageHeader`, `LowerThirdOverlay`, `ActiveAlertQueueStack`, `AutomationNodeExecBadge`, `ConnectionFeedbackBanner`, `LumikitPageStepper`, `LumikitSceneIcon`, `TriggerNode`, `ActionNode`, `ConditionNode`, `SwitchNode`, `MergeNode`, `SongSearchList`, `SongStanzaGrid`, `AdjacentSlidePeekCard`, `SlideStageCarousel`, etc.

### 3. Reusability & Refactoring Report
Write `docs/audits/component-reusability-report.md` summarizing:
- Coverage metrics (primitives covered, slice components covered, deferred/coupled components).
- Specific components across slices that are tightly coupled to stores/queries/contexts and how refactoring them (e.g., extracting pure presentational `*View`/`*Card` subcomponents or injecting callbacks) unlocks reuse and stories.
- Duplicated UI patterns across slices that could be promoted to `apps/ui/src/components/ui/`.
- Concrete prioritized refactoring roadmap.

## Verification

- `bun run build-storybook` exits 0 with zero bundling errors.
- `make check` (`tsc --noEmit`, `biome format`, `eslint`, `fallow`, `bun test`) exits 0.
- Semantic commit with Conventional Commits after verification.
