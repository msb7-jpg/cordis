# Design & UX Contract — Slate Pro Studio Refined (`new-holyrics`)

> Canonical visual language, semantic token mapping, domain-agnostic primitive catalog, and Pre-Flight Design Checklist for all LumenLite UI screens (`apps/ui`, `slices/*/ui`).

---

## 1. Design Philosophy: "Slate Pro Studio Refined"

LumenLite is operated in **dark church A/V booths** under live time pressure. Every pixel must prioritize legibility, calm hierarchy, and zero accidental clicks.

- **Canvas & Surfaces:** Neutral dark studio slate/zinc mapped to semantic `@theme` tokens (`canvas`, `surface`, `elevated`, `hover`, `border`, `border-subtle`).
- **Typography:** `Geist Variable` (`--font-sans`) for UI chrome and lyrics; `Geist Mono Variable` (`--font-mono`) for timers, slide counters, shortcuts, and technical metadata; micro scale tokens `text-3xs` (`8px`), `text-2xs` (`10px`), `text-caption` (`11px`). Every custom `--text-*` token in `@theme` **must** be registered in `extendTailwindMerge` inside [`new-holyrics/apps/ui/src/lib/utils.ts`](../new-holyrics/apps/ui/src/lib/utils.ts) and covered by `utils.test.ts` so `cn()` never strips custom font sizes when merged with `text-*` color classes.
- **Icons:** Exclusively `lucide-react` at consistent stroke weight (`1.5`–`1.75`).
- **Color Semantics (Zero Traffic-Light Clutter):**
  - **`live` (Emerald `#10B981` / `<LiveIndicator />`):** Reserved **exclusively** for "Live on Projector" (`No ar`).
  - **`accent` (Sky `#38BDF8` / `#0EA5E9`):** Reserved for Workspace focus, active selection, and marquee multi-selection.
  - **`destructive` (Red/Rose):** Reserved strictly for destructive confirmations, blackout active, and error states.
  - **`warning` (Amber):** Reserved for cautionary alerts, fallback warnings, and reconnecting states.
  - Never decorate idle buttons or lyric tags with loud rainbow colors.
- **Clean Lyric Presentation:** Strip legacy `[CORO]` / `[V1]` tags and omit noisy stanza index badges (`00`, `01`) in `SongStanzaGrid`.

---

## 2. Semantic `@theme` Tokens & Enforced Primitives

Defined in [`new-holyrics/apps/ui/src/index.css`](../new-holyrics/apps/ui/src/index.css) and enforced mechanically by **`@shadcn/lint`** (`no-raw-colors`, `no-restyle`, `no-arbitrary-values`, `no-inline-styles`, `no-unknown-classes`, `require-static-classes`) and **`packages/eslint-plugin-ui-primitives`** (`no-native-controls`, `no-interactive-non-semantic`, `no-styled-surface-div`).

### Domain-Agnostic Variant Policy
- Variants and props on `apps/ui/src/components/ui/` **must always be generic** (`variant`, `size`, `tone`, `padding`, `gap`, `radius`, `border`, `active`, `interactive`, `dimmed`, `motion`, `textTone`, `textSize`, `weight`, `mono`, `reveal`).
- **Never** create domain-specific variant names such as `operator-btn`, `bible`, or `activeDanger`.
- **Never** use raw `<button>`, `<input>`, `<textarea>`, `<select>`, `<label>`, `<kbd>`, `<table>`, clickable `<div>`/`<span>`, or styled surface chrome `<div>` (`bg-*`, `border*`, `rounded-*`, `shadow-*`, `ring-*`) outside `apps/ui/src/components/ui/`.

### Primitive Catalog (`apps/ui/src/components/ui/`)
- **Controls:** `Button`, `Input`, `SearchInput`, `Textarea`, `Select`, `Checkbox`, `Switch`, `Slider`, `ColorInput`, `FileInput`, `Label`, `Field`.
- **Display:** `Badge`, `Kbd`, `LiveIndicator`, `Skeleton`, `Table` (`TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`), `EmptyState`.
- **Surfaces & Containers:** `Surface` (with horizontal-only `px-xs`/`px-sm`/`px-md` paddings for fixed-height bars so vertical padding never clips content), `Container`, `Stack`, `AspectFitFrame` (CSS Container Query ratio-locked adaptive frame supporting `16/9`, `4/3`, and `1/1`), `Card` (`CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`), `ListItem` (WCAG sibling button + `leading`/`trailing` slots), `ResizableSplitPane`.
- **Overlays & Navigation:** `Modal` (`ModalHeader` with accessible `closeLabel`, default `"Dispensar"`, `ModalBody`, `ModalFooter`), `SegmentedControl` (`SegmentedControlItem` rendered as `<button type="button">`), `ContextMenu` (`ContextMenuItem`, `ContextMenuLabel`, `ContextMenuSeparator`), `PopoverMenu`.
- **Compound Slot Convention:** Core primitives expose `data-slot` attributes (`surface`, `container`, `stack`, `button`, `card*`, `modal-*`, `segmented-control*`, `aspect-fit-stage`, `aspect-fit-frame`) for semantic composition and predictable styling boundaries.

*(Note: `apps/broadcast` remains on Tailwind v3.4 as a standalone transparent OBS overlay and is outside `@shadcn/lint` scope.)*

---

## 3. Layout & Overflow Discipline

- **3-Column Operator Console:** Left Navigation/Catalog → Center Workspace (stanzas/slides/verses) → Right Live Preview & Output Controls (`Controles de Saída`) + Bottom `LiveSlideStrip`.
- **Flex & Grid Overflow Prevention:** Always add `min-w-0` to `flex-1` and CSS Grid children (and intermediate wrappers) whenever descendants use `truncate`, long monospace strings, inputs, or tables.
- **Virtualization:** Use `@tanstack/react-virtual` for large media or catalog grids.

---

## 4. Pre-Flight Design Checklist

Verify before merging any UI change:
1. **Primitives & Tokens First:** Uses `apps/ui/src/components/ui/` and semantic `@theme` tokens with zero `shadcn/*` or `ui-primitives/*` ESLint errors.
2. **4-State Resilience:** Every async view handles Loading (`Skeleton`), Empty (`EmptyState`), Error, and Populated states cleanly.
3. **Single Primary Action Hierarchy:** Each panel/modal has one clear primary action (`Button variant="default"`).
4. **Keyboard & Accessibility (WCAG 2.1 A/AA):** No nested interactive controls (`ListItem` slots), visible focus rings, accessible names, and zero violations in `e2e/a11y.e2e.ts` (`@axe-core/playwright`).
5. **Ubiquitous Language:** Uses canonical domain labels (`Workspace`, `No ar`, `Controles de Saída`, `Fundo de Louvor`, `Tema Global`, `Roteiro Litúrgico`).
