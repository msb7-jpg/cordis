# Unified `settings.json` (JSONC) & Tabbed Editor Spec

## Goal
Consolidate all human-editable Cordis preferences into a single VS Code–style `settings.json` (parsed as JSONC with `jsonc-parser`, preserving user comments on UI edits), while keeping `keybindings.json` as its own file/tab inside the Monaco settings modal.

## File Ownership
- **`settings.json` (JSONC, root of `CORDIS_DATA_DIR`):**
  - `version`: `1`
  - `topbar`: `{ slots }`
  - `theme`: global projection theme (`defaultBackground`, `bibleBackground`, `fontFamily`, `textColor`, `textShadow`, `alignment`, `safeAreaMarginPercent`)
  - `projector`: output & calibration (`targetMonitorId`, `aspectRatio`, `resolution`, `safeAreaMarginPercent`, `alignment`, `fontFamily`, `fontSizeScale`, `textColor`, `textShadow`, `letterSpacing`, `maxLinesPerSlide`, `videoCrossfadeDurationMs`, `calibration`)
  - `broadcast`: OBS lower-third (`lowerThirdStyle`, `textAlignment`, `fontFamily`, `fontSize`, `backgroundOpacity`)
  - `cli`: `{ enabled, autoStart }` (boot invariant preserved: runtime `enabled` initializes to `autoStart`)
  - `bible`: `{ defaultVersion, defaultDualVersion }`
  - `liveStrip`: `{ defaultMinimized, defaultZoomIndex }`
  - `stage`: `{ uppercaseMode, timer: { durationSeconds, textBefore, textAfter, zeroFill }, alerts: { style, position, durationSeconds } }`
  - `media`: `{ previewStartMuted }`
  - `editor`: `{ fontSize, tabSize, autoFormatOnPaste, errorLens }`
- **`keybindings.json` (JSONC, root of `CORDIS_DATA_DIR`):** Kept separate (matches VS Code); editable on the second tab of `SettingsModal`.
- **Unchanged operational/data/secret files (strict JSON):** `culto.json`, `automation.json`, `media-playlists.json`, `data/media-player-state.json`, `data/pptx-decks.json`, `data/trash.json`, `data/remote-config.json`.

## Comment-Preserving Writes & Migration
- `SettingsRepository` stores raw JSONC text and uses `jsonc-parser` (`modify` + `applyEdits`) for partial UI updates so user `//` comments and formatting stay intact.
- When `settings.json` does not exist yet on first boot, `SettingsRepository` imports any existing `broadcast-settings.json`, `projector-settings.json`, `theme-settings.json`, and `data/cli-config.json` once and writes a commented `settings.json` template seeded with those values.
- `DisplayRepository` and `CliConfigRepository` delegate persistence exclusively to `SettingsRepository` (no dual writes).

## HTTP Endpoints
- `GET /api/settings` — parsed `CordisSettings`
- `POST /api/settings` — partial patch (`CordisSettingsPatch`), preserves comments, notifies display/WS listeners
- `GET /api/settings/raw` — raw JSONC text of `settings.json`
- `POST /api/settings/raw` — validates raw JSONC text (`{ content: string }`), writes atomically, notifies display/WS listeners
- `GET /api/settings/template` — commented starter JSONC template
- `GET /api/settings/schema` — JSON Schema Draft 2020-12 generated from `CordisSettingsSchema`
- `GET /api/keymap/raw`, `PUT /api/keymap/raw`, `GET /api/keymap/schema` — raw JSONC + schema for `keybindings.json` tab
