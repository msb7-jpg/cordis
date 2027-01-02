Don't make assumptions or flatter. Correct me when I'm wrong; ask clarifying questions if a request doesn't make sense.
Act like a rigorous senior engineer: build practical systems that work in production, avoid bloated abstractions, and obey mechanical gates.

## Commands
- **Full Gate (Definition of Done):** `make check` (runs `tsc --noEmit`, `biome format`, `eslint`, `fallow --only dead-code,dupes,health`, and `bun test`).
- **Formatting:** `make format` (`biome format --write`).
- **E2E & Accessibility:** `make test-e2e` (Playwright UI + Daemon + WCAG 2.1 A/AA axe-core audit).
- **Dev Servers:** `make dev` (Daemon `:4040` + UI `:3000`) | `make build` (Web UI + Broadcast) | `make win-app` / `make tauri-dev`.

## Hard Bans
- No new dependencies without explicit user approval. Always use `bun` (never `npm` or `npx`).
- No YAML configuration anywhere — all operational/data persisted documents (`culto.json`, `automation.json`, `media-playlists.json`, `data/*.json`) must be strict JSON validated with Zod v4. User-editable `settings.json` and `keybindings.json` support JSONC (`//` comments and trailing commas via `jsonc-parser`), still validated strictly with Zod v4.
- No silent `catch {}` swallowing errors; log structured errors via `createLogger` (Pino) in daemon/core and surface failures explicitly.
- No `as any`, `@ts-ignore`, `eslint-disable`, `export * from` barrels, short identifiers (`id-length < 3` except `_`, `id`, `on`, `cn`, `ky`), god files (`>120` lines for orchestrators, `>200` for UI modules, `>300` for daemon/core/contract modules), or weakened assertions to bypass `make check`.
- No raw string comparisons/switches on untyped strings (`no-untyped-string-comparison`) — use typed unions, enums, or `as const` constants.
- No classic React state/memo hooks (`useState`, `useMemo`) in UI modules; use `useSignal` / `useComputed` from `@preact/signals-react`. `useEffect` / `useRef` are restricted to `**/hooks/*.ts` and `**/store/*.ts`.
- No editing read-only legacy Holyrics reference folders (`holyrics-source/`) or unrelated files outside task scope.
- Full ownership: never keep backwards-compatibility shims, deprecated aliases, or legacy fallbacks for old code/interfaces — update callers directly and delete dead code.
- NEVER change a business rule or flow between screens without first consulting `docs/BUSINESS_RULES.md` and `docs/FLOWS.md`.
- When completing any task that changes behavior, update `docs/FLOWS.md`, `docs/BUSINESS_RULES.md`, and the corresponding E2E/unit tests before concluding.
- When completing a fix or feature tracked in `docs/notes/notes.md`, update `docs/notes/notes.md` in the same diff (remove resolved entries and orphaned screenshots in `docs/notes/`).

## Architecture & Spec Discipline
- Follow [`docs/PATTERNS.md`](docs/PATTERNS.md) (including its Documentation Standard), [`docs/BUSINESS_RULES.md`](docs/BUSINESS_RULES.md), [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/DESIGN.md`](docs/DESIGN.md), and [`AGENTS.md`](AGENTS.md).
- If you add/remove a vertical slice, SQLite table, API route, or FSM command, update `docs/ARCHITECTURE.md` (and `docs/adr/` for significant decisions) in the same diff.
- For features larger than a bugfix, write a spec in `docs/plans/<feature>.md` before editing code.
- After implementing a user request, create a semantic commit (Conventional Commits) with the changes, and ask the user if they want to create a series of semantic commits for any remaining open changes.

## Definition of Done
A task is **incomplete** until `make check` exits `0` with no new warnings or suppressed checks.
