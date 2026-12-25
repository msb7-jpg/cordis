# Plan: Remaining In-Scope Backlog from `docs/notes/notes.md`

> Technical specification for every remaining in-scope item in [`docs/notes/notes.md`](../notes/notes.md), grounded in codebase verification and legacy Holyrics analysis (`holyrics-source/legacy-java/`).

---

## Explicitly Out of Scope
- Vazamento de áudio e som dividido *(Fora de escopo)*
- Preview de áudio (retorno no fone) *(Fora de escopo por enquanto)*
- Barra superior — blocos favoritáveis/arrastáveis *(Fora de escopo atualmente — only monitor counter move + ghost timer stay in scope)*
- Integração com Lumikit SHOW (DMX / Iluminação) *(Fora de escopo por enquanto)*
- *Pending user details:* "Melhorias visuais conversadas com o Gemini" (no details recorded in repo yet).

---

## Approved Decisions
1. **Feedback Hygiene (Toast Only):** Remove inline success/error messages **and** duplicate inline error borders (`hasError`) wherever `toast.*` already reports the feedback (`TimerTabPanel`, `AlertsTabPanel`, `MonitorConfigModal`, `ProjectionThemeModal`, `SongImporterModal`, `useKeymapModal`).
2. **`Ocultar Letra` (`clearText`) on PPTX — Option A (Holyrics `F9` parity):** Keep the slide image visible when `mode === 'PPTX' && Boolean(foreground.imageUrl)` (matching Holyrics `PresentationControl.java` + `PresentationJDialog.java` where `F9` clears text while preserving `this.theme`). For `text_fallback` PPTX decks (`!foreground.imageUrl`), keep `effectiveBackground` visible instead of a black scrim. Solid black remains exclusive to `Blackout` (`F10`).
3. **Ubiquitous Language:**
   - Keep **`Blackout`**.
   - Replace **`Lower Third`** with **`Alertas na Tela`** / **`Alertas`** / **`Alerta Rápido`** (matching Holyrics `Bundle_pt_BR.properties:447`, `word.alert=Alerta`).
   - Standardize: `Reset` → `Restaurar`, `Timer` → `Cronômetro`, `Preview` → `Prévia`, remove `fallback` and `(Freeze)`.
4. **Execution Strategy:** Save this spec and execute Phase 1 first, keeping `make check` green and updating canonical docs (`docs/BUSINESS_RULES.md`, `docs/FLOWS.md`) alongside behavior changes. Present visual design options for Phase 4 mobile remotes before implementing them.

---

## Phase 1 — Bugs & Quick Hygiene
- **Remove duplicate inline toast feedback (toast-only):**
  - `slices/stage/ui/components/AlertsTabPanel.tsx` — remove `alertError`, `alertSuccess`, 2.5s timeout, and inline render.
  - `slices/stage/ui/components/TimerTabPanel.tsx` + `slices/stage/ui/components/TimerModeInput.tsx` + `slices/stage/ui/hooks/timer-actions.ts` — remove `timerError` completely (both inline `<p>` and `hasError` border state) and simplify `timer-actions.ts` return shape where unused.
  - `slices/navigation/ui/components/MonitorConfigModal.tsx` + `slices/navigation/ui/hooks/useMonitorConfigDraft.ts` — remove `savedNotice`.
  - `slices/navigation/ui/components/ProjectionThemeModal.tsx` + `slices/navigation/ui/hooks/useProjectionThemeDraft.ts` — remove `savedNotice`.
  - `slices/songs/ui/components/SongImporterModal.tsx` + `slices/songs/ui/hooks/useSongImporterController.ts` — migrate remaining `status.value`-only feedback to `toast.*`, delete `status` and `renderStatusBanner`.
  - `slices/keymap/ui/hooks/useKeymapModal.ts` — remove dead `resetFeedback` signal.
- **Stage empty message toast bug:**
  - `slices/stage/ui/components/StageTabPanel.tsx` — disable `Projetar` when `isSending || !pastorNote.trim()`.
  - `slices/stage/ui/hooks/usePastorNoteForm.ts` — guard empty `trimmed` in `sendMessage()` so pressing `Enter` cannot clear or toast `"Recado do palco removido."`. Explicit removal remains on `clearMessage()` (`<EyeOff />`).
- **Timer readout green when idle:**
  - `slices/stage/ui/components/TimerReadoutCard.tsx` — check `timer.isRunning`: neutral styling when idle/paused; green (`positive`/`live`) only when `timer.isRunning && !isOvertime`; red when `isOvertime`.
- **PPTX row `+ Roteiro` button:**
  - `slices/pptx/ui/components/PptxDeckRow.tsx` — remove inline `+ Roteiro` button and `onAddToLiturgy` prop; remove pass-through in `slices/pptx/ui/components/PptxFilesPanel.tsx` (context menu keeps `onAddToLiturgy`).
- **Holyrics import HTTP route verification:**
  - Add HTTP route test in `slices/holyrics-import/daemon/__tests__/holyrics-import.test.ts` verifying envelope responses for `detect` and `scan` (JSON + multipart).

---

