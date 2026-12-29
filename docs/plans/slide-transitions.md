# Spec: Configurable Slide Transitions (Two-Profile System)

> **Status:** Approved — implementation in progress.
> **Origin:** Backlog item in [`docs/notes/notes.md`](../notes/notes.md) and `/grill-me` decisions.

---

## 1. Goals & Non-Goals

### Goals
- Provide **two independent transition profiles** in `ProjectionThemeModal`:
  1. **Letras, Bíblia & Texto (`textTransition` / `textTransitionMs`):** `'none' | 'fade' | 'slide' | 'zoom' | 'blur'` (default `'fade'`, `220ms`).
  2. **PPTX/PDF & Imagens (`mediaTransition` / `mediaTransitionMs`):** `'none' | 'fade' | 'slide' | 'zoom' | 'curtain' | 'iris' | 'cube'` (default `'fade'`, `320ms`).
- Keep live performance smooth on low-power church PCs and Tauri WebViews.
- Respect `performance.disableProjectorTransitions` and `prefers-reduced-motion: reduce`.
- Always mirror the text profile in `apps/broadcast`.

### Non-Goals
- Destructive/dramatic presets (`burn`, `rip`, `shatter`, `glitch`, `genie`, `stage`, `random`).
- Easing curve selector in the UI (each preset uses a tuned easing curve).
- Per-slide custom transition overrides.
- Transitions on operator preview thumbnails (`LiveSlideStrip`, grids).

---

## 2. Contract (`slices/navigation/contracts/projector-contracts.ts`)

```ts
export const TextSlideTransitionSchema = z.enum(['none', 'fade', 'slide', 'zoom', 'blur']);
export const MediaSlideTransitionSchema = z.enum(['none', 'fade', 'slide', 'zoom', 'curtain', 'iris', 'cube']);

// Added to GlobalThemeConfigSchema & ProjectorDisplayConfigSchema:
textTransition: TextSlideTransitionSchema.default('fade'),
textTransitionMs: z.number().int().min(80).max(1000).default(220),
mediaTransition: MediaSlideTransitionSchema.default('fade'),
mediaTransitionMs: z.number().int().min(80).max(1000).default(320),
```

- `mergeProjectorWithTheme` (`BR-OPS-03`) inherits all four fields when `projectorConfig` equals `DEFAULT_PROJECTOR_CONFIG`.

---

## 3. Behavior Rules (Resolved Decisions)
1. **Same item sequential step:** Use the configured profile preset and direction (`next` / `prev`) from `slideIndex` delta.
2. **Cross-mode / cross-item change (`SONG` ↔ `BIBLE` ↔ `PPTX`):** Always use smooth `'fade'`.
3. **Non-sequential jump via `LiveSlideStrip` (`|delta| > 1`):** Use smooth `'fade'`.
4. **Blackout / Clear:** Keep their own smooth transitions.
5. **Holyrics import mapping:** Map known transition names to valid presets; unknown names fall back to `'fade'`.
6. **Hard constraint:** Never use `transition-all` on `ForegroundTextDisplay`. Animate only `opacity`, `transform`, `clip-path` (`curtain`/`iris`), and `filter: blur` strictly when preset is `'blur'`.

---

## 4. UI Surface (`ProjectionThemeModal` → `ThemeTransitionsSection`)
- Compact two-profile layout inside the global theme modal:
  - Profile selector (Text vs. PPTX/Images) or two clean rows.
  - Preset selector + duration `Slider` (`80–1000ms`, disabled when `'none'`).
  - Live 16:9 mini preview with `"Testar transição"` button.
