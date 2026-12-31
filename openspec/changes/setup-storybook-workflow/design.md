# Design

## Context

See `proposal.md`. Current verified repository state:
- Storybook `11.1.2` is installed at root `package.json` with `@storybook/react-vite`, `@storybook/addon-vitest`, `@storybook/addon-a11y`, `@storybook/addon-docs`, `@chromatic-com/storybook`, `eslint-plugin-storybook`, and `vitest` + `@vitest/browser-playwright`.
- `.storybook/main.ts` still points to `../stories/**/*.stories.*` with no `viteFinal` aliases or plugins (`@tailwindcss/vite`, `@preact/signals-react-transform`).
- `.storybook/preview.tsx` has only `addonA11y()` and `addonDocs()` — no `apps/ui/src/index.css`, Geist fonts, `MotionProvider`, or `QueryClientProvider`.
- `apps/ui/src/components/ui/` contains ~40 shared primitives (already ignored by `.fallowrc.json`), with zero stories yet.
- `eslint.config.js` already spreads `storybook.configs['flat/recommended']`, but `testsOverrideConfig` does not yet match `**/*.stories.tsx` — so `component-exports/only-component-and-props`, `jsdoc/require-jsdoc`, `max-lines`, and `no-restricted-imports` would flag CSF Factory story files inside `apps/ui/src/components/ui/**` or `slices/*/ui/**`.
- `AGENTS.md` has an auto-generated `<!-- BEGIN:storybook-skills -->` block using `npx storybook`, conflicting with `GEMINI.md`'s hard ban on `npm`/`npx`.
- **Important fact check on `experimentalComponentsManifest` / `componentsManifest`**: In Storybook 11.1.2 (`@storybook/react-vite`), `features.componentsManifest` (the stabilized replacement for `experimentalComponentsManifest`) is **enabled by default**, and it extracts component props/JSDoc/usage from **CSF (`*.stories.*`) and MDX files** — it does **not** automatically scan story-less `.tsx` files on disk.

## Goals / Non-Goals

**Goals:**
- Make Storybook 11 render real Cordis UI primitives accurately (Obsidian Smoke tokens, Geist fonts, `MotionProvider`, `QueryClientProvider`) and pass `bunx vitest --project storybook run` + `make check`.
- Expose a clean, real `bunx storybook tools docs list` catalog (no MCP, no starter `stories/` boilerplate).
- Honestly close the story-less helper/component gap through hybrid discovery + the promotion/registration rule rather than relying on a false assumption about manifest scanning.
- Keep `AGENTS.md` aligned with `bunx` and remove redundant one-time Storybook skills after setup.

**Non-Goals:**
- Writing stories for all ~40 primitives in one pass — start with up to 10 highest-reuse primitives per `bunx storybook skills setup` guidance; remaining primitives get stories organically when touched or promoted.
- Configuring `vite-plugin-glsl` or adding WebGL shader stories — that stays scoped to `bundle-webgl-backgrounds-dev-exporter`.
- Using Storybook MCP server — CLI (`bunx storybook tools ...`) is the sole integration.
- Editing `apps/ui`, `apps/daemon`, or `apps/broadcast` runtime code.

## Decisions

1. **Closing the story-less component/helper gap honestly (3-part strategy)**:
   - Because Storybook 11's `componentsManifest` **only indexes CSF/MDX files** (not arbitrary story-less `.tsx` files), we cannot rely on Storybook alone to find un-storied helpers or internal slice components.
   - **Part A — Manifest enabled for storied components:** Set `features: { componentsManifest: true }` explicitly in `.storybook/main.ts` so `docs list`/`docs show` always expose typed props, JSDoc, and usage examples for every registered story; exclude dev-only or anti-pattern stories with `tags: ['!manifest']`.
   - **Part B — Hybrid discovery (CLI supplements, never replaces, `rg`):** `AGENTS.md` directs agents to run `bunx storybook tools docs list` / `docs show --id <id>` first for shared UI primitives, **and** keep running `rg` across `apps/ui/src/components/ui/`, `slices/*/ui/`, and `@reactuses/core` for non-story helpers, hooks, and slice-local components.
   - **Part C — Promotion/registration rule:** Single-use internal slice components stay colocated without a story (found via `rg` while editing that slice). The moment a component is added to or promoted into `apps/ui/src/components/ui/` (or reused across 2+ slices), it gets a colocated `*.stories.tsx` file as its registration step in `docs list`.

