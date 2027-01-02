# Recurring Issues & Prevention Catalog

> Operational root-cause catalog distilled from `docs/notes/`, `docs/audits/*.md`, and recent `fix`/`perf`/`revert` commits (through `v0.5.0-beta.10`).
> Check this document before changing DnD, Tauri/release builds, unified grids/thumbnails/trash, TopBar responsiveness, or desktop↔mobile parity.

## 1. Root-Cause Summary (11 Categories)

| # | Category | Coverage | Enforcement | Canonical Reference |
| --- | --- | --- | --- | --- |
| 1 | Motion/animation jank (`backdrop-blur`, `layoutId` travel, `restDelta`, `oklab` flash, double height animation) | `[DOCUMENTED]` | `[REVIEW / MANUAL]` | [`.agents/skills/ui-motion-perf/SKILL.md`](../.agents/skills/ui-motion-perf/SKILL.md), [`docs/DESIGN.md`](DESIGN.md) |
| 2 | Layer & component boundaries (slices, pure FSM, max 12 props, component-only exports) | `[DOCUMENTED]` | `[ENFORCED: eslint]` | [`AGENTS.md`](../AGENTS.md), [`docs/PATTERNS.md`](PATTERNS.md) |
| 3 | Signals vs classic hooks & external WS/playback stores | `[DOCUMENTED]` | `[ENFORCED: eslint]` | [`.agents/rules/frontend.md`](../.agents/rules/frontend.md) |
| 4 | Shadcn primitives, semantic `@theme` tokens & `extendTailwindMerge` | `[DOCUMENTED]` | `[ENFORCED: eslint + bun test]` | [`docs/DESIGN.md`](DESIGN.md) |
| 5 | Fixed-bar `shrink-0` overflow in equal `1fr` grids (`1024px`) | `[PARTIAL]` | `[REVIEW / MANUAL]` | Section 2.5 below, [`docs/DESIGN.md`](DESIGN.md) |
| 6 | Desktop↔mobile payload & preview parity (`PRESENT_ITEM`, `ProjectorScreen`) | `[PARTIAL]` | `[REVIEW / MANUAL]` | [`docs/notes/remote-desktop-parity-rules.md`](notes/remote-desktop-parity-rules.md), Section 2.6 below |
| 7 | Bundle-size bloat (heavy deps like Monaco / shader assets) | `[PARTIAL]` | `[REVIEW / MANUAL]` | Section 2.7 below |
| 8 | HTML5 DnD vs Pointer Events & mid-drag source node unmounting | `[UNDOCUMENTED]` | `[REVIEW / MANUAL]` | Section 2.1 below |
| 9 | Tauri release-only Cargo feature flags (`devtools`), 3-way ACL parity & silent `.catch(() => {})` | `[DOCUMENTED]` | `[ENFORCED: bun test]` | Section 2.2 below, `tauri-acl.test.ts` |
| 10 | Semantic component duplication, dead `strokeWidth={1.75}` & `@reactuses/core` underuse | `[UNDOCUMENTED]` | `[REVIEW / MANUAL]` | Section 2.3 below, [`docs/audits/component-reusability-report.md`](audits/component-reusability-report.md) |
| 11 | File / folder / trash / video-poster lifecycle invariants | `[UNDOCUMENTED]` | `[REVIEW / MANUAL]` | Section 2.4 below |

---

## 2. Prevention Checklists (Undocumented & Partial Gaps)

### 2.1 HTML5 DnD vs Pointer Events & Mid-Drag Source Unmount `[UNDOCUMENTED]` `[REVIEW / MANUAL]`
- **Failure pattern:** Dragging items (e.g. a song into `Roteiro`) breaks when HTML5 DnD conflicts with pointer capture/auto-tab switching or when the source card unmounts mid-drag (`useLeftColumnTabs.ts`, `isInternalCordisDrag`).
- **Checklist:**
  - Identify internal drags explicitly (`isInternalCordisDrag` helper in `slices/media/ui/components/media-grid-card-helpers.ts`) so OS file drops and internal drags never collide.
  - Keep the drag source mounted (or preserve transfer state outside the unmounting list) until `dragend` fires — never swap/unmount the dragged tab/row synchronously on `dragenter`/`dragover`.
  - Don't mix pointer-capture handlers (marquee selection, hold-to-zoom) with native `draggable` on the same element without explicit target gating.
  - Verify real drag behavior end-to-end in the desktop app, not just unit-mocked events.

