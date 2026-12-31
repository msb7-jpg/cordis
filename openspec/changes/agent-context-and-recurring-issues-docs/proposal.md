# Proposal

## Why

Even with extensive documentation (`AGENTS.md`, `GEMINI.md`, `docs/DESIGN.md`, `docs/PATTERNS.md`, `.agents/rules/*`), agents repeatedly miss existing primitives, invent semantically duplicate components (`fallow` only catches literal line clones), barely use `@reactuses/core` (2 imports vs 32 manual `addEventListener` sites), and re-introduce bugs from old notes because critical lessons live in orphaned or on-demand docs while always-loaded context lacks a pre-change reuse gate. This change audits Antigravity's actual context loading, maps already-implemented old notes (`54d4f34`, `docs/notes/*.png`, last 60 fix/perf/revert commits, `docs/audits/*.md`) into a structured recurring-issues catalog, and reorganizes agent instructions so every Cordis prompt automatically enforces design rules and reuse discovery without repeating reminders in chat.

## What Changes

- **Context-Loading Audit & Slim Always-Loaded Rules**: Refactor `AGENTS.md` and `GEMINI.md` (the only files guaranteed in every session) to:
  - Add a mandatory **Pre-Change Discovery & Reuse Gate** (check the Reuse Index, query Storybook via **CLI only — never MCP** using `bunx storybook tools docs list` / `docs show --id <id>`, then fall back to `rg` across `apps/ui/src/components/ui/`, slice components/hooks, and `@reactuses/core` before creating any component, hook, helper, or formatter).
  - Embed a concise **Primitive, Hook & Helper Index** (so agents immediately see `CopyButton`, `StatefulButton`, `MediaThumbCard`, `AspectFitFrame`, `ProjectorScreen`, `useDebounce`, `useEventListener`, `useToggle`, canonical reference formatters, etc.).
  - Deduplicate repeated rules across `AGENTS.md`, `GEMINI.md`, `.agents/rules/frontend.md`, `docs/PATTERNS.md`, and `docs/DESIGN.md` so each rule has a single source of truth.
- **Reconcile Documented Contradictions & Dead Drift**:
  - Reconcile `strokeWidth={1.75}` (70 dead overrides across 36 files silently dropped by `AdaptedIcon`) vs `DESIGN.md`'s `1.5` rule.
  - Fix `docs/PATTERNS.md` listing `keybindings.json` as strict JSON when `GEMINI.md` declares JSONC (and sync after `debloat-settings-keymap-and-transitions`).
  - Reconcile `DESIGN.md` TopBar grid prescription vs `OperatorTopBar.tsx` overflow.
  - Reconcile `.agents/rules/frontend.md` broad `onSuccess` invalidation vs `ui-motion-perf/SKILL.md` / `DESIGN.md` optimistic `onMutate` & selector guidance.
  - Link orphaned `docs/notes/remote-desktop-parity-rules.md` from always-loaded frontend guidance (or move into `.agents/rules/frontend.md`).
  - Update `.agents/prompts/README.md` to include `09-docs/01-human-writing.md`.
  - Rewrite the auto-generated `npx storybook` commands inside `AGENTS.md`'s Storybook section to `bunx storybook` (aligning with `GEMINI.md`'s hard ban on `npm`/`npx`; remove the `<!-- BEGIN:storybook-skills -->` markers if customizing so upgrades don't revert it).
  - Prune redundant Storybook skills after the dedicated `setup-storybook-workflow` change finishes: remove `storybook-setup` (one-time setup) and `storybook-upgrade` (rare maintenance), and evaluate folding the remaining 4 tiny CLI-wrapper skills (`component-docs`, `write-stories`, `test-stories`, `ui-review`) directly into `AGENTS.md` / `.agents/rules/frontend.md` to avoid occupying agent context.
- **Map Old Implemented Notes & Document Undocumented Recurring Issues**:
  - Create a concise `docs/RECURRING_ISSUES.md` (referenced from `AGENTS.md` / `.agents/rules/`) cataloging all 11 recurring root-cause categories identified from commit `54d4f34`, `docs/notes/`, `docs/audits/`, and the last 60 fix/perf/revert commits — clearly marking which are already covered and **adding concrete prevention checklists for the 4 previously undocumented categories**:
    1. HTML5 DnD vs Pointer Events & mid-drag source node unmounting (`useLeftColumnTabs`, `isInternalCordisDrag`).
    2. Tauri release-only Cargo feature flags (`devtools`) & silent frontend `.catch(() => {})` calls.
    3. Semantic component duplication, dead props (`strokeWidth={1.75}`), and missed `@reactuses/core` reuse.
    4. File/folder/trash/video-poster lifecycle invariants (folder deletion reflow, PDF OS drop fidelity, trash recording, `.webm` poster fallback).
  - Close partial documentation gaps: equal-`1fr` fixed-bar `shrink-0` overflow (`1024px` check), bundle-size bloat policy (e.g. heavy deps like Monaco), and orphaned desktop↔mobile parity rules.
- **Evaluate Mechanical Enforcement Proposals**: Document targeted lint/CI checks (flagging promise `.catch(() => {})`, dead `strokeWidth={1.75}`, raw `addEventListener` outside approved store/DOM adapters, and 200-line cap drift in `TopBarToolSlots.tsx`, `DiagnosticsModal.tsx`, `LiturgyRoteiroTab.tsx`, `useLiturgyController.ts`, `useMarqueeSelection.ts`) as actionable tasks.

## Capabilities

### New Capabilities
<!-- None — pure documentation, context architecture, and developer workflow guidance. -->

### Modified Capabilities
<!-- None — pure documentation/tooling change; `skip_specs: true` should be checked or we keep concise doc-level spec? Let's set skip_specs: true in .openspec.yaml per OpenSpec guidance! -->

## Impact

- **Agent Context**: `AGENTS.md`, `GEMINI.md`, `.agents/rules/frontend.md`, `.agents/rules/daemon.md`, `.agents/rules/testing.md`, `.agents/prompts/README.md`, `openspec/config.yaml`.
- **Docs**: New `docs/RECURRING_ISSUES.md`, updated `docs/PATTERNS.md`, `docs/DESIGN.md`, `docs/notes/remote-desktop-parity-rules.md` (linked or promoted).
- **No runtime code changes** in this change (lint rule additions can be scoped as opt-in follow-up tasks after doc alignment).
