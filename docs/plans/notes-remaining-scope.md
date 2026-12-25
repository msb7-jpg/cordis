# Plan: Remaining In-Scope Backlog from `docs/notes/notes.md`

> Updated specification after completing Phases 1–3 (`581fad1`, `8941bc7`, `87d2b87`, `01e46d0`) and integrating new additions from [`docs/notes/notes.md`](../notes/notes.md) and [`docs/plans/gemini-ui-design-improvements.md`](gemini-ui-design-improvements.md).

---

## Completed & Committed
| Commit | Summary |
|---|---|
| `581fad1` | Toast-only feedback across 6 modal/tab pairs, empty stage message fix, idle timer neutral color (`TimerReadoutCard`), removed inline `+ Roteiro` button in `PptxDeckRow`, Holyrics HTTP route tests |
| `8941bc7` | Holyrics `F9` parity for `clearText` on PPTX (`ProjectorScreen`), Bible dual-version comparison guards & verse-number matching (`bible-router`, `BibleVerseGrid`, `BibleStudioModal`, `BibleStudioReadingPane`), updated `BUSINESS_RULES.md` & `FLOWS.md` |
| `87d2b87` | Top bar monitor counter (`TopBarMonitorButton`), ghost status pills (`Cronômetro`/`Recado`/`Alerta`), full Command Palette parity with `Ferramentas` (`SpotlightToolActions`), Spotify-style audio player header removal & clipping fix |
| `01e46d0` | Moved elapsed projection clock to TopBar in ghost style (`TopBarElapsedClock`) and removed badge from `OutputMonitorPanel` |

*(Still waiting for a quick live check with a restarted daemon binary: **Importar do Holyrics — Erro ao decodificar JSON**.)*

---

## Explicitly Out of Scope
- Vazamento de áudio e som dividido *(Fora de escopo)*
- Preview de áudio (retorno no fone) *(Fora de escopo por enquanto)*
- Barra superior — blocos favoritáveis/arrastáveis *(Fora de escopo atualmente)*
- Padrão obrigatório de hooks (`use*Options` / `use*Return`, funções internas e docstrings completas) *(Fora de escopo — exigirá refatorações dedicadas por limite de linhas)*
- Integração com Lumikit SHOW (DMX / Iluminação) *(Fora de escopo por enquanto)*

---

## Approved Decisions
1. **Feedback Hygiene (Toast Only):** No inline error/success messages or `hasError` borders duplicating `toast.*`.
2. **`Ocultar Letra` (`clearText`) on PPTX:** Holyrics `F9` parity (keep image slide visible; restore effective background on `text_fallback`).
3. **Ubiquitous Language:** Keep **`Blackout`**; replace **`Lower Third`** with **`Alertas na Tela`** / **`Alertas`** / **`Alerta Rápido`**; standardize `Reset` → `Restaurar`, `Timer` → `Cronômetro`, `Preview` → `Prévia`, remove `fallback` and `(Freeze)`.
4. **Gemini UI Improvements (`gemini-ui-design-improvements.md`):** Adapt principles to existing Cordis `@theme` tokens (do not replace the token palette verbatim) and implement only the net-new deltas not already present in the codebase.

---

## Phase 4 — Mobile Remotes Redesign & Touch Targets
*(Visual mockup ready for review in artifact `mobile-remotes-proposal.html`.)*

- **Crushed `Alertas` icon (`slices/remote/ui/components/OperatorRemoteView.tsx`):** Add `shrink-0` to all 4 nav icons and switch nav tabs to vertical icon-above-label stack so `"Alertas"` never crushes `<Bell>` at 360px.
- **Unify preview + slide strip with real artwork (`PreacherRemoteView.tsx`, `OperatorRemoteControlTab.tsx`, `SlideStageCarousel.tsx`, `RemoteSlideStrip.tsx`):** Collapse duplicate preview + strip into a single swipeable carousel rendering real background artwork on every slide (`LiveSlideThumbCard` pattern; keep `<ProjectorScreen>` only on the active slide to avoid extra `<video>` decoders). Update `docs/FLOWS.md` and `slide-stage-carousel.test.tsx`.
- **Preacher Remote timer (`PreacherRemoteView.tsx`, `usePreacherTimer.ts`, `stage-contracts.ts`):** Hide timer pill when idle (`!timer.isRunning && timer.startedAt === null` — removes phantom `30:00`) and switch non-overtime style to ghost (`tone="transparent" border="none"`).
- **Operator Remote Control output buttons (`OperatorRemoteControlTab.tsx`, `OperatorRemoteView.tsx`):** Convert `Blackout`, `Ocultar letra`, `Congelar` to rounded icon-above-label pill buttons in the lower thumb zone above `Anterior`/`Próximo`.
- **Mobile Bible touch targets (`OperatorRemoteBibleTab.tsx`, `BibleSearchExplorer.tsx`, `BibleBookChapterBrowser.tsx`, `BibleSearchRangeCard.tsx`, `select.tsx`):** Raise mobile search input (`xl`/`44px`), add `touch` variant to `select.tsx`, bump book/chapter/back/chip/range buttons to `touch`/`lg`, and bump Prev/Next buttons to `icon-lg`/`touch`.

