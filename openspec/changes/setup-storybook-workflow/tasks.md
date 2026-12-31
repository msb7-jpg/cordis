# Tasks

## 1. Configure Storybook Runtime & Monorepo Integration

- [ ] 1.1 Update `.storybook/main.ts` to point `stories` at `../apps/ui/src/components/ui/**/*.stories.@(ts|tsx)` and `../slices/*/ui/**/*.stories.@(ts|tsx)`, set `features: { componentsManifest: true }`, and add `viteFinal` with `@tailwindcss/vite`, `@preact/signals-react-transform` (avoiding duplicate plugin registration), and monorepo aliases (`@cordis/core`, `@slices`, `@ui`) — without adding `vite-plugin-glsl`; verify `.storybook/main.ts` passes `bun run typecheck`
- [ ] 1.2 Edit `.storybook/preview.tsx` to import `@fontsource-variable/geist`, `@fontsource-variable/geist-mono`, and `../apps/ui/src/index.css`, keep `addonA11y()` and `addonDocs()`, and wrap stories with Obsidian Smoke dark canvas (`bg-canvas text-foreground antialiased`), a `QueryClientProvider` (`retry: false`), and `MotionProvider` (no MSW or MockDate); verify types pass via `bun run typecheck`
- [ ] 1.3 Add `storiesOverrideConfig` to `eslint.config.js` matching `['**/*.stories.ts', '**/*.stories.tsx']` (relaxing `component-exports/only-component-and-props`, `jsdoc/require-jsdoc`, `tsdoc/syntax`, `max-lines`, `id-length`, `no-restricted-imports`, and demo-wrapper `shadcn/*` / `ui-primitives/*` rules) while keeping strict rules intact on source files; verify `bun run lint` remains green

## 2. Write Starter Primitive Stories & Verify in Batch

- [ ] 2.1 Create up to 10 colocated CSF Factory story files under `apps/ui/src/components/ui/` (`button`, `badge`, `card`, `input`, `modal`, `segmented-control`, `switch`, `copy-button`, `stateful-button`, `media-thumb-card`), with `tags: ['ai-generated', 'needs-work']`, realistic Cordis props, smoke `play` functions only on interactive/non-trivial states, and **exactly one `CssCheck` story** asserting a concrete computed token style (e.g. `Geist Variable` font or Obsidian Smoke surface color); verify all files follow CSF Factory syntax (`preview.meta` / `meta.story`, no `title`, no `within(canvasElement)` for non-portals)
- [ ] 2.2 Run **all** new stories in one batch via `bunx vitest --project storybook run`; fix any shared setup issues in `.storybook/preview.tsx` or `.storybook/main.ts` first, re-run failing files individually until green, strip `'needs-work'` from every passing story file (leaving `tags: ['ai-generated']`), and verify `bun run typecheck` exits `0`
- [ ] 2.3 Delete the `stories/` init example directory (`Button`, `Header`, `Page`, `Configure.mdx`, CSS, assets) and verify `bunx storybook tools docs list` returns real Cordis UI primitives with zero `example-*` entries

## 3. Align Agent Workflow, Hybrid Discovery Rule & Cleanup

- [ ] 3.1 Update `AGENTS.md`'s Storybook section (removing `<!-- BEGIN:storybook-skills -->` markers) to replace `npx storybook` with `bunx storybook`, state that `componentsManifest` indexes CSF/MDX stories only (not story-less `.tsx` files), document the **Hybrid Discovery & Promotion Rule** (Storybook CLI supplements `rg`; internal single-use slice components may omit stories, promoted/shared components in `apps/ui/src/components/ui/` or 2+ slices add a colocated `*.stories.tsx`; dev-only/anti-pattern stories use `tags: ['!manifest']`); verify no `npx storybook` remains in `AGENTS.md`
- [ ] 3.2 Remove redundant one-time skills `.agents/skills/storybook-setup/` and `.agents/skills/storybook-upgrade/` and run `make check` to verify the entire monorepo (`tsc`, `biome`, `eslint`, `fallow`, `bun test`) exits `0`

## Workflow follow-up

- After this change passes and is archived, execute `agent-context-and-recurring-issues-docs` (which may also fold the remaining 4 tiny CLI-wrapper skills into rules) and `bundle-webgl-backgrounds-dev-exporter` (which adds dev-only `vite-plugin-glsl` + WebGL preview stories on top of this configured Storybook).
- Archive the change after review passes.