### 2.2 Tauri Release-Only Cargo Feature Flags, 3-Way ACL Parity & Silent `.catch(() => {})` `[DOCUMENTED]` `[ENFORCED: bun test]`
- **Failure pattern:** Release builds diverge from dev builds when Cargo features (`devtools`) are gated differently, API calls swallow errors silently (currently **10** `.catch(() => {})` sites across `apps/`, `slices/`, `packages/`), or custom Rust commands fail at runtime with `Command <name> not allowed by ACL`.
- **Checklist:**
  - Verify `#[cfg(feature = "...")]` / `tauri::AppHandle` qualification matches both debug and release builds (see commit `ab31944`).
  - Maintain strict 3-way Tauri v2 ACL parity whenever adding/renaming a Rust command: register it in `apps/ui/src-tauri/src/lib.rs` (`tauri::generate_handler!`), `apps/ui/src-tauri/build.rs` (`AppManifest::new().commands(...)`), and `apps/ui/src-tauri/capabilities/default.json` (`allow-<kebab-case>`). Enforced automatically by `slices/navigation/ui/__tests__/tauri-acl.test.ts` in `make check`.
  - Never swallow rejected promises with `.catch(() => {})` — log structured errors (`createLogger` in daemon/core) or surface toast/UI feedback in frontend code.
  - Confirm Tauri-only controls degrade cleanly when `isTauri` is `false` (browser / Storybook / E2E).

### 2.3 Semantic Duplication, Dead `strokeWidth={1.75}` & `@reactuses/core` Underuse `[UNDOCUMENTED]` `[REVIEW / MANUAL]`
- **Failure pattern:** `fallow` only detects literal line clones. Similar cards/status views get rebuilt from scratch, `strokeWidth={1.75}` appears **70 times across 36 files** even though `adaptIcon` in `apps/ui/src/components/ui/icons.tsx` silently discards `_strokeWidth`, and `@reactuses/core` is used in only **3 files** vs **33 files** with raw `addEventListener`.
- **Checklist:**
  - Follow the **Pre-Change Reuse & Discovery Gate** in [`AGENTS.md`](../AGENTS.md) before creating any component, hook, or formatter.
  - Check [`docs/audits/component-reusability-report.md`](audits/component-reusability-report.md) when working on cards, modals, or async status views (`MediaThumbCard`, `AsyncStateView`, pure `*View` splits).
  - Never pass `strokeWidth={...}` to icons from `@ui/components/ui/icons` — uniform `1.5` is locked in `AdaptedIcon`.
  - Prefer `@reactuses/core` (`useDebounce`, `useEventListener`, `useToggle`) over manual `addEventListener` / timer effects.

### 2.4 File / Folder / Trash / Video-Poster Lifecycle Invariants `[UNDOCUMENTED]` `[REVIEW / MANUAL]`
- **Failure pattern:** Deleting folders leaves gaps/stale ordering (`folders-not-reorganized-upon-deletion.png`), deleting media skips `TrashRepository` recording, OS PDF drops lose metadata/fidelity, or `.webm` backgrounds render in live preview while losing thumbs/posters in `LiveSlideStrip` (addressed in `4ea2e27`).
- **Checklist:**
  - Route every destructive media/deck/flow delete through shared `TrashRepository` recording before unlinking files on disk.
  - Recompute/reflow remaining folder positions and invalidate query caches on folder deletion and trash restore.
  - Keep `.webm` poster/thumbnail resolution consistent between live preview cards and `LiveSlideStrip` (`LiveSlideThumbCard` / `MediaThumbCard`).
  - Test `IMAGE`, `VIDEO` (`.mp4`/`.webm`), `AUDIO`, and OS-dropped `PDF` paths explicitly when modifying media/trash/pptx repositories.

