# Plan: `@shadcn/lint`, Anti-Shortcut UI Primitives Plugin & Domain-Agnostic Primitives

## Goal
Introduce a 3-layer UI design-system governance architecture in `new-holyrics/` (`slices/*/ui/**` and `apps/ui/src/**`, excluding Tailwind v3.4 `apps/broadcast/**`):

1. **`@shadcn/lint` (ESLint 10, Tailwind v4):** Enforce semantic `@theme` color tokens, typography scale, `no-restyle`, `no-arbitrary-values`, `no-inline-styles`, `no-unknown-classes`, and `require-static-classes` with agent-actionable diagnostics.
2. **Local ESLint plugin (`packages/eslint-plugin-ui-primitives`):** Ban native HTML controls (`<button>`, `<input>`, `<textarea>`, `<select>`, `<label>`, `<kbd>`, `<table>`), clickable non-semantic `<div>`/`<span>`, and raw surface-chrome classes on `<div>`/`<section>`/`<aside>`/`<header>`/`<footer>`/`<nav>`/`<article>` outside `apps/ui/src/components/ui/**`.
3. **Domain-Agnostic UI Primitives (`apps/ui/src/components/ui/`):** Provide clean, generic, CVA-typed primitives and layout/surface containers (`variant`, `size`, `tone`, `padding`, `gap`, `radius`, `border`) with zero domain-specific variant names, preserving 100% of the Slate Pro Studio visual design while standardizing `AutomationModal` and cleaning all UI screens.

## Approved Dependency
- **`@shadcn/lint`** (`devDependency` in `new-holyrics/package.json`), installed with `bun add -D @shadcn/lint`.

## Semantic `@theme` Tokens (`apps/ui/src/index.css`)
Map the existing Slate Pro Studio palette 1:1 to semantic CSS variables:
- **Micro typography:** `--text-3xs` (`0.5rem`), `--text-2xs` (`0.625rem`), `--text-caption` (`0.6875rem`).
- **Surfaces & Borders:** `canvas` (`#09090b`), `surface` (`#18181b`), `elevated` (`#27272a`), `hover` (`#3f3f46`), `border` (`#27272a`), `border-strong` (`#3f3f46`), `border-focus` (`#52525b`), `border-subtle` (`rgba(255,255,255,0.1)`), `backdrop` (`rgba(0,0,0,0.78)`), `scrim` (`#000000`).
- **Foreground & Primary:** `foreground`, `foreground-strong`, `foreground-secondary`, `foreground-soft`, `muted-foreground`, `subtle-foreground`, `faint-foreground`, `primary`, `primary-hover`, `primary-foreground`.
- **Semantic Status & Accents:** `accent`/`accent-strong`/`accent-soft`/`accent-foreground` (sky), `live`/`live-foreground`/`live-soft` (emerald), `destructive`/`destructive-strong`/`destructive-foreground`/`destructive-soft` (red/rose), `warning`/`warning-foreground`/`warning-soft` (amber), `info`/`info-foreground` (purple).

## Generic Primitive Catalog (`apps/ui/src/components/ui/`)
- **Existing (generalized to semantic tokens & generic variants):** `Button`, `Input`, `SearchInput`, `Textarea`, `Badge`, `Kbd`, `LiveIndicator`, `ResizableSplitPane`.
- **New Controls:** `Select`, `Checkbox`, `Slider`, `ColorInput`, `FileInput`, `Label`, `Field`, `Table` (`TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`).
- **New Surfaces & Containers:** `Surface`, `Container`, `Stack`, `Card` (`CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`), `ListItem`, `Modal` (`ModalHeader`, `ModalTitle`, `ModalDescription`, `ModalBody`, `ModalFooter`), `SegmentedControl` (`SegmentedControlItem`), `ContextMenu` (`ContextMenuItem`, `ContextMenuSeparator`, `ContextMenuLabel`), `EmptyState`, `PopoverMenu`.

## `AutomationModal` Standardization (Pilot)
- Replace custom backdrop/shell/header with `<Modal size="full" height="fixed-xl">` and `<ModalHeader>` matching `StageControlModal`/`DiagnosticsModal` (`bg-surface`, clean icon, close button with `aria-label="Fechar"`).
- Replace bright `bg-sky-500` tabs with calm `<SegmentedControl>` (`elevated` active item).
- Remove traffic-light rainbow text colors (`amber`/`emerald`/`purple`) on idle toolbar buttons (`docs/DESIGN.md`); use `<Button variant="secondary" size="xs">` + single primary CTA `<Button variant="default" size="sm">`.
- Replace clickable flow `<div>`s with WCAG-compliant `<ListItem>` (`leading={<Checkbox />}`, `onSelect`, `trailing={<Button />}`), native inputs/selects/labels with `<Field>`, `<Input>`, `<Select>`, and inline context menu with `<ContextMenu>`.

## Verification Criteria
- `make check` exits `0` (`tsc --noEmit`, `biome format`, `eslint` with all `@shadcn/lint` & `ui-primitives/*` rules as `error`, `fallow`, `bun test`).
- `make build` exits `0` (Vite + Tailwind v4 build).
- `make test-e2e` exits `0` (Playwright operator flows + `@axe-core/playwright` WCAG 2.1 A/AA zero violations).
