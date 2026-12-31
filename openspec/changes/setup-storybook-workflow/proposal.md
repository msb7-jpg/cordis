# Proposal

## Why

Storybook 11.1.2 is initialized at the repo root (`package.json`, `.storybook/`, `vitest.config.ts`, `stories/`), but it still renders generic starter examples with no Cordis CSS, fonts, theme tokens, `MotionProvider`, or real component stories—so `bunx storybook tools docs list` only returns `Button`/`Header`/`Page`. Finishing setup unlocks fast CLI-based component reuse (`bunx storybook tools docs list` / `docs show --id <id>`, no MCP) while establishing clear rules so story-less internal components and helpers are never missed by agents.

## What Changes

- Configure **`.storybook/main.ts`** for the Cordis monorepo:
  - Replace the default `../stories/**/*.stories.*` glob with real Cordis UI stories (`../apps/ui/src/components/ui/**/*.stories.@(ts|tsx)` and `../slices/*/ui/**/*.stories.@(ts|tsx)`), plus `viteFinal` providing Tailwind CSS v4 (`@tailwindcss/vite`), `@preact/signals-react-transform`, and path aliases (`@cordis/core`, `@slices`, `@ui`) matching `tsconfig.json`.
  - Keep `features.componentsManifest` enabled explicitly (`true`, the React-Vite default in Storybook 11) so CSF/MDX stories populate `bunx storybook tools docs list` and `docs show`.
- Configure **`.storybook/preview.tsx`** with real Cordis runtime context:
  - Load `@fontsource-variable/geist`, `@fontsource-variable/geist-mono`, and `../apps/ui/src/index.css`.
  - Wrap stories with `QueryClientProvider` (lightweight test client) and `MotionProvider` (Obsidian Smoke dark canvas `#0f0f12`), plus one `CssCheck` smoke assertion verifying computed Tailwind token styles.
- Configure **ESLint & tooling compatibility** (`eslint.config.js`):
  - Add a `storiesOverrideConfig` for `**/*.stories.tsx` (relaxing `component-exports/only-component-and-props`, `jsdoc/require-jsdoc`, `max-lines`, and `no-restricted-imports` for `storybook/test` so `make check` exits `0` with colocated CSF Factory stories).
- Add **initial colocated `*.stories.tsx` files** (up to 10 high-reuse primitives from `apps/ui/src/components/ui/`, e.g. `button`, `badge`, `card`, `input`, `modal`, `segmented-control`, `switch`, `copy-button`, `stateful-button`, `media-thumb-card`), with smoke `play` functions where interactive, and delete the `stories/` init examples after batch Vitest passes.
- Document and enforce the **Hybrid Discovery & Promotion Rule** (closing the story-less component/helper gap honestly):
  - Clarify that Storybook 11's `componentsManifest` only indexes **CSF (`*.stories.*`) and MDX files**—it does **not** scan story-less `.tsx` files.
  - Pair Storybook CLI (`bunx storybook tools docs list` / `docs show --id <id>`) with `rg` codebase search for non-story helpers, hooks, and slice-local components.
  - Establish the promotion rule: single-use slice components stay colocated without a story; placing or promoting a component into `apps/ui/src/components/ui/` (or sharing across 2+ slices) requires a colocated `*.stories.tsx` file to register it in `docs list`. Dev-only or anti-pattern stories use `tags: ['!manifest']`.
- Clean up redundant **auto-installed Storybook skills & `npx` drift**:
  - Replace `npx storybook` with `bunx storybook` in `AGENTS.md` (removing `<!-- BEGIN:storybook-skills -->` markers if customizing so upgrades don't overwrite `bunx`).
  - Delete `storybook-setup` and `storybook-upgrade` from `.agents/skills/` once setup passes (and note follow-up option to fold the 4 tiny CLI wrappers into rules in `agent-context-and-recurring-issues-docs`).

## Capabilities

### New Capabilities
- `storybook-component-catalog`: Working Storybook 11 React-Vite setup with Cordis design tokens, `MotionProvider`, monorepo aliases, ESLint/Vitest integration, curated starter stories for shared UI primitives, and CLI-based docs discovery (`bunx storybook tools docs list` / `docs show`, no MCP).
- `shared-component-promotion`: Hybrid component/helper discovery and promotion policy guaranteeing story-less internal components and helpers remain discoverable via codebase search while promoted/shared UI components register themselves via colocated stories.

### Modified Capabilities
<!-- None — no existing specs under openspec/specs/. -->

## Impact

- **Storybook config**: `.storybook/main.ts`, `.storybook/preview.tsx`, `vitest.config.ts` (if path/alias tweaks are needed).
- **Starter stories & cleanup**: New colocated `apps/ui/src/components/ui/*.stories.tsx` (up to 10 core primitives); remove `stories/` init examples once Vitest passes.
- **Lint/agent context**: `eslint.config.js` (`storiesOverrideConfig`), `AGENTS.md` (`bunx` + hybrid discovery note), `.agents/skills/{storybook-setup,storybook-upgrade}/` removed after setup.
- **Unblocks**: `agent-context-and-recurring-issues-docs` (real `docs list` index) and `bundle-webgl-backgrounds-dev-exporter` (ready `.storybook/preview.tsx` + `viteFinal` for dev-only WebGL preview stories).
- **No runtime app changes**: `apps/ui` production builds, `apps/daemon`, and `apps/broadcast` remain untouched.