---

## Phase 5 — Song Header (`lyrics-and-singer.png`) & Net-New Gemini UI Polish

1. **Song header hierarchy (`slices/songs/ui/components/SongStanzaGrid.tsx`):**
   - Replace the inline `"Na Eternidade — Bruna Karla"` em-dash separator with a cleaner layout (design options to pick before coding: **(a)** Spotify-style 2-line stack — title on line 1, smaller muted artist on line 2; **(b)** compact icon prefix before artist on line 2 or subtle inline dot).
2. **Net-new deltas from [`gemini-ui-design-improvements.md`](gemini-ui-design-improvements.md):**
   - *Already implemented in Cordis (skip):* soft charcoal surface hierarchy, translucent hairline borders, `leading-relaxed` lyric cards, minimal monospace `<Kbd>`, clean right-column spacing with player below preview.
   - **Ambient Glow behind `OutputMonitorPanel` preview:** Subtle blurred aura mirroring active background/image (with cool/emerald fallback when dark) using `blur-2xl`, low opacity, and smooth `duration-700` transition.
   - **Studio monitor bezel:** Subtle `ring-1 ring-border-strong shadow-2xl rounded-xl` framing on the 16:9 preview inside `OutputMonitorPanel`.
   - **Refined live emerald state (`apps/ui/src/components/ui/card.tsx`):** Soften `cardVariants.positive` (`bg-live/5 border-live/40 ring-1 ring-live/20` + diffused emerald shadow) so active cards feel lit rather than flat green.
   - **Bottom slide deck focus (`slices/navigation/ui/components/LiveSlideThumbCard.tsx`):** Gentle `scale-[1.02]` on the active live slide and `opacity-60 hover:opacity-100` on inactive thumbnails.
   - **Glassmorphism on floating bars (`OperatorTopBar`, `LiveSlideStrip`):** Optional subtle `backdrop-blur-xl` translucency over `@theme` tokens.
   - **Audio player empty state (`UnifiedMediaPlayerPanel.tsx`):** Show a subtle empty state when no track/video is loaded instead of a flat disabled seek bar.

---

## Phase 6 — Ubiquitous Language, App Icon & Final Verification
- **Remaining PT-BR language cleanup:**
  - `Lower Third` → `Alertas na Tela` / `Alertas` / `Alerta Rápido` in `TopBarToolsMenu.tsx`, `StageControlModal.tsx`, `OperatorRemoteSecondaryTabs.tsx`.
  - `Reset` → `Restaurar` in `PlayerEqualizerDrawer.tsx:46`.
  - `Preview` → `Prévia` in `MediaContextItemSection.tsx`, `MediaGridCard.tsx`, `OperatorRemoteControlTab.tsx`, `PreacherRemoteView.tsx`.
  - Remove `fallback` word in `PptxDeckRow.tsx:130`.
  - Keep **`Blackout`** across all views.
- **Rounded app icon (`apps/ui/src-tauri/icons/`):** Apply a rounded-rect transparent alpha mask to a PNG copy of `assets/brand/brand-marks/cordis-app-icon-master.jpg` (or rasterize `cordis-icon-badge.svg`) and regenerate icons via `cd apps/ui && bun x tauri icon <rounded.png>`.
- **Final verification & cleanup:**
  - Fix stale assertion in `e2e/operator-console.e2e.ts:125` (`Blackout` inside `output-monitor-top-pane`).
  - Run `make check` + `make test-e2e`.
  - Live-retest **Importar do Holyrics** against a restarted daemon binary, then prune resolved entries and unused screenshots from `docs/notes/notes.md`.

---

## Verification Gate
Every phase must exit `0` on `make check` (`tsc --noEmit`, `biome format`, `eslint`, `fallow`, `bun test`).
