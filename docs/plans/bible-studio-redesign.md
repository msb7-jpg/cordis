# Plan: Bible Studio Redesign (`Bíblia Studio`)

> Formal specification for upgrading LumenLite's Bible search engine, dedicated desktop studio dialog, 3-step Holyrics-style fast lookup, and contiguous verse-range (`X–Y`) selection for the liturgy schedule (`Roteiro Litúrgico`).

---

## 1. Root Causes Addressed

1. **Accent-Stripping & Regex Bugs in `verse-parser.ts` / `bible-suggest-helper.ts`:**
   - `normalizeBookKey` stripped accents before distinguishing `Jó` from `Jo`, causing `"Jó 3:1"` to resolve to **João**.
   - Character class `[a-zçãéíóú]+` missed `â`, `ê`, `á`, `ô`, `õ`, breaking accented books (`Gênesis`, `Êxodo`, `Gálatas`, `Efésios`, `1 Coríntios`, `1 Crônicas`, etc.).
   - Common Portuguese prefixes (`sal`, `mat`, `rom`, `1cor`, `apoc`, `joa`, `jos`, `joe`, `jon`) did not resolve `bookNumber`.
   - Ambiguous queries (`jo 3`) silently picked the first book instead of surfacing disambiguation between `João`, `Jó`, `Josué`, `Joel`, and `Jonas`.
2. **Cramped Proportions in `BibleWorkspacePanel`:**
   - Stacking search, 66-book grid, and verses inside the narrow center column (47%) caused double scrollbars and poor readability compared to Holyrics' side-by-side layout.
3. **Missing Contiguous Range Selection (`X–Y`) for Roteiro:**
   - Operators could only add a single verse from suggestions or the entire chapter from `BibleVerseGrid`, with no way to select `X–Y` (e.g. `Jó 3:1-10`) before adding to the liturgy schedule.

---

## 2. Approved UX Decisions

1. **Dedicated Wide Dialog (`BibleStudioModal`, `F7`) + Lean Workspace (`BibleWorkspacePanel`):**
   - `F7` or the top-bar `Bíblia` button opens/toggles a `Modal size="2xl" height="fixed-xl"` studio dialog (`~56%` Reading & Projection pane | `~44%` 3-Click Navigator).
   - `BibleWorkspacePanel` in the center column remains lean, displaying only the active Roteiro reading passage with an **`Abrir Bíblia (F7)`** CTA.
2. **Unified Smart Search + Disambiguation Chips + 3-Step Fast Lookup:**
   - Typing **`Jó 3`** resolves immediately to **Jó** (`isAmbiguousBook: false`).
   - Typing ambiguous **`jo 3`** returns candidate chips (`[João] [Jó] [Josué] [Joel] [Jonas]`) with `isAmbiguousBook: true`; clicking a chip locks `bookNumber` without losing the typed chapter/verse.
   - **Busca Rápida** overlay (`Ctrl+B` inside the modal, inspired by `BibleFastSearchView.java`) walks `Livro → Capítulo → Versículo/Intervalo` with instant keyboard control (`Enter` open, `Ctrl+Enter` project, `Alt+Enter` add to Roteiro, `Backspace` step back, `Esc` close overlay).
3. **Contiguous Range Selection (`X–Y`):**
   - Supported identically via **`Shift+Click`** (reading pane and verse grid), **`De` / `Até` selectors**, and **direct range typing** (`Jó 3:1-10`, `Jo 3,16-18`, `1 Cor 13 4 a 8`).
   - Preserves `dualVersion` when adding a `BIBLE` item to the Roteiro.

---

## 3. Design System Compliance (`docs/DESIGN.md`)

- Built exclusively with Slate Pro Studio primitives (`Modal`, `Surface`, `Card`, `Button`, `Badge`, `SearchInput`, `Input`, `Select`, `SegmentedControl`, `Kbd`, `LiveIndicator`, `EmptyState`, `Skeleton`, `Label`).
- Zero native interactive HTML controls, zero clickable `div`/`span`, zero surface chrome outside `apps/ui/src/components/ui/`.
- Zero nested interactive controls (WCAG 2.1 A/AA): verse rows use sibling `<Button>` elements inside a non-interactive `<Card>`.
- Color semantics: `live` (emerald) strictly for live projection status; `accent` (sky) strictly for active focus, range `X–Y`, and disambiguation chips; neutral surfaces for AT/NT grouping.
- Single primary action hierarchy per panel (`Projetar` uses `Button variant="default"`; `+ Roteiro` uses `Button variant="accent-subtle"`).
- Every flex/grid child uses `min-w-0` / `min-h-0` to prevent overflow clipping.
- Every UI module stays `<= 200` lines; every daemon/contract module stays `<= 300` lines.

---

## 4. Implementation Phases

1. **Daemon & Contracts:** `bible-books-catalog.ts`, `verse-parser.ts`, `bible-suggest-helper.ts`, `bible-contracts.ts`, `bible-repository.ts`, `bible-router.ts`, `bible-service.ts`, `bible-queries.ts`, `bible-query-keys.ts`.
2. **Hooks & State Machines:** `verse-range-helpers.ts`, `useVerseRangeSelection.ts`, `fast-lookup-machine.ts`, `useBibleFastLookup.ts`, `useBibleStudioController.ts`.
3. **UI Components:** `BibleStudioSearchBar.tsx`, `BibleFastLookupOverlay.tsx`, `BibleThreeClickNavigator.tsx`, `BibleStudioReadingPane.tsx`, `BibleStudioModal.tsx`, refactored `BibleVerseGrid.tsx`, lean `BibleWorkspacePanel.tsx`, upgraded mobile `BibleSearchExplorer.tsx` + `useBibleExplorer.ts`.
4. **Console Integration, Docs & Verification:** `OperatorView.tsx`, `OperatorModalsStack.tsx`, `useOperatorController.ts`, `useOperatorModalsAndLiturgy.ts`, `useOperatorShortcuts.ts`, `LiturgyLettersTab.tsx`, canonical docs, unit/SSR tests, and `make check` exit `0`.