### 2.5 Equal-`1fr` Fixed-Bar `shrink-0` Overflow (`1024px`) `[PARTIAL]` `[REVIEW / MANUAL]`
- **Failure pattern:** Fixed-height bars (`OperatorTopBar`, elapsed clock/timer clusters) clip or overlap around `1024px` when outer `1fr` grid columns wrap `shrink-0` clusters without `min-w-0` or responsive collapse.
- **Checklist:**
  - Use `grid-cols-[minmax(0,1fr)_minmax(180px,auto)_minmax(0,1fr)]` on `OperatorTopBar` (matching `slices/navigation/ui/components/OperatorTopBar.tsx`), with `min-w-0` on shrinking grid children and horizontal-only padding (`px-sm`/`px-md`).
  - Visually check bars and `SegmentedControl` pills at `1024px` and `1280×720` widths (see `responsivity-breaking.png` and commit `f6861bb`).

### 2.6 Desktop↔Mobile Parity `[PARTIAL]` `[REVIEW / MANUAL]`
- **Failure pattern:** Mobile remotes diverge on Bible reference formatting, song cover payloads, or zoom preview typography when duplicating `SlideItem[]` builders or rendering `<p>` instead of `<ProjectorScreen isPreview />`.
- **Checklist:**
  - Follow [`docs/notes/remote-desktop-parity-rules.md`](notes/remote-desktop-parity-rules.md) (now linked from [`.agents/rules/frontend.md`](../.agents/rules/frontend.md)): share pure builders in `slices/<domain>/contracts/` (e.g. `slices/bible/contracts/bible-slide-helpers.ts`) and always render enlarged slide previews with `<ProjectorScreen isPreview />`.
  - Substitute solid `#0F172A` for inactive/adjacent `video` backgrounds inside mobile carousels/lightboxes to avoid spawning duplicate decoders.

### 2.7 Bundle-Size Bloat Policy `[PARTIAL]` `[REVIEW / MANUAL]`
- **Failure pattern:** Adding heavy editor/runtime packages (e.g. Monaco) or unoptimized media/shader assets inflates desktop bundle and startup time.
- **Checklist:**
  - Require explicit user approval before adding any new dependency (`GEMINI.md`).
  - Lazy-load heavy optional tools and keep runtime-only assets out of the core initial bundle.
  - Prefer compact static/pre-rendered `.webm` or lightweight primitives over shipping full dev-only studios when not needed at runtime.

---

## 3. Proposed Mechanical Checks (Follow-Up Scope)

These are **not yet enforced by `make check`** and are scoped as separate follow-up code changes:

- **Silent promise `.catch(() => {})` rule:** Flag empty arrow handlers on `.catch(...)` (10 current sites across `apps/`, `slices/`, `packages/`).
- **Dead `strokeWidth` prop rule:** Remove the **70 dead `strokeWidth={1.75}` overrides across 36 files** and disallow passing `strokeWidth` to `@ui/components/ui/icons`.
- **Manual `addEventListener` rule:** Warn/flag raw `addEventListener` outside approved DOM/store adapters so new code defaults to `@reactuses/core` (`useEventListener`).
- **Currently oversized UI files (`>200` lines):**
  - `slices/media/ui/hooks/useMarqueeSelection.ts` (231 lines)
  - `slices/navigation/ui/components/TopBarToolSlots.tsx` (220 lines)
  - `slices/liturgy/ui/hooks/useLiturgyController.ts` (219 lines)
  - `slices/liturgy/ui/components/LiturgyRoteiroTab.tsx` (202 lines)
- **Optional OpenSpec project constraints:** Add terse cross-cutting constraints (e.g., Windows + Linux targets, Bun-only, docs-sync rule) to `openspec/config.yaml` if you want OpenSpec proposals to inherit them automatically.
