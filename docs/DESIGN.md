# Design & UX Contract — Slate Pro Studio Refined (`.`)

> Canonical visual language, semantic token mapping, domain-agnostic primitive catalog, and Pre-Flight Design Checklist for all Cordis UI screens (`apps/ui`, `slices/*/ui`).

---

## 1. Design Philosophy: "Slate Pro Studio Refined"

Cordis is operated in **dark church A/V booths** under live time pressure. Every pixel must prioritize legibility, calm hierarchy, and zero accidental clicks.

- **Canvas, Surfaces & Hairlines (Obsidian Smoke / Hex-inspired):** Deep charcoal surfaces anchored to the main console (`canvas: #0f0f12`, `well: #0d0d10`, `surface: #141418`, `elevated: #1d1d22`, `hover: #27272e`, `surface-float: rgba(18,18,22,0.86)`) separated by whitespace first and **translucent hairlines** (`border: rgba(255,255,255,0.08)`, `border-strong: rgba(255,255,255,0.13)`, `border-subtle: rgba(255,255,255,0.05)`) only where independent panes meet.
- **Borderless Idle Rows & Quiet Hierarchy:** Avoid wrapping every idle verse, stanza, or schedule row in a visible 1px border (`SongStanzaGrid`, `BibleVerseGrid`, `LiturgyItemCard` use `Card variant="ghost"` when idle and `variant="muted"` on hover/focus/selection; `Card` uses `rounded-xl`). Reserve visible colored borders strictly for semantic state (`variant="positive"` emerald for Live). Keep `subtle-foreground` at `#8a8a96` or lighter to preserve WCAG AA contrast on `#16161a`.
- **Typography:** `Geist Variable` (`--font-sans`) for UI chrome and lyrics; `Geist Mono Variable` (`--font-mono`) for timers, slide counters, shortcuts, and technical metadata; micro & UI scale tokens `text-3xs` (`8px`), `text-2xs` (`10px`), `text-caption` (`11px`), `text-ui` (`13px`), with `tracking-tight` on `CardTitle` (`14px`) and `ModalHeader` (`16px`). Every custom `--text-*` token in `@theme` **must** be registered in `extendTailwindMerge` inside [`apps/ui/src/lib/utils.ts`](../apps/ui/src/lib/utils.ts) and covered by `utils.test.ts` so `cn()` never strips custom font sizes when merged with `text-*` color classes.
- **Icons (Swappable Adapter):** All UI components **must** import icons exclusively from `@ui/components/ui/icons` (`apps/ui/src/components/ui/icons.tsx`), enforced via ESLint `no-restricted-imports`. Never import directly from `lucide-react` or `@material-symbols-svg/react` outside `icons.tsx`. Currently backed by **Lucide** via `icons.tsx` with native smooth `round` caps/joins, `shape-rendering: auto` in `index.css`, and a **uniform locked `strokeWidth={1.5}`** across the entire UI (inspired by clean native consoles like Hex). Swapping libraries requires editing only `icons.tsx`. **Banned icon: `Sparkles` is permanently banned across the entire UI** — never export, import, or render `Sparkles`; always pick a concrete domain-accurate alternative (e.g. `Aperture`, `Flame`, `Layers`, `SlidersHorizontal`, `Paintbrush`).
- **Color Semantics (Zero Traffic-Light Clutter):**
  - **`live` (Emerald `#10B981` / `Card variant="positive"`):** Reserved **exclusively** for "Live on Projector" (`No ar`).
  - **`accent` (High-Contrast White `#F4F4F5` / `#FFFFFF`):** Reserved for Workspace focus, active selection, marquee multi-selection, and automation playback focus.
  - **`destructive` (Red/Rose):** Reserved strictly for destructive confirmations, blackout active, and error states.
  - **`warning` (Amber):** Reserved for cautionary alerts, fallback warnings, and reconnecting states.
  - Never decorate idle buttons or lyric tags with loud rainbow colors.
