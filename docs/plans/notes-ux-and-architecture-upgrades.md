# Plan: LumenLite UX & Architecture Upgrades (5 Sequential Phases)

> Consolidated technical specification derived from `notes.md`, legacy Holyrics reference analysis (`e295f7b~1`), and user-approved decisions.

## Approved Decisions
1. **Desktop Bible Access:** Fixed **`Bíblia (F7)`** button in `OperatorTopBar` (keeping the 6 left tabs uncluttered).
2. **Peeking Swipe Carousel:** Apply `SlideStageCarousel` (active slide centered + peeking prev/next slides + horizontal swipe/scroll) **only** to mobile remotes (`/remote/operator` and `/remote/preacher`).
3. **Execution Strategy:** Execute all 5 phases sequentially with `make check` passing, canonical doc updates, and a dedicated Conventional Commit per phase.

---

## Phase 1 — Zero-Flicker Slide Text Auto-Fit & Mobile Remote Peeking Carousel
- **Scope:** `slices/navigation/ui/`, `slices/remote/ui/`, `docs/FLOWS.md`.
- **Root Cause Fixed:** Remove `transition-all duration-150` from `ForegroundTextDisplay`, `SongCoverDisplay`, and `DualBibleColumns` (which animated `font-size` and caused multi-frame line-wrap jumps). Update `useAutoFitText` to measure true inner content dimensions (subtracting padding and reserved reference badge height), match exact `letterSpacing` and paragraph spacing, reuse a single offscreen measurer, and maintain a bounded LRU cache (200 entries). Gate uncached text visibility via `opacity: isReady ? 1 : 0` with no font-size animation.
- **Carousel & Deduplication:** Add `SlideStageCarousel.tsx` + `useSlideStageCarousel.ts` and extract shared `RemoteSlideStrip.tsx` for both `OperatorRemoteControlTab.tsx` and `PreacherRemoteView.tsx`.
- **Commit:** `feat(navigation,remote): eliminate slide text reflow flicker and add peeking swipe carousel on mobile remotes`

---

## Phase 2 — Service Notes ("Anotação de Culto") Editor, Workspace Panel & `mode: 'TEXT'`
- **Scope:** `slices/liturgy/`, `apps/ui/src/operator/`, `docs/BUSINESS_RULES.md`, `docs/FLOWS.md`.
- **Behavior:**
  - Clicking **Anotação de Culto** in the liturgy context menu opens `LiturgyNoteModal` (create or edit title, category, multi-slide content separated by blank lines).
  - Selecting a `TEXT` liturgy item opens `TextNoteWorkspacePanel` in the center workspace (cards with focus/project, `Editar`, and `Enviar ao Palco`).
  - Projecting `TEXT` items from the liturgy or `POST /api/liturgy/quick-text` always dispatches `mode: 'TEXT'` with full `slides[]` (never `mode: 'EMPTY'`).
  - `QuickTextModal` includes an optional *"Adicionar também ao Roteiro"* checkbox (`addToLiturgy`).
- **Commit:** `feat(liturgy): add editable service notes modal, workspace panel, and TEXT projection mode`

---

## Phase 3 — Media Scope Isolation: Service Media vs. Theme Backgrounds
- **Scope:** `slices/media/`, `slices/navigation/ui/`, `slices/songs/ui/`, `docs/BUSINESS_RULES.md`, `docs/ARCHITECTURE.md`, `.agents/skills/lumen-domain/SKILL.md`.
- **Directories & Contracts:**
  - `MediaScopeSchema = z.enum(['MEDIA', 'WORSHIP_BG', 'BIBLE_BG'])` on `MediaItemSchema`.
  - `MEDIA`: `assets/media/{images,videos,audios}/` (left tabs).
  - `WORSHIP_BG`: `assets/media/backgrounds/worship/` (global theme & song backgrounds).
  - `BIBLE_BG`: `assets/media/backgrounds/bible/` (Bible reading backgrounds).
  - Deterministic IDs prefixed by scope to eliminate cross-scope collisions.
- **API:** `GET /api/media?scope=...`, `POST /api/media/upload` (`scope`), `POST /api/media/copy-to-scope`, and path-safe `POST /api/media/open-folder` (`resolveSafeMediaPath`).
- **UI:** `ProjectionThemeModal` / `ThemeBackgroundPicker` isolate `WORSHIP_BG` and `BIBLE_BG`, adding inline import, open folder, delete, and built-in dark studio color presets. `SongEditorTab` pulls from `WORSHIP_BG`. `MediaGridPanel` stays strictly `MEDIA` with context actions to copy items into background scopes.
- **Commit:** `feat(media,navigation): isolate theme backgrounds (worship & bible) from service media folders`

---

## Phase 4 — Top-Bar `Bíblia (F7)`, Unified Smart Bible Search & Add-to-Roteiro
- **Scope:** `slices/bible/`, `slices/navigation/ui/`, `slices/liturgy/ui/`, `slices/remote/ui/`, `apps/ui/src/operator/`, canonical docs.
- **API:**
  - `GET /api/bible/books?version=...`
  - `GET /api/bible/chapter?book=...&chapter=...&version=...&dualVersion=...`
  - `GET /api/bible/suggest?q=...&version=...&limit=...` (progressive: full ref, book+chapter, book+chapter+partial verse, book prefix, FTS5 keywords).
- **UI:** Shared responsive `BibleSearchExplorer` (`desktop` inside `BibleWorkspacePanel` opened by fixed `Bíblia (F7)` top-bar button; `mobile` inside `OperatorRemoteSecondaryTabs`), featuring guided 3-click browsing when empty and live compatible book/verse lists when typing, plus `+ Roteiro` actions everywhere.
- **Commit:** `feat(bible,liturgy,remote): add top-bar Bible button, unified smart verse search, and add-to-roteiro`

---

## Phase 5 — Automation DAG Playback Animation & Typed Inspector Autocomplete
- **Scope:** `slices/automation/`, `apps/ui/src/index.css`, canonical docs.
- **Contracts & Trace:**
  - `automation-field-catalog.ts` provides typed labels, descriptions, allowed operators, select options, and quick suggestions derived from `MasterMode`, `OutputControlMask`, `TriggerType`, `ConditionOperator`, `ObsRequestType`, and FSM commands.
  - `ExecutionTraceStepSchema` returned by `DagRunner.executeTrigger` and `POST /api/automation/test-trigger`.
  - Evaluator supports targeted `outputControl` checks; `DagRunner` supports `ACTION_FSM` `SET_BACKGROUND`.
- **UI:**
  - Smooth n8n / Power Automate step-by-step playback (`useAutomationExecutionPlayback`, 500ms per step) with animated dashed edges, pulsing running node, emerald/rose completion pills, duration, and dimmed non-taken branches.
  - Typed inspector fields including missing `ACTION_FSM` configuration and context-sensitive `ACTION_OBS` inputs.
  - Migrate `useAutomationModal` from raw `fetch()` to typed `automation-service.ts` (`httpClient` + Zod) and fix stale `flows` closure bug.
- **Commit:** `feat(automation): add n8n-style step execution playback and typed inspector autocomplete`

---

## Verification Gate
Every phase must exit `0` on `make check` (`tsc --noEmit`, `biome format`, `eslint`, `fallow`, `bun test`) before committing.
