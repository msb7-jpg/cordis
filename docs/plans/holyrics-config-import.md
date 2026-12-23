# Spec: Holyrics Configuration & Data Importer (`slices/holyrics-import`)

## 1. Goal

Allow churches migrating from **Holyrics** (legacy Java desktop app) to import the maximum possible configuration and data into **Cordis**, while giving the operator complete transparency into:
- **Importable** items (full fidelity)
- **Partial** items (mapped settings/themes with explicit notes on unmapped legacy fields)
- **Unsupported** items (explicitly listed with the exact technical/product reason they are not imported)

## 2. Findings from Legacy Holyrics Source (`holyrics-source/legacy-java/`)

| Holyrics File / Source | Format & Encryption (verified in source) | Cordis Target | Status |
| :--- | :--- | :--- | :--- |
| `*.hbac` backup | Plain ZIP archive of `Holyrics/files/` (`Backup.java`) | Scan container | Container |
| `database.db` (`music` table) | SQLite; row `music` is Base64 → AES-128-CBC (SHA-256 hex16 of `$%#@keyOBJ*&¨123`, IV `AAAAAAAAAAAAAAAA`) → Java serialized `Music` (`SQLite.java`, `MusicDao.java`, `Music.java`) | `SongRepository` | Importable |
| `*.muf`, `*.txt`, `*.json` | Plain text / JSON songs | `SongRepository` (via existing `tag-cleaner`) | Importable |
| `history.json` | Plain JSON `{ [songId]: isoTimestamp[] }` | `SongHistoryRepository` | Importable |
| `*.bib` | AES-128-CBC + zlib (`bib-extractor.ts`) | `BibleRepository` | Importable |
| `media/image/*`, `media/video/*`, `media/audio/*`, `videos/*` | Raw media files (`Values.java`) | `MediaRepository` (`images/`, `videos/`, `audios/`, `backgrounds/worship/`) | Importable |
| `announcement.hly` | AES-128-CBC (`&p4ssS3sp`) → Java serialized `List<Announcement>` (`AnnouncementController.java`) | Previewed; text notices extracted if readable | Partial / Preview |
| `set.hly` | AES-128-CBC (`&p4ssS3sp`) → Java serialized `Settings` (`SettingsFactory.java`, `Settings.java`) | `ProjectorDisplayConfig` & `GlobalThemeConfig` (mapped subset) | Partial |
| `themes.hly` / `*.thf` | AES-128-CBC (`&p4ssS3sp`) → Java serialized `List<Theme>` (`ThemeController.java`, `Theme.java`) | `GlobalThemeConfig` & `ProjectorDisplayConfig` (font, color, bg color, alignment, margins) | Partial |
| `config.properties` | Java `.properties` (`MyProperties.java`) | Reported; non-Swing settings surfaced | Partial |
| `thumbCache.hly` / `thumbCache2.hly` | Ephemeral Swing thumbnail caches | Regenerated automatically by Cordis | Unsupported |
| `members.hly`, `schedules.hly`, `events.hly` | Church roster / scheduling CRM | Out of Cordis live-projection scope | Unsupported |
| `favorites.hly`, `profiles.hly`, `appMessages.hly` | Legacy presets/profiles | No 1:1 Cordis store yet | Unsupported |
| `transitionSet.hly` | Swing slide transition presets | Cordis uses standardized crossfade | Unsupported |
| `myVideos.hly`, `myImages.hly` | Legacy absolute path indexes | Media files imported directly from `media/` and `videos/` | Unsupported |
| `ffmpeg.exe` | Windows native binary | Runtime-managed | Unsupported |
| `Account`, `PASSWORD_REMOTE_*`, `WEB_SERVICE_*` | Cloud credentials & legacy passwords | Never imported for security (QR pairing used instead) | Unsupported |
| `VLCSettings`, `vlcPlaylist` | VLC-specific playback state | Native HTML5/Web Audio playback | Unsupported |

## 3. Zero-Dependency Strategy

Per `GEMINI.md` (no new dependencies without approval):
- Reuse **`fflate`** (already installed) for `.hbac` / `.zip` extraction.
- Reuse Node/Bun built-in **`node:crypto`** for AES-128-CBC decryption matching `Security.java` / `RWObj.java`.
- Reuse **`bun:sqlite`** for reading `database.db`.
- Implement a small, strictly bounded pure TypeScript **Java Object Serialization Stream (`0xAC 0xED 0x00 0x05`)** parser in `slices/holyrics-import/daemon/java-serialization.ts` supporting primitives, strings, arrays, enums, `HashMap`, `ArrayList`, `Color`, `Font`, and Holyrics model objects (`Settings`, `Theme`, `Music`, `CountdownSettings`, `AlertSettings`, `Announcement`).

## 4. Slice Layout (`slices/holyrics-import/`)

- `contracts/holyrics-import-contracts.ts` — Zod v4 schemas for scan result, item preview, category summary, apply request, and apply report.
- `daemon/holyrics-crypto.ts` — AES-128-CBC decryption helpers for `&p4ssS3sp` and `$%#@keyOBJ*&¨123`.
- `daemon/java-serialization.ts` — Bounded pure-TS Java ObjectInputStream parser.
- `daemon/holyrics-scanner.ts` — Scans `.hbac`/`.zip`, uploaded files, or local folder path; stages entries with TTL and returns honest `HolyricsScanResult`.
- `daemon/holyrics-applier.ts` — Applies selected items to Cordis repositories (`SongRepository`, `SongHistoryRepository`, `BibleRepository`, `MediaRepository`, theme/projector settings).
- `daemon/routes/holyrics-import-router.ts` — REST endpoints:
  - `POST /api/holyrics-import/scan`
  - `POST /api/holyrics-import/apply`
  - `DELETE /api/holyrics-import/scan/:scanId`
- `ui/services/holyrics-import-service.ts` — Ky + Zod v4 HTTP service.
- `ui/hooks/useHolyricsImportController.ts` — Headless Signals controller (`source` → `review` → `result`).
- `ui/components/HolyricsImportModal.tsx` — Slate Pro Studio wide modal (`Modal size="2xl" height="fixed-xl"`, shared `px-5` rail).
- `ui/components/HolyricsSourceStep.tsx`, `HolyricsReviewStep.tsx`, `HolyricsResultStep.tsx` — Focused sub-components (`<= 200` lines each).

## 5. UX & Design Contract Compliance

- Strictly follows `docs/DESIGN.md`: `Modal`, `Surface`, `Card`, `Button`, `Badge`, `Checkbox`, `SegmentedControl`, `SearchInput`/`Input`, `EmptyState`, `Skeleton`, and `@ui/components/ui/icons` only.
- Shared `px-5` horizontal rail across header, toolbar, body, and footer.
- Every unsupported item is clearly visible with a neutral/warning badge, disabled checkbox, and exact plain-language explanation in Portuguese.
- All file sizes respect hard caps (`<= 200` lines for UI modules, `<= 300` lines for daemon/contract modules).

## 6. Verification

- Unit tests for `holyrics-crypto`, `java-serialization`, `holyrics-scanner`, and `holyrics-applier` (including importable, partial, and unsupported classification).
- Full `make check` (`tsc --noEmit`, `biome format`, `eslint`, `fallow`, `bun test`) exits `0`.