- **Zero Visual Redundancy:** Never repeat the same semantic state with two simultaneous indicators on the same surface. When a card already conveys live state via the green `variant="positive"` border (`SongSearchList`, `SongStanzaGrid`, `LiturgyItemCard`, `BibleVerseGrid`, `BibleSearchExplorer`, `SlidePreviewCard`, `TextNoteWorkspacePanel`, `MediaGridCard`), do **not** render a duplicate `<LiveIndicator />`, green badge, or pulsing icon alongside it. Reserve `<LiveIndicator />` strictly for compact inline headers or strips without a green card border.
- **Clean Lyric & Scripture Presentation:** Strip legacy `[CORO]` / `[V1]` tags and omit noisy stanza index badges (`00`, `01`) in `SongStanzaGrid`. On the projector, format Bible references cleanly (`João 3:8 · ACF`, never chapter ranges like `3:1-36 (v.8)`) as an understated typographic signature beneath the text with a subtle radial legibility scrim over photo/video backgrounds.
- **Microcopy & Linguagem Simples (Humanizer):** Textos visíveis na interface devem orientar apenas **o que o usuário pode fazer na tela**, nunca detalhes internos de implementação (`JSONC`, `Error Lens`, `Monaco`, `WebSocket`, `SQLite`, `Zod`, nomes de arquivo como `settings.json`). Prefira rótulos curtos e consistentes (ex.: `Configurações (JSON)`, `Conectado`, `Atalhos salvos`), reservando termos técnicos e URLs de esquema apenas para prompts copiáveis destinados a agentes de IA ou menus literais de terceiros (ex.: OBS Studio).

---

## 2. Semantic `@theme` Tokens & Enforced Primitives

Defined in [`apps/ui/src/index.css`](../apps/ui/src/index.css) and enforced mechanically by **`@shadcn/lint`** (`no-raw-colors`, `no-restyle`, `no-arbitrary-values`, `no-inline-styles`, `no-unknown-classes`, `require-static-classes`) and **`packages/eslint-plugin-ui-primitives`** (`no-native-controls`, `no-interactive-non-semantic`, `no-styled-surface-div`).

### Domain-Agnostic Variant Policy
- Variants and props on `apps/ui/src/components/ui/` **must always be generic** (`variant`, `size`, `tone`, `padding`, `gap`, `radius`, `border`, `active`, `interactive`, `dimmed`, `motion`, `textTone`, `textSize`, `weight`, `mono`, `reveal`).
- **Never** create domain-specific variant names such as `operator-btn`, `bible`, or `activeDanger`.
- **Never** use raw `<button>`, `<input>`, `<textarea>`, `<select>`, `<label>`, `<kbd>`, `<table>`, clickable `<div>`/`<span>`, or styled surface chrome `<div>` (`bg-*`, `border*`, `rounded-*`, `shadow-*`, `ring-*`) outside `apps/ui/src/components/ui/`.

