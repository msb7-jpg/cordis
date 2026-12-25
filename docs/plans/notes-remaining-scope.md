# Plan: Remaining In-Scope Backlog from `docs/notes/notes.md`

> Updated specification after completing Phases 1–3 (`581fad1`, `8941bc7`, `87d2b87`, `01e46d0`) and integrating all new items from [`docs/notes/notes.md`](../notes/notes.md) and [`docs/plans/gemini-ui-design-improvements.md`](gemini-ui-design-improvements.md).

---

## Completed & Committed
| Commit | Summary |
|---|---|
| `581fad1` | Toast-only feedback across 6 modal/tab pairs, empty stage message fix, idle timer neutral color (`TimerReadoutCard`), removed inline `+ Roteiro` button in `PptxDeckRow`, Holyrics HTTP route tests |
| `8941bc7` | Holyrics `F9` parity for `clearText` on PPTX (`ProjectorScreen`), Bible dual-version comparison guards & verse-number matching (`bible-router`, `BibleVerseGrid`, `BibleStudioModal`, `BibleStudioReadingPane`), updated `BUSINESS_RULES.md` & `FLOWS.md` |
| `87d2b87` | Top bar monitor counter (`TopBarMonitorButton`), ghost status pills (`Cronômetro`/`Recado`/`Alerta`), full Command Palette parity with `Ferramentas` (`SpotlightToolActions`), Spotify-style audio player header removal & clipping fix |
| `01e46d0` | Moved elapsed projection clock to TopBar in ghost style (`TopBarElapsedClock`) and removed badge from `OutputMonitorPanel` |
| `43a04f7` / `1f3b448` / `52bc9dd` | Phase 4: mobile remotes redesign, pairing timeout & StrictMode abort fix, `h-dvh` pinned footer actions, neutral `Blackout` pill colors |
| *(Phase 5)* | Liturgy & Bible interaction polish: hide `Adicionar ao Roteiro` on existing items, Option A duplicate `confirmDialog` guard, remove duplicate row `+` buttons, draggable Bible verses/ranges with `dualVersion`, full-card `Shift+Click`, chapter range reset, Roteiro empty-area drop & insertion indicator |

*(Still waiting for a quick live check with a restarted daemon binary: **Importar do Holyrics — Erro ao decodificar JSON**.)*

---

## Explicitly Out of Scope
- Vazamento de áudio e som dividido *(Fora de escopo)*
- Preview de áudio (retorno no fone) *(Fora de escopo por enquanto)*
- Barra superior — blocos favoritáveis/arrastáveis *(Fora de escopo atualmente)*
- Padrão obrigatório para hooks (`use*Options` / `use*Return`, funções internas e docstrings completas) *(Fora de escopo — exigirá refatorações dedicadas por limite de linhas)*
- Integração com Lumikit SHOW (DMX / Iluminação) *(Fora de escopo por enquanto)*

---

## Approved Decisions
1. **Feedback Hygiene (Toast Only):** No inline error/success messages or `hasError` borders duplicating `toast.*`.
2. **`Ocultar Letra` (`clearText`) on PPTX:** Holyrics `F9` parity (keep image slide visible; restore effective background on `text_fallback`).
3. **Ubiquitous Language:** Keep **`Blackout`**; replace **`Lower Third`** with **`Alertas na Tela`** / **`Alertas`** / **`Alerta Rápido`**; standardize `Reset` → `Restaurar`, `Timer` → `Cronômetro`, `Preview` → `Prévia`, remove `fallback` and `(Freeze)`.
4. **Gemini UI Improvements:** Adapt principles to existing Cordis `@theme` tokens and implement only the net-new deltas not already present in the codebase.

---

## Phase 4 — Mobile Remotes Redesign, Pairing Feedback & Touch Targets
*(Visual mockup ready for review in artifact `mobile-remotes-proposal.html`.)*