## Phase 2 — Projector `clearText` on PPTX & Bible Dual-Version Comparison
- **`Ocultar Letra` on PPTX (`slices/navigation/ui/components/ProjectorScreen.tsx`):**
  - Implement Option A (Holyrics `F9` parity): do not hide `ProjectorForegroundLayer` when `mode === 'PPTX' && Boolean(foreground.imageUrl)`; for `text_fallback` PPTX decks (`!foreground.imageUrl`), keep `effectiveBackground` visible instead of black scrim.
  - Update `docs/BUSINESS_RULES.md` (`BR-FSM-05`) and `docs/FLOWS.md`.
- **Bible dual-version comparison:**
  - `slices/bible/daemon/routes/bible-router.ts` — omit `dualVersion` in `handleBibleLookup` when `secondaryVerses` is empty (matching `handleBibleChapter`); assert in `bible-dual-and-download.test.ts`.
  - `slices/bible/ui/components/BibleVerseGrid.tsx` — read installed versions from `useBibleVersionsQuery()` instead of hardcoding `'NVI'`; disable with a clear `title` hint when no secondary version is installed; match secondary verses by `verse` number.
  - `slices/bible/ui/components/BibleStudioModal.tsx` — show disabled state/hint when `dualCandidates.length === 0`.
  - `slices/bible/ui/components/BibleStudioReadingPane.tsx` — match secondary verses by `verse` number instead of array index.

---

## Phase 3 — Desktop Top Bar, Command Palette & Audio Player
- **Top Bar monitor counter & ghost status pills:**
  - Lift `useMultiMonitor` / modal state out of `OutputMonitorPanel.tsx` and move `monitor-config-button` (`variant="ghost"`) into `OperatorTopBar.tsx` left of `Ferramentas` and `TopBarStageStatusButtons`.
  - Change `TopBarStageStatusButtons.tsx` pills (`Cronômetro`, `Recado`, `Alerta`) from `variant="secondary"` to `variant="ghost"`.
  - Update `.agents/skills/cordis-domain/SKILL.md` and `e2e/operator-console.e2e.ts:31`.
- **Command Palette parity with `Ferramentas`:**
  - Add the 13 missing `TopBarToolsMenu` actions to `SpotlightDialog` / `SpotlightQuickActions` via a cohesive `toolActions` command object (keeping props `<= 12`).
  - Expand `QUICK_ACTION_KEYWORDS` / matching filter for `<Command shouldFilter={false}>`.
- **Audio player redesign & horizontal clipping fix:**
  - Remove redundant `Player de Áudio` / `Player de Vídeo` header strip in `UnifiedMediaPlayerPanel.tsx`.
  - Fix horizontal clipping in `PlayerTransportControls.tsx` (`min-w-0 gap-1`, flexible slider replacing fixed `w-14`, `shrink-0` on icon buttons).
  - Apply compact Spotify-style layout hierarchy.

---

## Phase 4 — Mobile Remotes Redesign & Touch Targets
*(Present visual design options for Preacher Remote & Operator Remote Control before editing code.)*
- Fix crushed `Alertas` icon in `OperatorRemoteView.tsx` (`shrink-0` on all 4 nav icons + compact padding/stack).
- Unify `SlideStageCarousel` + `RemoteSlideStrip` into a single swipeable carousel rendering real artwork on every slide (`LiveSlideThumbCard` pattern; keep `<ProjectorScreen>` only on active slide). Update `docs/FLOWS.md` and `slide-stage-carousel.test.tsx`.
- Preacher Remote timer (`PreacherRemoteView.tsx`, `usePreacherTimer.ts`, `stage-contracts.ts`): hide pill when idle (`!timer.isRunning && timer.startedAt === null`) and switch non-overtime style to ghost (`tone="transparent" border="none"`).
- Operator Remote Control: convert `Blackout`, `Ocultar Letra`, `Congelar` into rounded icon-above-label pill buttons in the lower thumb zone.
- Mobile Bible touch targets (`OperatorRemoteBibleTab.tsx`, `BibleSearchExplorer.tsx`, `BibleBookChapterBrowser.tsx`, `BibleSearchRangeCard.tsx`, `select.tsx`): bump inputs, select, and buttons to `xl`/`touch` (`44px`) on mobile.

---

## Phase 5 — Ubiquitous Language, App Icon & Verification
- Apply approved PT-BR language pass (`Lower Third` → `Alertas na Tela` / `Alertas` / `Alerta Rápido`, `Reset` → `Restaurar`, `Timer` → `Cronômetro`, `Preview` → `Prévia`, remove `fallback` and `(Freeze)`; keep `Blackout`).
- Apply rounded-rect transparent alpha mask to icon master and regenerate `apps/ui/src-tauri/icons/` via `cd apps/ui && bun x tauri icon <rounded.png>`.
- Fix stale assertions in `e2e/operator-console.e2e.ts` (L31, L125).
- Run `make check` + `make test-e2e`; prune resolved items and obsolete screenshots from `docs/notes/notes.md`.

---

## Verification Gate
Every phase must exit `0` on `make check` (`tsc --noEmit`, `biome format`, `eslint`, `fallow`, `bun test`).