### Primitive Catalog (`apps/ui/src/components/ui/`)
- **Controls:** `Button`, `Input`, `SearchInput`, `Textarea`, `Select`, `Checkbox`, `Switch`, `Slider`, `ColorInput`, `FileInput`, `Label`, `Field`.
- **Display:** `Badge`, `Kbd`, `LiveIndicator`, `Skeleton`, `Table` (`TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`), `EmptyState`.
- **Surfaces & Containers:** `Surface` (with horizontal-only `px-xs`/`px-sm`/`px-md` paddings for fixed-height bars so vertical padding never clips content), `Container`, `Stack`, `Separator` (`orientation`, `tone`, `thickness`, `inset`, `spacing`, `decorative`), `AspectFitFrame` (CSS Container Query ratio-locked adaptive frame supporting `16/9`, `4/3`, and `1/1`), `Card` (`CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`), `ListItem` (WCAG sibling button + `leading`/`trailing` slots), `ResizableSplitPane`.
- **Overlays & Navigation:** `Modal` (`ModalHeader` with accessible `closeLabel`, default `"Dispensar"`, `ModalBody`, `ModalFooter`), `SegmentedControl` (`SegmentedControlItem` rendered as `<button type="button">` with animated `layoutId` active pill), `ContextMenu` (`ContextMenuItem`, `ContextMenuLabel`, `ContextMenuSeparator`), `PopoverMenu` / `PopoverMenuPresence`.
- **Motion System (`apps/ui/src/components/ui/motion/`):** Backed exclusively by `motion/react` (never deprecated `framer-motion`) and guarded by ESLint `no-restricted-imports` outside `apps/ui/src/components/ui/**`. Root apps (`apps/ui`, `apps/broadcast`) wrap with `<MotionProvider>` (`MotionConfig reducedMotion="user"` + `LazyMotion features={domMax}`). Domain modules consume only encapsulated primitives (`PresencePanel`, `CollapsibleRegion`, `OverlayPresence`, `RetainedOverlay`, `AnimatedHeight`) and animated UI primitives (`Modal`, `SegmentedControl`, `Switch`, `Tooltip`, `PopoverMenuPresence`, `ContextMenu`), keeping slices free of raw animation classes. Canonical timings live in `motion/tokens.ts`:
  - `STUDIO_EASE`: `[0.22, 1, 0.36, 1]` (entries / ease-out); `STUDIO_EASE_IN`: `[0.4, 0, 1, 1]` (exits / ease-in).
  - `micro`: `110ms` (hovers, toggles, popovers) | `fast`: `160ms` (tab crossfades, `y: 4px`) | `base`: `220ms` | `overlayIn`: `240ms` | `overlayOut`: `150ms` | `ambient`: `320ms`.
  - `tabSpring`: `stiffness: 420, damping: 34, mass: 0.8` (interruptible tab indicators & `AnimatedHeight`).
  - **Composite-only & no animated `backdrop-filter`:** Never animate `backdrop-filter`/`filter: blur(...)` on full-screen modal backdrops (expensive in Tauri/WebView); keep blur static on compact translucent menus via the shared `.glass-menu` utility (`rgba(12,12,16,0.52)` + subtle top sheen, `blur(20px) saturate(160%) brightness(0.72)`, `inset 0 1px 0 rgba(255,255,255,0.14)`, micro text-shadow preserving `menu-destructive` red). Never put `backdrop-filter` directly on a `<header>` wrapper that contains dropdowns (use a sibling `-z-10` layer so dropdowns blur the workspace underneath). Add `will-change-transform` to modal dialogs, `scrollbar-gutter-stable` to scrollable `ModalBody`, and never use `transition-all` on live projector text (`ForegroundTextDisplay`).
  - **Tab & Workspace Transitions:** Use `PresencePanel mode="enter-only"` for tabs, workspace panels, and rapid interactive switches so content swaps immediately without blank exit flashes from `mode="wait"`. Place spacing utilities (`px-*`, `py-*`, `gap-*`) on an inner wrapper rather than directly on `<PresencePanel>` or `<RetainedOverlay>` (`shadcn/no-restyle`). For shared-layout tabs, key `<PresencePanel>` by structural layout mode (never individual tab ID) and animate only the changing inner element (e.g., `BlurReveal`).
  - **Performance & Troubleshooting Playbook:** See [`.agents/skills/ui-motion-perf/SKILL.md`](../.agents/skills/ui-motion-perf/SKILL.md) for CDP profiling (`rAF`, `Performance.getMetrics`, CPU `Profiler`), dev vs. production benchmarking (`vite preview`), Tailwind v4 `translate,scale` transitions, `gap-*` collapse traps, scoped query selectors (`useSettingsSelect`), GPU layer promotion, and `RefreshButton` / `useSmoothSpin` physics.
  - **Option Selectors:** Prefer `SegmentedControl` for priority/style/mode toggles so they inherit the sliding `layoutId` indicator instead of standalone toggle buttons.
  - **Stable Dialog Heights:** Modals that switch tabs/steps or load asynchronous lists must set an explicit height variant on `Modal` (`fixed-md` `h-[min(36rem,85vh)]`, `fixed-lg` `h-[80vh]`, or `fixed-xl` `h-[90vh]`), keep the dialog mounted with `<Skeleton>` during loading (avoid `if (!data) return null`), collapse conditional banners via `CollapsibleRegion`, and reserve optional `Field` hint lines (`\u00A0`) so controls never jump vertically.
  - **Single Height-Animation Owner (No Double-Animating):** Never nest `<CollapsibleRegion>` inside `<AnimatedHeight>`. Competing `ResizeObserver` height springs lag behind inner collapses and clip footer CTAs (e.g. primary submit buttons) during exit. Always assign height animation to one primitive only.
  - **Spacing Inside Collapsible Children (Zero Unmount Snap):** Never place `gap-*` on a flex container between a trigger row and a `<CollapsibleRegion>` sibling — the gap stays alive during the exit animation and snaps to `0` on unmount. Put `pt-*` **inside** the animated child so spacing collapses continuously with height, and cap expandable queues/lists with `max-h-* overflow-y-auto`.
  - **S1 Smoke Glass Surface (`.glass-liquid`) & Seamless Arrows:** Tooltips (`Tooltip`), toasts (`sonner`), and compact floating bars reuse `.glass-liquid` (`rgba(15,15,18,0.58)`, `blur(10px) saturate(150%)`, `border-white/10`, `0 16px 32px rgba(0,0,0,0.45)`). For Radix `TooltipPrimitive.Arrow`, use `.glass-liquid-arrow` with an open SVG path stroke and border-masking fill polygon — never combine `bg-*` + `rotate-45` + `border` on an SVG arrow (creates a mismatched double-box seam).
  - **Upstream Primitive Guardrails:**
    - `sonner`: style strictly through native CSS custom properties (`--normal-bg`, `--normal-text`, `--normal-border`, `--border-radius`) + `closeButton` and top-center stacking; never override `toast` layout with competing flex classes.
    - `ScrollArea` (mandatory for visible scrollable lists/panels instead of raw `overflow-y-auto`):
      - Keep `[&>div]:block! [&>div]:min-w-0!` on `ScrollAreaPrimitive.Viewport` so Radix's internal `display: table` never clips truncated text or sliders.
      - Always constrain `ScrollArea` height: either `flex-1 min-h-0` inside an `h-full min-h-0 flex-col` ancestor, OR an **explicit height** (`h-80`, `h-72`, etc.) — **never** rely on bare `max-h-*` on `ScrollArea.Root` (Radix `Viewport` ignores it and both hides the thumb and disables scrolling).
      - Keep `ScrollBar` thin (`w-1.5` / `h-1.5`), pill-shaped (`rounded-full bg-faint-foreground/70`), and hide native scrollbars inside `[data-slot="scroll-area-viewport"]`.
      - When a list uses `overflow-y-auto` inside a modal/drawer without a fixed height, place `max-h-* overflow-y-auto` on the inner container instead of `ScrollArea.Root`.
    - `Slider`: never override `flex` with responsive `*:block` (use `*:flex`, e.g. `xl:flex`).
    - `Resizable` (`react-resizable-panels` v4): percentage sizes **must** be strings (`"27%"`), never bare numbers (bare numbers are interpreted as pixels).
    - **Minimalist Scrollbars:** hide native arrow buttons globally (`*::-webkit-scrollbar-button { display: none }`).
    - **Optimistic Reordering:** update TanStack Query cache **synchronously** in `onMutate` (before clearing drag preview state, with rollback in `onError`) so consecutive swaps never flash backward.
    - **Tooltip Hygiene:** Only add `title` tooltips when hiding essential info: (1) icon-only controls with no visible text, (2) keyboard shortcuts not rendered inline, or (3) non-obvious interactions (e.g., `Shift+Clique`). Never duplicate visible button labels or `<Kbd>` badges with redundant tooltips.
    - **Tab Switch Single-Animation Owner:** Never wrap `<MediaGridPanel>` or `<PptxFilesPanel>` inside an outer `<PresencePanel>` — they own their internal content transitions, keeping toolbars and scroll containers mounted without remount jank.
    - **Stable Press Feedback:** Avoid combining `active:translate-y-px` + `active:scale-[0.97]` on wide buttons (causes subpixel text jitter); use `active:brightness-95 active:shadow-inner`. For async primary actions, prefer `StatefulButton` (`idle` / `pending` / `success` / `error`).