- **Crushed `Alertas` icon (`slices/remote/ui/components/OperatorRemoteView.tsx`):** Add `shrink-0` to all 4 nav icons and switch nav tabs to vertical icon-above-label stack so `"Alertas"` never crushes `<Bell>` at 360px.
- **Unify preview + slide strip with real artwork (`PreacherRemoteView.tsx`, `OperatorRemoteControlTab.tsx`, `SlideStageCarousel.tsx`, `RemoteSlideStrip.tsx`):** Collapse duplicate preview + strip into a single swipeable carousel rendering real background artwork on every slide (`LiveSlideThumbCard` pattern; keep `<ProjectorScreen>` only on the active slide to avoid extra `<video>` decoders). Update `docs/FLOWS.md` and `slide-stage-carousel.test.tsx`.
- **Preacher Remote timer (`PreacherRemoteView.tsx`, `usePreacherTimer.ts`, `stage-contracts.ts`):** Hide timer pill when idle (`!timer.isRunning && timer.startedAt === null` — removes phantom `30:00`) and switch non-overtime style to ghost (`tone="transparent" border="none"`).
- **Operator Remote Control output buttons (`OperatorRemoteControlTab.tsx`, `OperatorRemoteView.tsx`):** Convert `Blackout`, `Ocultar letra`, `Congelar` to rounded icon-above-label pill buttons in the lower thumb zone above `Anterior`/`Próximo`.
- **Mobile Bible touch targets (`OperatorRemoteBibleTab.tsx`, `BibleSearchExplorer.tsx`, `BibleBookChapterBrowser.tsx`, `BibleSearchRangeCard.tsx`, `select.tsx`):** Raise mobile search input (`xl`/`44px`), add `touch` variant to `select.tsx`, bump book/chapter/back/chip/range buttons to `touch`/`lg`, and bump Prev/Next buttons to `icon-lg`/`touch`.
- **Wrong pairing code hangs loading (`apps/ui/src/remote/RemoteTokenGate.tsx`, `useRemoteTokenGate.ts`, `slices/remote/ui/services/remote-service.ts`, `slices/remote/daemon/routes/remote-router.ts`):**
  - Replace the `token` signal + `useEffect` trigger with an explicit async `verify(candidate)` function so re-submitting the same wrong code never causes an infinite spinner.
  - Add `AbortController` + `4000ms` timeout in `remoteService.verifyToken`, and distinguish HTTP `403` reasons (disabled server vs invalid/expired token) from network/timeout errors.
  - Include top-level `error: result.reason` in `remote-router.ts` HTTP 403 payload.
  - Keep the pairing form visible with an inline spinner on the **Conectar** button during manual submits, and display failures in a `role="alert"` message with `<Input aria-invalid />`.

---

## Phase 5 — Liturgy & Bible Interaction Polish ✅ *(Completed)*

- **Context menu on existing Roteiro items (`context-menu-add-roteiro.png`):**
  - `slices/liturgy/ui/components/LiturgyContextMenu.tsx`: hide the **`Adicionar ao Roteiro`** section when right-clicking an existing item (`targetItem != null`); `Duplicar no Roteiro` already lives in `targetActions`.
  - Add a shared `findDuplicateLiturgyItem(items, candidate)` helper (matching `SONG` by `songId`, `BIBLE` by `reference`+`version`+`dualVersion`, `MEDIA` by `mediaSrc`, `PPTX` by `fileSrc`) and warn with `confirmDialog(...)` on duplicate adds/drops (`LiturgyScheduleColumn`, `useLiturgyController`, `useOperatorController`). Skip prompt on explicit `Duplicar no Roteiro`.
- **Remove duplicated Bible `+ Roteiro` buttons (`roteiro-cult-botoes-duplicados.png`):**
  - Remove the redundant hover-revealed per-row `+` icon button in `BibleVerseGrid.tsx` (`BibleVerseRowCard`) and `BibleStudioReadingPane.tsx` (keeping the header `+ Roteiro · ${targetRef}` button which covers single verse, range `X–Y`, and chapter).
- **Drag Bible verses (single or multi-selected range) into Roteiro:**
  - Add `draggable` + `onDragStart` to `BibleVerseRowCard`, `BibleStudioReadingPane`, and `BibleStudioKeywordResults`, serializing either the active `range.selectedRange` (preserving selection!) or the single verse into `application/cordis-item`.
  - Preserve `dualVersion` in `slices/liturgy/ui/utils/liturgy-drop-parser.ts` (`buildBibleItem`).
- **Roteiro drag-and-drop reorder polish (`useLiturgyController.ts`, `LiturgyRoteiroTab.tsx`, `LiturgyItemCard.tsx`):**
  - Dropping onto the empty area below the list moves the dragged item to the end (`items.length - 1`).
  - Add `onDragEnd` to clear `draggedIndex.value = null` so cancelled drags don't stay dimmed.
  - Add `text/plain` fallback when `draggedIndex.value` is null and show a clear drop insertion indicator line while dragging.
- **Fix Shift+Click edge dead-zone bug on Bible verse cards:**
  - Move `onClick`, `onDoubleClick`, and `interactive` directly onto `<Card>` in `BibleVerseGrid.tsx`, `BibleStudioReadingPane.tsx`, and `BibleStudioKeywordResults.tsx` (replacing the inner `<Button variant="unstyled" size="fill">`).
  - Reset `useVerseRangeSelection` in `BibleVerseGrid.tsx` when the active passage key (`version:book:chapter`) changes.

---

## Phase 6 — Automation Palette, CLI Startup & Song/Gemini UI Polish

