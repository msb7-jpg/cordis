# Tasks

## 1. Map Old Implemented Notes & Publish `docs/RECURRING_ISSUES.md`

- [x] 1.1 Create `docs/RECURRING_ISSUES.md` mapping all 11 recurring root-cause categories from commit `54d4f34`, `docs/notes/` (markdown + PNG references), `docs/audits/*.md`, and the last 60 fix/perf/revert commits — clearly labeling each category as `[DOCUMENTED]`, `[PARTIAL]`, or `[UNDOCUMENTED]` and marking each rule `[ENFORCED: <gate>]` vs `[REVIEW / MANUAL]`
- [x] 1.2 Write concrete prevention checklists inside `docs/RECURRING_ISSUES.md` for the 4 undocumented categories (HTML5 DnD vs Pointer Events & drag-source unmount; Tauri release-only Cargo feature flags & silent `.catch(() => {})`; semantic component duplication, dead `strokeWidth={1.75}`, and `@reactuses/core` underuse; file/folder/trash/video-poster lifecycle invariants) and 3 partial gaps (equal-`1fr` fixed-bar `shrink-0` overflow at `1024px`, orphaned desktop↔mobile parity rules, bundle-bloat policy); verify every referenced file path exists

## 2. Reorganize Always-Loaded Context & Eliminate Drift

- [x] 2.1 Update `AGENTS.md` to add a concise **Pre-Change Reuse & Discovery Gate** (Reuse Index → Storybook **CLI only, not MCP** via `bunx storybook tools docs list` / `docs show --id <id>` → `rg` fallback across `apps/ui/src/components/ui/`, target/sibling slices, and `@reactuses/core` before creating any component/hook/helper), reconcile `npx storybook` → `bunx storybook` in the Storybook section (N/A on `main` — no `<!-- BEGIN:storybook-skills -->` block), and add a compact **Reuse Index** (key primitives like `CopyButton`, `StatefulButton`, `MediaThumbCard`, `AspectFitFrame`, `ProjectorScreen`, `useDebounce`/`useEventListener`/`useToggle`, canonical formatters, shared video-thumbnail helper); verify `AGENTS.md` stays concise and non-duplicative with `GEMINI.md`
- [x] 2.2 Reconcile the documented contradictions across `GEMINI.md`, `.agents/rules/frontend.md`, `docs/PATTERNS.md`, `docs/DESIGN.md`, and `.agents/prompts/README.md`, and trim redundant Storybook skills (N/A on `main` — none of the 6 wrapper skills were committed):
  - Sync `keybindings.json` JSONC vs strict JSON wording in `docs/PATTERNS.md`
  - Clarify `strokeWidth={1.5}` rule and note existing 70 dead `{1.75}` overrides dropped by `AdaptedIcon`
  - Reconcile `.agents/rules/frontend.md` broad `onSuccess` invalidation with `ui-motion-perf/SKILL.md` optimistic `onMutate` updates for rapid interactions
  - Link `docs/notes/remote-desktop-parity-rules.md` from `.agents/rules/frontend.md` and add `.agents/prompts/09-docs/01-human-writing.md` to `.agents/prompts/README.md`
  - Remove `storybook-setup` and `storybook-upgrade` from `.agents/skills/` after setup is complete, and evaluate collapsing `component-docs`, `write-stories`, `test-stories`, and `ui-review` CLI wrappers directly into `AGENTS.md` / `.agents/rules/frontend.md` to reduce indexed agent context
  - Verify zero contradictory statements remain (including `npx` vs `bunx`) via `rg` across `AGENTS.md`, `GEMINI.md`, `.agents/rules/`, `docs/PATTERNS.md`, and `docs/DESIGN.md`

## 3. Scope Follow-Up Mechanical Guardrails

- [x] 3.1 Add a short "Proposed Mechanical Checks" section at the bottom of `docs/RECURRING_ISSUES.md` covering ESLint/CI ideas for promise `.catch(() => {})`, dead `strokeWidth={1.75}`, raw `addEventListener` outside approved adapters, and currently oversized UI files (`TopBarToolSlots.tsx` 220, `DiagnosticsModal.tsx` 212, `LiturgyRoteiroTab.tsx` 202, `useLiturgyController.ts` 219, `useMarqueeSelection.ts` 231) — and note `openspec/config.yaml` optional project constraints; verify `make check` exits `0` (docs-only, zero runtime regressions)

## Workflow follow-up

- Complete or sequence the separate `setup-storybook-workflow` change first so `bunx storybook tools docs list` indexes real Cordis UI primitives and redundant setup/upgrade skills are safe to delete.
- Archive the change after documentation review passes.
- Create focused follow-up changes if you want automated ESLint rules for `.catch(() => {})` / `strokeWidth` / `addEventListener` cleanup.
