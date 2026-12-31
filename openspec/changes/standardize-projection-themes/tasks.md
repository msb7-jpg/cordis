# Tasks

## 1. Standardize Theme Modal & Background Picker

- [ ] 1.1 Simplify `slices/navigation/ui/components/ThemeBackgroundPicker.tsx` to remove the `STUDIO_COLOR_PRESETS` strip (`Preto`, `Ardósia`, `Marinho`, `Índigo`, `Floresta`, `Vinho`) and redundant inline `Padrão Escuro` header clutter, keeping a standardized `16/9` grid, single fallback `<ColorInput>`, folder open, and import button; verify modal height stays stable (`fixed-lg`) and stays `<= 200` lines
- [ ] 1.2 Remove the `Criar Fundo` footer button and `Transições` tab from `slices/navigation/ui/components/ProjectionThemeModal.tsx` (coordinate with `debloat-settings-keymap-and-transitions` and `bundle-webgl-backgrounds-dev-exporter` if not already removed) leaving only `Fundos` and `Tipografia`; verify no dead imports remain via `bun run check`
- [ ] 1.3 Replace the unconditional `<Film>` icon in `ThemeBackgroundPicker.tsx:158-162` for non-`IMAGE` items with the shared video-thumbnail image + fallback helper (`useVideoThumbnailFallback`); add a unit test verifying video items request their thumbnail and fall back to `<Film>` only on error (`bun test slices/navigation`)

## 2. Docs & E2E Verification

- [ ] 2.1 Update `docs/DESIGN.md`, `docs/FLOWS.md`, and `e2e/operator-console.e2e.ts` (`projection-theme-modal` test) to assert clean `Fundos`/`Tipografia` tabs, absence of preset strip bloat, and theme save persistence; verify `make check` and `make test-e2e` exit `0`

## Workflow follow-up

- Archive the change after implementation and review pass.
