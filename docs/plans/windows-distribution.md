# Windows Distribution & Packaging Plan — LumenLite (`new-holyrics`)

> Formal specification for packaging LumenLite as a standalone Windows NSIS `.exe` installer backed by a Bun-compiled daemon sidecar, supporting both local cross-compilation (Ubuntu via `cargo-xwin` / native Windows) and automated GitHub Actions CI/CD artifacts.

---

## 1. Goals & Scope

- **Target Artifact:** Windows 64-bit NSIS installer (`LumenLite_<version>_x64-setup.exe`).
- **Zero-Prerequisite End-User Experience:** Target church PCs do **not** need Bun, Node.js, or Rust installed. They double-click the installer, launch `LumenLite.exe`, and everything works immediately.
- **WebView2 Strategy:** Target machines have internet during installation, so NSIS uses Tauri's `downloadBootstrapper` mode (keeps installer compact while guaranteeing WebView2 is present on Windows 10/11).
- **Install Mode:** `installMode: "both"` so both per-user (non-admin) and machine-wide (`Program Files`) installations work safely.
- **No Unnecessary Bloat:**
  - PPTX high-fidelity rendering uses host-installed Microsoft PowerPoint COM first (with optional LibreOffice fallback) — LibreOffice (~800 MB) is not bundled.
  - Video thumbnails use a zero-bloat browser `<video>` + `<canvas>` fallback with daemon-side JPEG caching (matching original Holyrics' decision not to bundle `ffmpeg.exe`). Optional host `ffmpeg` on `PATH` or `<LUMEN_DATA_DIR>/bin/ffmpeg.exe` is still used automatically when present.

---

## 2. Packaged Topology

```text
LumenLite Install Directory
├── LumenLite.exe                              # Tauri v2 shell (splash -> same-origin http://127.0.0.1:4040)
├── lumen-daemon-x86_64-pc-windows-msvc.exe    # Bun-compiled daemon (includes Bun runtime, bun:sqlite, default-songs.json)
└── resources/
    ├── ui/                                    # Built apps/ui/dist (served by daemon for desktop + LAN remotes)
    ├── broadcast/                             # Built apps/broadcast/dist (served at /broadcast/ for OBS)
    └── seeds/
        └── pt_acrf.bib                        # Offline ACF Bible (1.4 MB) for first-boot SQLite seeding
```

### Runtime Flow
1. User launches `LumenLite.exe` (`tauri-plugin-single-instance` ensures a second launch focuses the existing `main` window).
2. Tauri displays a lightweight embedded dark splash page (`src-tauri/splash/index.html`).
3. In release builds, Rust spawns the `lumen-daemon` sidecar with:
   - `PORT=4040`
   - `NODE_ENV=production`
   - `LUMEN_COMPILED=1`
   - `LUMEN_DATA_DIR=<writable data dir>`
   - `LUMEN_RESOURCES_DIR=<install_dir>/resources`
4. A background thread polls `GET http://127.0.0.1:4040/api/status` over raw loopback `TcpStream` (no extra HTTP/TLS crates).
5. Once `200 OK` is received, Tauri navigates:
   - `main` → `http://127.0.0.1:4040/`
   - `projector` → `http://127.0.0.1:4040/projector`
   - `stage` → `http://127.0.0.1:4040/stage`
6. Tauri v2's `capabilities/default.json` grants `remote.urls` for `http://127.0.0.1:4040/*` and `http://localhost:4040/*`, preserving full native multi-monitor window IPC while giving the UI, projector, stage, LAN remotes, and OBS overlay a single unified same-origin server.
7. When the user closes the `main` window, Tauri exits cleanly and terminates the `lumen-daemon` child process on `RunEvent::Exit`.

---

## 3. Data Directory & Portable Mode Invariant

- Writable runtime state (`lumenlite.db`, `culto.json`, `automation.json`, `keybindings.json`, `media-playlists.json`, `broadcast-settings.json`, `projector-settings.json`, `theme-settings.json`, `data/remote-config.json`, `data/pptx-decks.json`, `assets/media/`, `.lumen-cache/thumbs/`) **never** resides inside `Program Files`.
- Resolution rules:
  1. **Portable override:** If `portable.txt` exists beside `LumenLite.exe`, `LUMEN_DATA_DIR` resolves to `<exe_dir>/data`.
  2. **Standard install:** Otherwise, `LUMEN_DATA_DIR` resolves to Tauri's `app.path().app_data_dir()` (`%APPDATA%\com.lumenlite.desktop` on Windows).
  3. **Daemon dev fallback:** When `LUMEN_DATA_DIR` is unset (local dev), the daemon falls back to `process.cwd()`.

---

## 4. Video Thumbnail Fallback & Caching

- Original Holyrics (`FFMPEG.java`, `ThumbCacheController.java`) did **not** bundle `ffmpeg.exe`; it downloaded it on demand and fell back to a file icon if absent.
- Because WebView2 (Chromium) natively decodes MP4/H.264/WebM, LumenLite uses:
  1. `GET /api/media/thumb/:id`: returns cached JPEG if present, else runs optional `ffmpeg` (`<LUMEN_DATA_DIR>/bin/ffmpeg.exe` or `PATH`), else returns `204`.
  2. Client-side extraction hook (`useVideoThumbnailFallback`): when a video thumbnail request fails/returns `204`, an offscreen `<video>` + `<canvas>` (capped at 2 concurrent jobs) captures a `480x270` JPEG frame and uploads it via `POST /api/media/thumb/:id`.
  3. `POST /api/media/thumb/:id`: validates media existence (`VIDEO`/`IMAGE`), MIME type (`image/jpeg`, `image/png`, `image/webp`), and payload bounds (`> 0` and `<= 512 KB`), then writes atomically to `.lumen-cache/thumbs/<safeId>.jpg`.

---

## 5. Dual Build Paths (Local + CI/CD)

1. **Staging & Sidecar Compile (`bun run prepare:win` / `make prepare-win-bundle`):**
   - Runs `bun run build` (`@lumen/ui` + `@lumen/broadcast`).
   - Stages `resources/{ui,broadcast,seeds/pt_acrf.bib}`.
   - Compiles `apps/daemon/src/index.ts` via `bun build --compile --target=bun-windows-x64 --define process.env.NODE_ENV='"production"'` to `apps/ui/src-tauri/binaries/lumen-daemon-x86_64-pc-windows-msvc.exe`.
2. **Local Installer Build (`make win-exe`):**
   - On Linux (Ubuntu): uses `cargo-xwin` + `x86_64-pc-windows-msvc` + `nsis` + `lld` to cross-compile the Windows `.exe` installer locally.
   - On Windows: uses native MSVC toolchain (`cargo tauri build --bundles nsis`).
   - Outputs installer into `new-holyrics/dist-release/`.
3. **GitHub Actions CI/CD (`.github/workflows/build-windows.yml`):**
   - Runs on `windows-latest` on `workflow_dispatch` and `v*` tag pushes.
   - Runs `typecheck`, `format:check`, `lint`, and `bun test`.
   - Builds the NSIS `.exe` installer, uploads `LumenLite-Windows-x64-Installer` as a workflow artifact, and attaches it to GitHub Releases on `v*` tags.

---

## 6. Approved Dependencies

- `new-holyrics/apps/ui/src-tauri/Cargo.toml`:
  - `tauri-plugin-shell = "2"` (sidecar spawn and lifecycle management)
  - `tauri-plugin-single-instance = "2"` (prevent duplicate app/daemon instances)
- No new npm/bun packages required.
