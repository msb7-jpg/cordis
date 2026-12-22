# Linux Distribution & Unified Desktop Release Plan — LumenLite (`new-holyrics`)

> Formal specification for packaging LumenLite as Linux `x86_64` `.AppImage` and `.deb` artifacts alongside the existing Windows NSIS `.exe` installer, backed by a unified cross-platform staging script, merged Tauri v2 updater manifest (`latest.json`), and a single GitHub Actions release pipeline.

---

## 1. Goals & Scope

- **Target Linux Artifacts (`x86_64` only):**
  - `LumenLite_<version>_amd64.AppImage` (+ `.sig` for `tauri-plugin-updater` self-updates)
  - `LumenLite_<version>_amd64.deb` (native Debian/Ubuntu install with desktop integration and package recommendations)
- **Target Windows Artifact (`x86_64`, unchanged):**
  - `LumenLite_<version>_x64-setup.exe` (+ `.sig` for `tauri-plugin-updater`)
- **Zero-Prerequisite End-User Experience:** Target Linux and Windows machines do **not** need Bun, Node.js, or Rust installed.
- **Unified Auto-Updater:** A single `latest.json` attached to each GitHub Release declares both `windows-x86_64` (NSIS) and `linux-x86_64` (AppImage). `.deb` installs remain managed via package updates rather than in-app self-update (Tauri v2 updater limitation).
- **Consistent Cross-Platform Staging:** Replace the Windows-only staging script with a single target-parameterized script (`scripts/prepare-desktop-bundle.ts`) with no dead compatibility shims.

---

## 2. Packaged Topology (Linux `x86_64`)

```text
LumenLite Install / AppImage Contents
├── lumen-lite                                   # Tauri v2 shell (WebKitGTK 4.1)
├── lumen-daemon-x86_64-unknown-linux-gnu        # Bun-compiled daemon sidecar (0755)
└── resources/
    ├── ui/                                      # Built apps/ui/dist (same-origin http://127.0.0.1:4040)
    ├── broadcast/                               # Built apps/broadcast/dist (served at /broadcast/)
    └── seeds/
        └── pt_acrf.bib                          # Offline ACF Bible (1.4 MB)
```

### Runtime & Data Directory
- Writable runtime state uses Tauri's `app.path().app_data_dir()` (`~/.local/share/com.lumenlite.desktop` on Linux), or `<exe_dir>/data` when `portable.txt` sits next to the binary.
- `os-explorer.ts`, `runtime-paths.ts` (`ffmpeg` vs `ffmpeg.exe`), and `pptx-engine-detector.ts` (`soffice`/`libreoffice` + `mutool`/`pdftoppm`/`gs`) already support Linux natively.

---

## 3. Linux Runtime Requirements & Caveats

- **System Libraries (runtime, automatically declared by `.deb`):**
  - `libwebkit2gtk-4.1-0`, `libgtk-3-0`, `libayatana-appindicator3-1` (or `libappindicator3-1`)
- **Recommended Packages (declared in `bundle.linux.deb.recommends`):**
  - GStreamer codecs for H.264/MP4 video backgrounds and thumbnail extraction in WebKitGTK:
    - `gstreamer1.0-libav`, `gstreamer1.0-plugins-good`, `gstreamer1.0-plugins-bad`, `gstreamer1.0-plugins-ugly`
  - Optional high-fidelity PPTX conversion:
    - `libreoffice-impress`, `poppler-utils` (provides `pdftoppm`)
  - Optional video thumbnail helper:
    - `ffmpeg`
- **AppImage FUSE note:** Ubuntu 22.04/24.04 users running the `.AppImage` directly may need `libfuse2` (22.04) or `libfuse2t64` (24.04); `--appimage-extract-and-run` works without FUSE.
- **Wayland vs X11 multi-monitor:** `projector` and `stage` windows rely on programmatic `set_position` + `set_fullscreen`. Wayland compositors may restrict cross-monitor window placement; launching with `GDK_BACKEND=x11` provides reliable X11 behavior.

---

## 4. Script & Config Architecture

1. **`new-holyrics/scripts/prepare-desktop-bundle.ts`** (replaces `prepare-windows-bundle.ts`):
   - Accepts `--target=win-x64` or `--target=linux-x64` (defaults to current host platform on Windows/Linux).
   - Maps targets:
     - `win-x64` → Bun target `bun-windows-x64`, sidecar `lumen-daemon-x86_64-pc-windows-msvc.exe`
     - `linux-x64` → Bun target `bun-linux-x64`, sidecar `lumen-daemon-x86_64-unknown-linux-gnu` (`chmod 0o755`)
   - Builds `apps/ui` and `apps/broadcast`, stages `resources/{ui,broadcast,seeds/pt_acrf.bib}`, compiles the daemon sidecar, and asserts all required artifacts exist.
