# Modal Redesign Decisions & Guidelines — Obsidian Smoke

This document records the minimalist **"Obsidian Smoke"** modal design system adopted across Cordis (superseding the earlier Round 8 Option C Warm Studio Zinc experiment).

---

## 1. Core Minimalist Guidelines

1. **Obsidian Smoke Surface Hierarchy (Anchored to `#0f0f12`)**
   - Re-anchored modal surfaces directly to the main operator console (`#0f0f12`) so dialogs feel native to Cordis rather than heavy gray frames:
     - **Modal Shell:** `bg-surface/94 backdrop-blur-xl` (`--color-surface: #141418`), `rounded-xl`, `1px` hairline `rgba(255,255,255,0.08)`, and `.modal-specular-shell` top rim.
     - **Recessed Well (Reading Pane / Slide Grid / Canvas / Monaco):** `--color-well: #0d0d10` — calm ~4% luminance step with zero patchwork contrast flips.
     - **Elevated / Hover Controls:** `--color-elevated: #1d1d22` / `--color-hover: #27272e`.
     - **Floating Glass Bars & Drawers:** `.glass-liquid` / `--color-surface-float: rgba(18, 18, 22, 0.86)`.
     - **Primary CTA:** Crisp `#f4f4f5` (`#09090b` text), strictly one decisive action per modal.

2. **Borderless Chrome & Whitespace-Led Hierarchy**
   - `ModalHeader` and `ModalFooter` default to `bordered = false` and `tone = 'transparent'`, melting cleanly into the dialog shell.
   - Hairlines (`rgba(255,255,255,0.05–0.08)`) are reserved for genuine structural boundaries (e.g., split panes or full-bleed canvas edges), never between form sections or table rows.
   - Idle controls use `ghost` / `subtle` variants instead of outlined boxes; auto-saved and read-only modals omit redundant `Fechar` footer buttons.

---

## 2. Decisions Per Modal

- **`Bíblia Sagrada` (`BibleStudioModal`):** Unified command-first top bar (search input + version selects + `Versões` + `×`), calm chapter/range bar above the reading well, borderless 3-click navigator (`basis-3/5` / `basis-2/5` without internal dividers or loud white chapter blocks), and `+ Roteiro` / `Projetar` anchored in the bottom action bar.
- **`Editar Música` (`SongImporterModal` / `SongEditorTab`):** Asymmetric 5/7 split on the unified obsidian shell, tighter `w-24` background carousel, `ScrollArea` on the 16:9 slide preview grid, and deduplicated slide count.
- **`Automações` (`AutomationModal` / `AutomationFlowsDrawer` / `AutomationCanvasToolbar`):** Replaced the fixed 224px sidebar with a slim animated left `SideDrawer` (`AutomationFlowsDrawer`) toggled from the header, showing each flow's `Switch` (active/paused) plus last execution status (`Sucesso` / `Falha` / `Ignorado`) and timestamp. Unified canvas controls into a `.glass-liquid` pill and swapped `ObsConnectionModal` in-place so modals never stack.
- **`Monitores & Projetor` (`MonitorConfigModal`):** Removed all 4 horizontal dividers and boxed buttons; adaptive 1-col/2-col monitor grid; moved `Abrir Tema` to the footer beside `Restaurar padrões`, dropped redundant `Fechar`, and balanced calibration into a borderless `well` D-pad + 2×2 slider grid.
- **`Atalhos de Teclado` (`KeymapModal`):** Replaced the 4-layer nested bordered table with a Spotlight-style borderless list grouped by scope (`Projeção & Global`, `Console do Operador`) under full-width inline search.
- **`Tema da Projeção` (`ProjectionThemeModal`):** Switched to a fixed-height 2-tab layout (`Fundos` / `Tipografia`) with flattened borderless pickers and a balanced 2-column typography grid.
- **Compact & Utility Modals (`SettingsModal`, `RemotePairingModal`, `CliAccessModal`, `StageControlModal`, `DiagnosticsModal`, `TrashModal`, `QuickTextModal`, `BibleDownloadModal`, `DialogHost`, `SpotlightDialog`):** Flattened nested bordered cards into clean recessed `well` groups or borderless lists, removed leftover `strokeWidth={1.75}` overrides, and fixed nested `AnimatedHeight` + `CollapsibleRegion` in `BibleDownloadModal`.
