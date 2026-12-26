# Spec: Smart Song Slide Splitting & Repeat Markers (`1x`, `2x`)

> **Status:** Draft specification only — no implementation code in round 3.
> **Origin:** Backlog item in [`docs/notes/notes.md`](../notes/notes.md) requesting better automatic splitting of song lyrics into screen-sized slides, repeat indicators (`1x`, `2x`, etc.), and protection against splitting lines that are sung together.

---

## 1. Related Business Rules

- **`BR-SONG-01` (`docs/BUSINESS_RULES.md`):** Songs require `id`, `title`, and `sections` (`index > 0`); editor requires non-empty title and at least 1 slide block. Legacy Holyrics imports strip inline tags (`<c>`, `<t>`, `<b>`, `##...`), and `text-sanitizer.ts` strips section labels (`[V1]`, `[CORO]`, `[REFRÃO]`, `[PONTE]`).
- **`BR-OPS-02` (`docs/BUSINESS_RULES.md`):** A cover slide (`slideIndex: 0`, `reference: 'CAPA'`, title + optional artist) is prepended before `song.sections` when projecting a song.
- **`BR-OPS-03` (`docs/BUSINESS_RULES.md`):** Theme configuration defines `maxLinesPerSlide ∈ [1, 10]`, `safeAreaMarginPercent ∈ [0, 30]`, `fontSizeScale ∈ [0.5, 2.0]`, and `fontFamily`.

---

## 2. Goals & Non-Goals

### Goals
- Provide an **opt-in** auto-split helper in the Song Editor (`SongImporterModal`) that previews how raw lyrics break into slides **before** saving (non-destructive until accepted).
- Compute whether a slide fits the actual projection viewport using the active theme's font metrics, `fontSizeScale`, `safeAreaMarginPercent`, and `maxLinesPerSlide`.
- Respect phrasing boundaries so lines that are sung together (couplets, stanzas separated by blank lines) are not split awkwardly across slides.
- Support optional repeat markers (`1x`, `2x`, `3x`, ...) stored cleanly in structured metadata (not fragile regex guesswork on rendered text).

### Non-Goals
- Silently re-splitting already saved songs in the database when the operator changes theme font size.
- Replacing manual blank-line editing — double Enter must remain the primary deterministic override.

---

## 3. Proposed Splitting Strategy

### 3.1 Logical Grouping ("Keep-Together" Rules)
1. **Stanza boundaries:** Blank lines (`\n\n`) define hard stanza boundaries. The auto-splitter never merges two separate stanzas onto one slide unless explicitly requested.
2. **Explicit keep-together marker:** Support an inline editorial marker (tentative syntax: `---` for forced break, or `\` / `[keep]` to bind lines; final syntax pending user examples) so operators can lock a pair of lines that must always stay on the same slide.
3. **Balanced split over orphan lines:** When a stanza exceeds the screen limit (e.g., 6 lines where `maxLinesPerSlide = 4`), prefer a **3 + 3** balanced split over an orphan **4 + 2** or **5 + 1** split.
4. **Screen-fit measurement:** Measure line wrap count against the actual container width (`1920 × 1080` minus `safeAreaMarginPercent` on each side — now defaulting to `3%` with no `max-w-6xl` clamp) using Canvas `measureText` or a hidden measurement probe, accounting for font family, weight, and `fontSizeScale`.

### 3.2 Repeat Markers (`1x`, `2x`, etc.)
- Candidate storage model on `SongSection` (`slices/songs/contracts/song-contracts.ts`):
  ```ts
  repeatCount?: number; // optional, e.g. 2 → displays "(2x)" badge or subtle corner indicator
  ```
- Candidate rendering options (to be chosen with user input):
  - **Inline suffix:** Append `(2x)` subtly after the last line of the slide.
  - **Corner pill / badge:** Render a small translucent `2x` indicator on the live projector & preview card without shifting lyric centering.
  - **Operator-only hint:** Show `2x` only on the operator's `LiveSlideStrip` / Stage view, keeping the main congregation screen clean.
- Compatibility with Holyrics imports: detect trailing `(2x)`, `2x`, `x2` tokens during import if user confirms this matches their library format.

---

## 4. Candidate UX Flow in `SongImporterModal`

1. Operator pastes or edits lyrics in the left `Textarea`.
2. Toolbar button **"Sugerir divisão"** opens a preview diff showing:
   - Current manual slides vs. suggested balanced slides.
   - Any slides flagged as **overflow** (exceeding `maxLinesPerSlide` or wrapping beyond safe screen height).
   - Detected repeat counts (`2x`, `3x`) ready to be converted into structured `repeatCount`.
3. Operator can accept all, tweak individual breaks (add/remove blank line), or cancel without altering the original text.

---

## 5. Open Questions (Need Practical Examples from User)

1. **Real lyric examples:** Can you share 3–5 real songs from your church library that break awkwardly today (e.g., long chorus, bridge with repetitions, fast rap/verse with coupled lines)?
2. **Repeat notation:** Where should `1x` / `2x` appear — only in the operator console/stage monitor, inline at the end of the lyric line, or as a small corner badge on the main projector?
3. **Should `1x` be displayed?** Or should repeat badges only show when `repeatCount >= 2`?
4. **How do you author repeats today?** E.g. `(2x)` at the end of a stanza, `2x` on its own line, `[CORO 2x]`, or duplicating the stanza text twice?
5. **Line wrapping vs. hard font shrink:** When a single line is too long for the screen, should the splitter (a) break the line into two lines at a natural pause/comma, (b) shrink font size for that slide only, or (c) split the stanza into two slides?
6. **Keep-together syntax:** What feels most natural when marking two lines that must never be separated (e.g., empty line = allow break between blocks, single newline = prefer keeping together, special marker)?
