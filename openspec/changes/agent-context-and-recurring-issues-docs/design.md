# Design

## Context

See `proposal.md`. From our audit of the repository's 2,599 lines of agent/core/audit/notes documentation and recent history (`54d4f34`, last 60 fix/perf/revert commits, `docs/audits/*.md`):
- Only **`AGENTS.md` (38 lines)** and **`GEMINI.md` (29 lines)** are always loaded into every session.
- `.agents/rules/{daemon,frontend,testing}.md` use `trigger: glob`.
- `.agents/skills/{cordis-domain,ui-motion-perf,humanizer}/SKILL.md` are on-demand.
- `docs/PATTERNS.md`, `docs/DESIGN.md`, and `docs/notes/remote-desktop-parity-rules.md` are **not** guaranteed to be loaded unless the agent explicitly decides to read them.
- Result: `@reactuses/core` is recommended in 3 docs yet used in only **2 files** (vs **32 files** with raw `addEventListener`), `strokeWidth={1.75}` appears **70 times across 36 files** despite `DESIGN.md` banning it (and `AdaptedIcon` silently drops it), `docs/notes/remote-desktop-parity-rules.md` is orphaned, and 4 high-recurrence bug categories are completely undocumented.

## Goals / Non-Goals

**Goals:**
- Make always-loaded context (`AGENTS.md`, `GEMINI.md`) lean, non-duplicative, and self-enforcing with a mandatory **Pre-Change Reuse & Discovery Gate** + compact **Existing Primitives / Hooks / Helpers Index**.
- Create a single, crisp `docs/RECURRING_ISSUES.md` mapping already-implemented old notes (`54d4f34`, `docs/notes/*.png`, `docs/audits/*.md`, recent commits) across all 11 root-cause categories, with concrete prevention checklists for every undocumented or partially documented gap.
- Eliminate contradictions across `AGENTS.md`, `GEMINI.md`, `.agents/rules/*`, `docs/PATTERNS.md`, `docs/DESIGN.md`, and `.agents/prompts/README.md`.

**Non-Goals:**
- Rewriting application code or ESLint plugins inside this docs-only change (lint rule proposals are captured as explicit follow-up recommendations).
- Expanding `AGENTS.md` / `GEMINI.md` into giant walls of text — keep always-loaded files terse and high-signal so agents actually follow every line.
- Configuring Storybook itself (`.storybook/preview.tsx`, `viteFinal` aliases/plugins, deleting `stories/` init examples, writing initial component stories, or running Vitest browser setup) — that lives in its own dedicated change (`setup-storybook-workflow`).

## Decisions

1. **Single-source-of-truth hierarchy for agent context**:
   - **`GEMINI.md`**: Hard bans, commands, Definition of Done, commit/doc workflow (universal, compact).
   - **`AGENTS.md`**: Architecture boundaries, thin orchestrators, **Pre-Change Reuse & Discovery Gate**, compact **Reuse Index** (primitives, hooks, `@reactuses/core`, shared formatters/thumbnail helpers), and explicit pointers to glob rules + `docs/RECURRING_ISSUES.md`.
   - **`.agents/rules/*.md`** (`trigger: glob`): Scoped implementation checklists (no duplicating `AGENTS.md` boilerplate!). Specifically move/link `remote-desktop-parity-rules.md` into `.agents/rules/frontend.md`.
   - **`docs/RECURRING_ISSUES.md`**: Historical root-cause catalog (already-implemented old notes → category → prevention rule → whether enforced mechanically vs doc-only).
   - **`docs/DESIGN.md` & `docs/PATTERNS.md`**: Deep reference docs (single topic per bullet, no duplicated rules drifting out of sync).

2. **Mandatory Pre-Change Reuse & Discovery Gate in `AGENTS.md` (Storybook CLI, no MCP)**:
   - Before writing any new UI component, hook, helper, or formatter, require the agent to:
     1. Check the compact Reuse Index in `AGENTS.md`.
     2. Query Storybook via **CLI only (not MCP)** when looking up existing UI primitives/components: `bunx storybook tools docs list`, then `bunx storybook tools docs show --id <id>` (and `show-story --storyId <id>` for usage source). Never guess an ID or use `npx`.
     3. Fall back to `rg` across `apps/ui/src/components/ui/`, the target slice's `ui/`, and sibling slices for components without stories yet (semantic match, not just filename).
     4. Check `@reactuses/core` before writing any manual `addEventListener`, debounce, or toggle effect.
     5. Read `docs/RECURRING_ISSUES.md` when touching DnD, Tauri/release builds, unified grids/thumbnails, TopBar responsiveness, or desktop↔mobile parity.

3. **Keep `docs/RECURRING_ISSUES.md` structured around prevention, not raw history dumps**:
   - Include a summary table mapping all 11 categories (old notes / commits / status: Documented / Partial / Undocumented → canonical doc link).
   - Write concrete, testable checklists specifically for the **4 undocumented categories** and **3 partial gaps**:
     - HTML5 DnD vs Pointer Events & mid-drag source unmount
     - Tauri release-only Cargo feature flags (`devtools`) & silent `.catch(() => {})`
     - Semantic duplication, dead props (`strokeWidth={1.75}`), and `@reactuses/core` underuse
     - File/folder/trash/video-poster lifecycle invariants
     - Fixed-bar `shrink-0` overflow in equal `1fr` grids (`1024px`)
     - Orphaned desktop↔mobile parity rules
     - Bundle bloat policy (heavy deps like Monaco / shader studios)

4. **Resolve the documented contradictions directly**:
   - `strokeWidth`: Keep `1.5` in `DESIGN.md`; note `AdaptedIcon` drops overrides and propose cleanup/lint check.
   - `JSON vs JSONC`: Sync `docs/PATTERNS.md` with `GEMINI.md` (and post-debloat policy: internal JSONC/JSON only, no UI editor).
   - `onSuccess` vs `onMutate`: Update `.agents/rules/frontend.md` to distinguish immediate optimistic updates for rapid step/reorder actions vs `onSuccess` invalidation for CRUD mutations.
   - `TopBar` grid: Sync `docs/DESIGN.md` with the fixed responsive layout from `fix-ui-bugs-and-diagnostics`.
   - `npx` vs `bunx` in Storybook instructions: Replace `npx storybook` with `bunx storybook` in `AGENTS.md` (and prune `storybook-setup` / `storybook-upgrade` plus evaluate folding the remaining 4 CLI-wrapper skills into rules after `setup-storybook-workflow` completes).

## Risks / Trade-offs

- **[Risk]** Putting too much into `AGENTS.md` / `GEMINI.md` dilutes attention and wastes context tokens → **Mitigation**: Target concise bulleted entries (keep `AGENTS.md` ~60–75 lines, `GEMINI.md` ~30–40 lines) and push verbose examples into `docs/RECURRING_ISSUES.md` and glob-triggered `.agents/rules/`.
- **[Risk]** Docs claim rules are enforced when ESLint doesn't actually catch them (`.catch(() => {})`, dead `strokeWidth`, raw `addEventListener`, 200-line drift) → **Mitigation**: Explicitly label each rule in `docs/RECURRING_ISSUES.md` as `[ENFORCED: <gate>]` vs `[REVIEW / MANUAL]` so nobody develops false confidence.
