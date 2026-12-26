# Spec: Configurable Slide Transitions

> **Status:** Draft specification only — no implementation code in round 3.
> **Origin:** Backlog item in [`docs/notes/notes.md`](../notes/notes.md) requesting selectable slide transitions (alongside backgrounds) and testing multiple transition types.

---

## 1. Goals & Non-Goals

### Goals
- Allow operators to choose a slide transition style and duration per projection theme (`ProjectionThemeModal`).
- Support an initial set of clean, GPU-composited transition presets: `'none'`, `'fade'`, `'slide'`, `'zoom'`.
- Apply transitions consistently in both the **Projector** (`apps/ui` / `ForegroundTextDisplay`) and **Broadcast** (`apps/broadcast`) outputs.
- Keep live performance smooth on low-power church PCs and Tauri WebViews.

### Non-Goals
- 3D flips, shader wipes, or animated `filter: blur(...)` transitions.
- Per-slide custom transition overrides (theme-level only for v1).
- Changing background crossfade behavior (`videoCrossfadeDurationMs` remains independent).

---

## 2. Proposed Contract Changes (`slices/navigation/contracts/projector-contracts.ts`)

```ts
export const SlideTransitionSchema = z.enum(['none', 'fade', 'slide', 'zoom']);
export type SlideTransition = z.infer<typeof SlideTransitionSchema>;

// Added to ProjectorConfigSchema, GlobalThemeSchema, and DEFAULT_PROJECTOR_CONFIG:
slideTransition: SlideTransitionSchema.default('fade'),
slideTransitionMs: z.number().min(80).max(1000).default(220),
```

- Existing persisted themes without these fields gracefully default to `slideTransition: 'fade'` and `slideTransitionMs: 220` via Zod defaults.
- Update `mergeProjectorWithTheme` (`BR-OPS-03`) to inherit `slideTransition` and `slideTransitionMs` only when `projectorConfig` still equals `DEFAULT_PROJECTOR_CONFIG`.

---

## 3. Transition Specifications & Engineering Constraints

| Preset | Enter (`initial → animate`) | Exit (`exit`) | Notes |
|---|---|---|---|
| `none` | Instant mount | Instant unmount | Zero overhead; ideal for rapid responsive readings. |
| `fade` | `opacity: 0 → 1` | `opacity: 1 → 0` | Subtle crossfade (`mode="sync"` or overlapping layer to avoid blank gap). |
| `slide` | `opacity: 0, x: 16px → 0` (forward) / `-16px → 0` (prev) | `opacity: 0, x: -16px` / `+16px` | Needs slide direction hint (`slideIndex` delta) so Back slides left→right. |
| `zoom` | `opacity: 0, scale: 0.97 → 1` | `opacity: 0, scale: 1.02` | Subtle depth feel without disorienting text scaling. |

### Hard Constraints
- **Never use `transition-all` on live projector text** (`ForegroundTextDisplay` — enforced by `AGENTS.md`).
- **Composite-only properties:** Animate only `opacity` and `transform` (`translate3d`, `scale`). Never animate `width`, `height`, `padding`, `margin`, or `filter: blur`.
- **No blank frame between slides:** Overlap outgoing and incoming text layers briefly during `fade`/`slide`/`zoom` so lyrics never flash dark mid-transition.
- **Reduced motion:** Respect `prefers-reduced-motion: reduce` by forcing `'none'` behavior when enabled (except explicit operator preview if desired).
- **Broadcast compatibility (`apps/broadcast`):** `apps/broadcast` uses Tailwind v3.4 and has `MotionProvider`; implement the same transition wrapper inside a shared primitive or lightweight CSS/motion component obeying `transition-opacity` / `transition-transform`.
- **Operator preview thumbnails:** Preview cards in `LiveSlideStrip` and editor grids must NOT run slide transitions.

---

## 4. UI Surface (`ProjectionThemeModal`)

- Add a **"Transição entre Slides"** section beside background/typography settings:
  - `SegmentedControl` for `'none' | 'fade' | 'slide' | 'zoom'` (`Sem transição`, `Esmaecer`, `Deslizar`, `Zoom`).
  - `Slider` for `slideTransitionMs` (`80ms – 1000ms`, disabled when `slideTransition === 'none'`).
  - Live mini preview box allowing the operator to click `"Testar transição"` with two sample lyric lines.

---

## 5. Open Questions

1. **Holyrics import mapping:** How does Holyrics encode slide transition types and durations in exported theme `.json`/`.xml` files (`slices/holyrics-import/daemon/holyrics-mappers.ts`)? Should unmapped legacy transition names fall back to `'fade'` or `'none'`?
2. **Same-song vs. item change:** Should switching from a song to a Bible verse (different `mode`) use the same `slideTransition`, or always `'fade'`?
3. **Direction on wrap/jump:** When jumping non-sequentially via `NAV_GOTO` (e.g., slide 1 → slide 5 or 5 → 2), compare `nextIndex > prevIndex` for `'slide'` direction. Should jumping via `LiveSlideStrip` fade instead of sliding?
4. **Blackout / Clear:** Should `CLEAR_SCREEN` and `Blackout` always fade smoothly or respect `'none'`?

---

## 6. Test Plan

- **Contract unit tests:** Validate `SlideTransitionSchema` values, bounds of `slideTransitionMs` (`80..1000`), Zod defaults for legacy themes, and `mergeProjectorWithTheme` inheritance (`BR-OPS-03`).
- **Component tests (`happy-dom`):** Verify `ForegroundTextDisplay` renders the correct transition mode without `transition-all`, skips exit gaps, and handles rapid consecutive `NAV_NEXT` clicks cleanly.
- **Broadcast tests:** Verify `apps/broadcast` applies configured transition preset and duration from synced state.
- **Playwright E2E:** Open `ProjectionThemeModal`, select `'slide'` and `'fade'`, save, verify persistence across reload, and assert projector output updates without layout shift or console errors.