- **Compound Slot Convention:** Core primitives expose `data-slot` attributes (`surface`, `container`, `stack`, `button`, `card*`, `modal-*`, `segmented-control*`, `aspect-fit-stage`, `aspect-fit-frame`) for semantic composition and predictable styling boundaries.

*(Note: `apps/broadcast` remains on Tailwind v3.4 as a standalone transparent OBS overlay and is outside `@shadcn/lint` scope.)*

---

## 3. Layout, Spacing Rhythm & Overflow Discipline

- **3-Column Operator Console:** Left Navigation/Catalog → Center Workspace (stanzas/slides/verses) → Right Live Preview & Output Controls (`Controles de Saída`) + Bottom `LiveSlideStrip`.
  - Lock outer horizontal shell gutters (`px-4` / `16px`) consistently across the top header, sidebars, and bottom `LiveSlideStrip` so vertical edges align cleanly from top to bottom.
  - Center the global command/search trigger in the top header using `grid-cols-[minmax(0,1fr)_minmax(180px,1fr)_auto] xl:grid-cols-[minmax(0,1fr)_minmax(220px,auto)_minmax(0,1fr)]` (matching `OperatorTopBar.tsx`) rather than equal `1fr_auto_1fr` fighting a `shrink-0` right cluster. Below `1280px`, compact secondary labels (`Atualização`, `Cronômetro`/`Recado`/`Alerta`, `Ctrl K` badge) to `hidden xl:inline` so the right cluster never pushes leftward over the search bar at `1024px–1152px`. Always add `min-w-0` on shrinking grid children.