- **Automation toolbar redesign (`automation-many-buttons.png`):**
  - Collapse the 7 inline `NODE_ADD_ITEMS` buttons in `slices/automation/ui/components/AutomationCanvasToolbar.tsx` into a single categorized **`+ Adicionar Nó`** `PopoverMenu` (`Gatilhos`, `Lógica & Controle`, `Ações` — n8n / Power Automate style, with optional search input so future integrations like Lumikit don't crowd the bar).
  - Bring the toolbar cleanly down to **1 single row (4 controls)**: `OBS Status`, `+ Adicionar Nó`, `Testar Fluxo`/`Parar`, `Salvar Regras`.
- **CLI `autoStart` toggle (matching Remote Server):**
  - `slices/navigation/contracts/cli-contracts.ts`: add `autoStart: z.boolean().default(false)` and make `UpdateCliConfigPayloadSchema` partial.
  - `slices/navigation/daemon/cli-config-repository.ts`: apply `enabled: parsed.data.autoStart ? parsed.data.enabled : false` on startup load and add `updateConfig(partial)` merging with atomic save.
  - `apps/daemon/src/api/routes/cli-router.ts` & `slices/navigation/ui/services/cli-service.ts`: switch to partial `updateConfig`.
  - `slices/navigation/ui/components/CliAccessModal.tsx`: add `<Switch>` `"Iniciar junto com o aplicativo (Startup)"` inside `CliPowerControlCard` (matching `RemoteServerControls.tsx`).
  - Update `cli-config-repository.test.ts` and `cli-access-guard.test.ts`.
- **Net-new deltas from [`gemini-ui-design-improvements.md`](gemini-ui-design-improvements.md):**
  - *Already implemented (skip):* soft charcoal surface hierarchy, translucent hairlines, `leading-relaxed` lyrics, minimal monospace `<Kbd>`, clean right-column spacing.
  - **Ambient Glow** behind `OutputMonitorPanel` 16:9 preview (blurred mirror of active background/image, cool/emerald fallback when dark, `duration-700` transition).
  - **Studio monitor bezel** (`ring-1 ring-border-strong shadow-2xl rounded-xl`) on the 16:9 preview frame.
  - **Refined live emerald state** (`apps/ui/src/components/ui/card.tsx` — softer `bg-live/5 border-live/40 ring-1 ring-live/20` + subtle diffused glow).
  - **Bottom slide deck focus** (`LiveSlideThumbCard.tsx` — `scale-[1.02]` on active slide, `opacity-60 hover:opacity-100` on inactive).
  - **Glassmorphism on floating bars** (`OperatorTopBar`, `LiveSlideStrip` — subtle `backdrop-blur-xl`).
  - **Audio player empty state** (`UnifiedMediaPlayerPanel.tsx` — clean empty state when no track/video is loaded).

---

## Phase 7 — Liturgy Export, Ubiquitous Language, App Icon & Final Verification

- **Liturgy export without browser Downloads bar (`apps/ui/src/operator/hooks/liturgy-action-helpers.ts`):**
  - Currently uses `<a download>` blob click (shows WebView download bar). **Needs decision before coding:**
    - **Option A (True native OS Save dialog — requires approval for new dep):** add `tauri-plugin-dialog` + tiny Rust `write_text_file` command (defaulting to Downloads).
    - **Option B (Zero new deps):** `window.showSaveFilePicker` on Chromium/WebView2 (note: not supported on Linux WebKitGTK).
    - **Option C (Zero new deps):** daemon-side `roteiros/` folder under `CORDIS_DATA_DIR` with save/list/load endpoints (pairs well with Option A for external export).
- **Remaining PT-BR language cleanup:**
  - `Lower Third` → `Alertas na Tela` / `Alertas` / `Alerta Rápido` in `TopBarToolsMenu.tsx`, `StageControlModal.tsx`, `OperatorRemoteSecondaryTabs.tsx`.
  - `Reset` → `Restaurar` in `PlayerEqualizerDrawer.tsx:46`.
  - `Preview` → `Prévia` in `MediaContextItemSection.tsx`, `MediaGridCard.tsx`, `OperatorRemoteControlTab.tsx`, `PreacherRemoteView.tsx`.
  - Remove `fallback` word in `PptxDeckRow.tsx:130`.
  - Keep **`Blackout`** across all views.
- **Rounded app icon (`apps/ui/src-tauri/icons/`):** Apply rounded-rect transparent alpha mask to icon master copy and regenerate via `cd apps/ui && bun x tauri icon <rounded.png>`.
- **Final verification & cleanup:**
  - Fix stale assertion in `e2e/operator-console.e2e.ts:125` (`Blackout` inside `output-monitor-top-pane`).
  - Run `make check` + `make test-e2e`.
  - Live-retest **Importar do Holyrics** against a restarted daemon binary, then prune resolved entries and obsolete screenshots from `docs/notes/`.

---

## Verification Gate
Every phase must exit `0` on `make check` (`tsc --noEmit`, `biome format`, `eslint`, `fallow`, `bun test`).
