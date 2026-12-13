# Design & UX Contract — Slate Pro Studio Refined (`new-holyrics`)

> Canonical visual language and Pre-Flight Design Checklist for all LumenLite UI screens and components (`apps/ui`, `apps/broadcast`, `slices/*/ui`).

---

## 1. Design Philosophy: "Slate Pro Studio Refined"

LumenLite is operated in **dark church A/V booths** under live time pressure. Every pixel must prioritize legibility, calm hierarchy, and zero accidental clicks.

- **Canvas & Surfaces:** Neutral dark studio slate/zinc (`zinc-950` app canvas, `zinc-900` primary panels, `zinc-800/80` elevated cards/controls, `1px` subtle `zinc-800` / `white/10` borders).
- **Typography:** `Geist Variable` (`--font-sans`) for UI chrome and lyrics; `Geist Mono Variable` (`--font-mono`) for timers, slide counters, shortcuts, and technical metadata.
- **Icons:** Exclusively `lucide-react` at consistent stroke weight (`1.5`–`1.75`).
- **Color Semantics (Zero Traffic-Light Clutter):**
  - **Emerald (`#10B981` / `emerald-500` / `<LiveIndicator />`):** Reserved **exclusively** for "Live on Projector" (`No ar`).
  - **Sky (`sky-400` / `sky-500`):** Reserved for Workspace focus, active selection, and marquee multi-selection.
  - **Destructive (`red-500` / `rose-500`):** Reserved strictly for destructive confirmations and error states.
  - Never decorate idle buttons or lyric tags with loud rainbow colors.
- **Clean Lyric Presentation:** Strip legacy `[CORO]` / `[V1]` tags and omit noisy stanza index badges (`00`, `01`) in `SongStanzaGrid`.

---

## 2. Layout & Overflow Discipline

- **4-Column Operator Console:** Left Navigation/Catalog → Center Workspace (stanzas/slides/verses) → Right Live Preview & Output Controls (`Controles de Saída`) + Liturgy Schedule (`Roteiro Litúrgico`).
- **Flex & Grid Overflow Prevention:** Always add `min-w-0` to `flex-1` and CSS Grid children (and intermediate wrappers) whenever descendants use `truncate`, long monospace strings, inputs, or tables.
- **Virtualization:** Use `@tanstack/react-virtual` for large media or catalog grids.

---

## 3. Pre-Flight Design Checklist

Verify before merging any UI change:
1. **Primitives First:** Uses `apps/ui/src/components/ui/` (`Button`, `Input`, `Badge`, `Kbd`, `Textarea`) rather than raw unstyled HTML controls.
2. **4-State Resilience:** Every async view handles Loading, Empty, Error, and Populated states cleanly.
3. **Single Primary Action Hierarchy:** Each panel/modal has one clear primary action (`Projetar`, `Salvar`, `Importar`).
4. **Keyboard & Accessibility (WCAG 2.1 A/AA):** Interactive elements have accessible names (`aria-label` or visible label), visible focus rings, and pass `e2e/a11y.e2e.ts` (`@axe-core/playwright`) with zero violations.
5. **Ubiquitous Language:** Uses canonical domain labels (`Workspace`, `No ar`, `Controles de Saída`, `Fundo de Louvor`, `Tema Global`, `Roteiro Litúrgico`).