2. **`new-holyrics/scripts/generate-latest-json.ts`**:
   - Supports generating a platform fragment or merging multiple platform artifacts into a single `latest.json` containing `windows-x86_64` (NSIS `-setup.exe`) and/or `linux-x86_64` (`.AppImage`).
   - CLI options:
     - `--windows-dir <dir>` (optional path containing `*-setup.exe` and `.sig`)
     - `--linux-dir <dir>` (optional path containing `*.AppImage` and `.sig`)
     - `--output <file>` (destination path for merged `latest.json`)
   - Fails explicitly if no platform artifacts are found or if a required `.sig` file is missing.
3. **`new-holyrics/apps/ui/src-tauri/tauri.conf.json`**:
   - Adds `bundle.linux.deb.recommends` with GStreamer codecs, LibreOffice Impress, `poppler-utils`, and `ffmpeg`.
4. **Package scripts & `Makefile`**:
   - `new-holyrics/package.json`: `prepare:win`, `prepare:linux`, `updater:manifest`.
   - `new-holyrics/apps/ui/package.json`: `tauri:build:nsis`, `tauri:build:linux` (`tauri build --bundles appimage,deb`).
   - Root `Makefile`: `prepare-win-bundle`, `win-exe`, `prepare-linux-bundle`, `linux-bundle` (outputs `.AppImage` and `.deb` to `new-holyrics/dist-release/`).

---

## 5. Unified GitHub Actions Pipeline

Replace `.github/workflows/build-windows.yml` with `.github/workflows/release-desktop.yml`:

1. **`checks` (`ubuntu-22.04`):**
   - Runs `bun install --frozen-lockfile`, `typecheck`, `format:check`, `lint`, `analyze`, and `bun test` once for both platform builds.
2. **`build-windows` (`windows-latest`, needs `checks`):**
   - Stages Windows bundle (`bun run prepare:win`), builds signed NSIS installer (`tauri:build:nsis`), uploads `LumenLite-Windows-x64-Installer` artifact (`*-setup.exe`, `*-setup.exe.sig`).
3. **`build-linux` (`ubuntu-22.04`, needs `checks`):**
   - Pins `ubuntu-22.04` for broader `glibc` compatibility on `.AppImage`.
   - Installs Tauri Linux dependencies (`libwebkit2gtk-4.1-dev`, `libappindicator3-dev`, `librsvg2-dev`, `patchelf`, `build-essential`, `libxdo-dev`, `libssl-dev`, `file`).
   - Stages Linux bundle (`bun run prepare:linux`), builds signed `.AppImage` + `.deb` (`tauri:build:linux`), uploads `LumenLite-Linux-x64-Packages` artifact (`*.AppImage`, `*.AppImage.sig`, `*.deb`).
4. **`release` (`ubuntu-22.04`, needs `build-windows`, `build-linux`):**
   - Downloads both platform artifacts into staging folders.
   - Runs `bun run updater:manifest -- --windows-dir ... --linux-dir ... --output dist-release/latest.json`.
   - Uploads `LumenLite-Release-Bundle` (including merged `latest.json`).
   - On `refs/tags/v*`, attaches all Windows, Linux, signature, and `latest.json` files to the GitHub Release in a single atomic `softprops/action-gh-release` step.

---

## 6. Documentation Standard

- Update root `README.md` with:
  - Badges/shields for Windows & Linux releases, stack, CI status, and license/status.
  - End-user installation tutorials for Windows (`.exe`) and Linux (`.deb` and `.AppImage`, including FUSE & Wayland `GDK_BACKEND=x11` notes).
  - System requirements, optional dependencies (GStreamer, LibreOffice, `poppler-utils`, `ffmpeg`), and auto-update behavior.
  - Direct links to GitHub Releases and architecture/distribution plans.
- Update `docs/ARCHITECTURE.md` / `docs/plans/windows-distribution.md` links if referenced.

---

## 7. Verification Criteria

- `make check` exits `0` (`tsc --noEmit`, `biome format`, `eslint`, `fallow`, `bun test`).
- `bun run scripts/prepare-desktop-bundle.ts` and `bun run scripts/generate-latest-json.ts` parse cleanly under TypeScript and execute their error/validation paths cleanly.
- `tauri.conf.json` and `.github/workflows/release-desktop.yml` are valid JSON/YAML with exact artifact globs.