- **Minimalist Obsidian Smoke Dialogs (Consistent Framing, No Nested Cards, No Stacked Modals):** Floating `Modal` dialogs sit above a subtle `bg-backdrop backdrop-blur-sm` scrim on a crisp `rounded-xl` Obsidian Smoke shell (`bg-surface/94 backdrop-blur-xl`, `border-border`, `.modal-specular-shell`). `ModalHeader` and `ModalFooter` default to **transparent with a uniform subtle hairline** (`bordered = true`, `tone = 'transparent'`, `border-border-subtle`) so every dialog shares identical chrome framing without harsh solid header bars. Never wrap inner modal sections in nested bordered cards, never stack a `<Modal>` over another open `<Modal>` (swap views cleanly in place), omit redundant `Fechar` buttons on auto-saved/read-only dialogs, and prefer generous whitespace (`gap-6`) over internal horizontal rules. Command-first dialogs (`BibleStudioModal`, `SpotlightDialog`) may integrate search directly into the top bar instead of stacking a separate title bar above a search bar.
- **Shared Modal Horizontal Rail (`px-5`):** Every full-width band inside a `Modal` (`ModalHeader`, search bar, toolbar, `ModalFooter`, and primary pane content text edges) **must** share the same `px-5` (`20px`) horizontal gutter (`Surface padding="bar-lg"` / `padding="lg"`). Never mix `px-3` (`bar-sm`), `px-4` (`bar-md`), and `px-5` (`bar-lg`) vertically inside the same dialog.
  - When wrapping interactive rows in padded `Card` containers inside a scroll list, account for the card's own padding + border so the **visible content edge** (e.g., verse number, song title) aligns flush with the modal's `px-5` rail rather than drifting inward by 3–4px.
  - In split-column grids separated by a vertical divider (`border-l`), apply **left-only** padding (`pl-*`) to the right column — **never** symmetric `px-*`, which silently narrows the right column and pulls its scrollbar inward from the parent rail.
- **Modal Header & Toolbar Balance:**
  - Inside wide modals, keep title + description anchored left and group secondary controls (`Select`s, utility buttons) **right-aligned beside the close button** rather than floating mid-header with large horizontal dead gaps.
  - Keep chapter/section toolbars to **one balanced row** whenever controls fit comfortably; avoid splitting into two sparse rows with >250px trailing voids.
- **Scrollable Matrix & Active Selection Hygiene:**
  - Reserve consistent right-edge space (matching scrollbar width / `scrollbar-gutter: stable`) on stacked scrollable lists so right edges align with fixed controls above them.
  - Always auto-scroll the active item (e.g., selected Bible book, chapter, or verse) into view on open and selection change. Avoid sizing split panes so a section heading (e.g., `NOVO TESTAMENTO`) renders at the bottom clip boundary with zero rows visible beneath it.
- **Comfortable Control Density, Height Harmony & Left Alignment:**
  - Primary modal/panel search inputs use `SearchInput size="default"` (`h-8 px-3 text-xs`); compact toolbars/filters use `size="sm"` (`h-7`).
  - Toolbar action buttons use `Button size="default"` (`h-8 px-3 text-ui`), mobile/remote tab buttons use `Button size="touch"` (`h-11 px-4 text-sm`), and icon steppers use `size="icon-sm"` (`h-7 w-7`); avoid mixing `24px`, `28px`, and `32px` controls within the same horizontal bar.
  - Floating dialogs (`Modal`) sit above the canvas on Obsidian Smoke (`bg-surface/94 backdrop-blur-xl`) with `border-border`, `rounded-xl`, and `p-5` body padding.
  - Avoid dense `xs` (`h-6`) buttons and `gap-0.5` grids for primary navigation matrices — prefer `size="sm"` (`h-7`) with at least `gap-1` (`4px`) and section gaps of `gap-2`–`gap-3`.
  - Keep icon `strokeWidth` strictly locked to `1.5` everywhere via `@ui/components/ui/icons`; **never** pass ad-hoc `strokeWidth={1.75}` overrides inside slice components (`AdaptedIcon` silently discards `_strokeWidth`; 70 legacy dead overrides remain across 36 files pending cleanup).
  - Align items flush-left (`justify-start`) inside labelled grids so section headings (`Label uppercase`) and interactive buttons share one crisp left vertical axis, matching the horizontal padding offset between heading text and button text.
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
6. **Motion & Frame-Level Integrity:** Verify animated collapses/modals with CDP screencast or `requestAnimationFrame` bounds checks (`clippedFrames: 0`), single height-animation owner, zero `gap` snap on unmount, and seamless glass surfaces/arrows.