2. **`.storybook/main.ts` uses `viteFinal` mirroring `apps/ui/vite.config.ts` (without `vite-plugin-glsl`)**:
   - *Rationale*: Root has no `vite.config.ts`, so Storybook's Vite builder needs `@tailwindcss/vite`, `@vitejs/plugin-react` with `babel.plugins: [['module:@preact/signals-react-transform']]`, and aliases (`@cordis/core`, `@slices`, `@ui`) pointing to the monorepo paths. Keeping `vite-plugin-glsl` out here leaves `bundle-webgl-backgrounds-dev-exporter` free to add it cleanly only when needed.
   - *Alternative considered*: Re-exporting `apps/ui/vite.config.ts` directly inside `.storybook/main.ts`. Rejected because it pulls in `define: { __APP_VERSION__ }`, dev server proxy config, and currently `vite-plugin-glsl` (which is being removed from `apps/ui`).

3. **Minimal shared `.storybook/preview.tsx` (no MSW or MockDate unless needed)**:
   - Import `@fontsource-variable/geist`, `@fontsource-variable/geist-mono`, and `../apps/ui/src/index.css`.
   - Keep `addonA11y()` and `addonDocs()`.
   - Decorate with a dark Obsidian Smoke canvas container (`bg-canvas text-foreground antialiased`), a fresh `QueryClientProvider` (with `retry: false` so stories fail fast instead of hanging), and `MotionProvider` (`reduceMotion={false}`).
   - Omit MSW and MockDate (no starter UI primitive fetches network APIs or depends on wall-clock time).

4. **Dedicated `storiesOverrideConfig` in `eslint.config.js`**:
   - Match `['**/*.stories.ts', '**/*.stories.tsx']` with rules tailored for CSF Factories: disable `component-exports/only-component-and-props` (stories export `meta.story(...)` values, not React components), `jsdoc/require-jsdoc` / `tsdoc/syntax`, `max-lines`, `id-length`, `no-restricted-imports` (for `storybook/test`), and `shadcn/*`/`ui-primitives/*` where story wrappers arrange layout/demo harnesses. Keep all strict lint rules intact on real component source files.

5. **Select up to 10 high-reuse primitives for starter stories (CSF Factories)**:
   - `button.tsx`, `badge.tsx`, `card.tsx`, `input.tsx`, `modal.tsx`, `segmented-control.tsx`, `switch.tsx`, `copy-button.tsx`, `stateful-button.tsx`, `media-thumb-card.tsx` (all colocated under `apps/ui/src/components/ui/*.stories.tsx`).
   - Include `tags: ['ai-generated', 'needs-work']` while writing, run **all** stories in one batch (`bunx vitest --project storybook run`), fix shared preview issues first, then strip `'needs-work'` from passing files.
   - Include **exactly one `CssCheck` story** asserting a computed style value derived from Cordis tokens (e.g. `Geist Variable` font family / `#0f0f12` canvas or `#f4f4f5` primary surface).
   - Delete `stories/` init examples only after batch verification succeeds.

6. **Prune redundant skills & fix `npx` → `bunx` immediately after verification**:
   - Delete `.agents/skills/storybook-setup/` and `.agents/skills/storybook-upgrade/`.
   - Rewrite `AGENTS.md`'s Storybook block to use `bunx storybook` and document the Hybrid Discovery & Promotion Rule (remove `<!-- BEGIN:storybook-skills -->` markers so upgrades don't revert it). Keep `component-docs`, `write-stories`, `test-stories`, `ui-review` untouched for now or let `agent-context-and-recurring-issues-docs` decide whether to fold them into rules.

## Risks / Trade-offs

- **[Risk]** Storybook Vite plugin conflict when `@tailwindcss/vite` or `@vitejs/plugin-react` is loaded twice inside `viteFinal` → **Mitigation**: Inspect existing `config.plugins` in `viteFinal` and only push missing plugins (or configure cleanly after running `bunx vitest --project storybook run` once).
- **[Risk]** `tsconfig.json` `include` currently covers `apps/*/src/**/*`, so `*.stories.tsx` in `apps/ui/src/components/ui/` will be typechecked by `bun x tsc --noEmit` — `.storybook/preview.tsx` imports need valid types → **Mitigation**: Verify `bun run typecheck` passes directly alongside `vitest` batch run; add `storybook` imports strictly via CSF Factories (`definePreview` / `preview.meta` / `meta.story`).
- **[Risk]** `vitest` browser mode needs Playwright Chromium binaries available locally → **Mitigation**: Reuse Playwright browser already installed for `test:e2e`; surface any missing binary clearly during apply rather than adding dependencies.
- **[Risk]** False confidence that `docs list` discovers everything → **Mitigation**: Explicitly document in `AGENTS.md` that `componentsManifest` covers storied CSF/MDX components only, paired with mandatory `rg` fallback and the promotion rule.
