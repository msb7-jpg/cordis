# Design

## Context

See `proposal.md` and `docs/notes/bloat-options.png`. Current state:
- `slices/navigation/ui/components/ProjectionThemeModal.tsx` (175 lines) hosts 3 tabs (`Fundos`, `Tipografia`, `Transições`) and a `Criar Fundo` footer button mounting `<ShaderStudioModal>`.
- `slices/navigation/ui/components/ThemeBackgroundPicker.tsx` (200 lines) renders:
  - `STUDIO_COLOR_PRESETS` (`Preto`, `Ardósia`, `Marinho`, `Índigo`, `Floresta`, `Vinho`) as a `Presets:` strip.
  - Inline `Padrão Escuro` button (`allowNoneLabel`), `<ColorInput>` (`Cor`), folder button, and `Importar` button.
  - Background grid where non-`IMAGE` items unconditionally render `<Film>` (lines 158–162) with no thumbnail lookup or `useVideoThumbnailFallback`.
- Note: Coordinate order with `debloat-settings-keymap-and-transitions` (removes `Transições` tab) and `bundle-webgl-backgrounds-dev-exporter` (removes `Criar Fundo` footer button).

## Goals / Non-Goals

**Goals:**
- Reduce visual and conceptual clutter in `ProjectionThemeModal` / `ThemeBackgroundPicker` so operators see clean, standardized theme controls.
- Ensure video/WebM background cards display real cached thumbnails (with graceful `<Film>` fallback only when unavailable).
- Keep `ProjectionThemeModal` height stable (`fixed-lg`) between `Fundos` and `Tipografia` tabs.

**Non-Goals:**
- Adding new preset palettes, shader parameters, or gradient builders.
- Redesigning the `Tipografia` tab controls beyond maintaining consistent header/footer spacing.

## Decisions

1. **Remove `STUDIO_COLOR_PRESETS` bar; retain a single clean fallback `<ColorInput>` + `Usar cor sólida / Padrão` control**:
   - *Rationale*: As highlighted in `bloat-options.png`, the 6-item `Presets:` strip plus `Padrão Escuro` plus `Cor` swatch compete visually with the actual background media grid. Keeping one clean color swatch and one standardized "none / default" card inside the grid matches `MediaThumbCard` conventions and clears the toolbar.

2. **Reuse `useVideoThumbnailFallback` / `getMediaThumbUrl` in `ThemeBackgroundPicker`**:
   - *Rationale*: Instead of duplicating thumbnail resolution or rendering hardcoded `<Film>`, share the same image+error→client-frame fallback pattern used by `MediaGridCard.tsx` (extracting a small shared `MediaVideoThumb` primitive or helper if reused across `ThemeBackgroundPicker`, `LiveSlideThumbCard`, `SongBackgroundCarousel`, and `SlidePreviewCard` — avoiding semantic duplication!).

3. **Coordinate clean removal of `Transições` and `Criar Fundo` without leaving empty stubs**:
   - *Rationale*: `ProjectionThemeModal` drops to 2 tabs (`Fundos`, `Tipografia`) and a clean footer (`Restaurar Padrões`, `Fechar`, `Salvar Tema Global`).

## Risks / Trade-offs

- **[Risk]** Extracting a shared thumbnail component touches `fix-ui-bugs-and-diagnostics` and `bundle-webgl-backgrounds-dev-exporter` → **Mitigation**: Define the shared thumbnail primitive once (first applied change creates it, subsequent changes reuse it cleanly).
- **[Risk]** Removing `STUDIO_COLOR_PRESETS` could surprise operators wanting quick dark colors → **Mitigation**: `<ColorInput>` preserves arbitrary hex color selection and existing saved colors in `settings.json` render untouched.
