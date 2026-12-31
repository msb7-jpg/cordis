# Proposal

## Why

As shown in `docs/notes/bloat-options.png`, the `Tema da Projeção` modal currently mixes too many competing background controls in one header/toolbar — a `Presets:` strip (`Preto`, `Ardósia`, `Marinho`, `Índigo`, `Floresta`, `Vinho`), `Padrão Escuro` toggle, inline `Cor` swatch, folder/import buttons, a `Transições` tab, and a `Criar Fundo` footer button. Standardizing the modal around clean, predictable theme basics makes configuring projection themes faster and consistent with the rest of Cordis.

## What Changes

- Simplify and standardize `ProjectionThemeModal` and `ThemeBackgroundPicker`:
  - Remove the `Presets:` color strip (`STUDIO_COLOR_PRESETS`: `Preto`, `Ardósia`, `Marinho`, `Índigo`, `Floresta`, `Vinho`) and redundant inline `Padrão Escuro` label bloat.
  - Consolidate basic theme controls (default background selection, clean color fallback picker, folder open, import) into a consistent, standardized header/grid layout without visual clutter.
  - Remove the `Criar Fundo` footer button (coordinated with `bundle-webgl-backgrounds-dev-exporter`) and remove the `Transições` tab (coordinated with `debloat-settings-keymap-and-transitions`), leaving focused `Fundos` and `Tipografia` tabs.
  - Standardize card aspect ratio (`16/9`), selection check badge, hover/delete affordance, and video thumbnail rendering (removing the unconditional `<Film>` placeholder in `ThemeBackgroundPicker.tsx:158-162`).
- Keep `GlobalThemeConfig` persistence compatible with existing `settings.json` themes (defaulting cleanly when no custom background is selected).

## Capabilities

### New Capabilities
- `projection-theme-configuration`: Standardized, minimal projection theme dialog covering only core background selection (media or basic fallback color) and typography settings.

### Modified Capabilities
<!-- None — no existing specs under openspec/specs/. -->

## Impact

- **UI**: `slices/navigation/ui/components/ProjectionThemeModal.tsx`, `slices/navigation/ui/components/ThemeBackgroundPicker.tsx`, `slices/navigation/ui/components/OutputMonitorPanel.tsx` (if modal props simplify).
- **Coordination**: Cross-references `debloat-settings-keymap-and-transitions` (removes `Transições` tab) and `bundle-webgl-backgrounds-dev-exporter` (removes `Criar Fundo` button and `ShaderStudioModal` mount).
- **Docs & Tests**: `docs/DESIGN.md`, `docs/FLOWS.md`, and `e2e/operator-console.e2e.ts` (updates `projection-theme-modal` assertions).
