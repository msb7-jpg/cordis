# CLI Access Control & Operator Presence Plan — Cordis

> Concrete specification for Obsidian-inspired CLI gating, explicit in-app opt-in controls, and loopback vs. LAN security hardening in Cordis.

---

## 1. Inspiration & Design Goal

Obsidian's official CLI (1.12+) treats the CLI as a **remote control for the desktop app**:
- It has an explicit **Settings → General → Command line interface** toggle (`"cli": true/false` in `obsidian.json`).
- Commands fail unless the app is running (no silent headless execution behind the user's back).

Cordis adapts this pattern to its **multi-client live-projection architecture** (`daemon` + `FSM` + WebSocket displays + LAN remotes):
- **CLI access is opt-in and toggleable inside the app** (strict JSON `data/cli-config.json` validated with Zod v4).
- **Hard invariant — Operator UI required:** mutating CLI commands **always** require an active Operator UI WebSocket client (`operator > 0`). There is intentionally **no toggle** to disable this check, maximizing predictability and keeping tests simple.
- **CLI and LAN Remotes stay independent:** phone remotes (`/remote/preacher`, `/remote/operator`) keep their own `remote-config.json` toggle, tokens, and RBAC.
- **Close the `BR-REM-01` LAN exposure gap:** unauthenticated devices on the church Wi-Fi can no longer send `POST /api/fsm/dispatch`, WebSocket `DISPATCH`, admin mutations, or stage alerts.
- **No surprise auto-launch:** unlike Obsidian, running `cordis blackout` when the desktop app is closed prints a clear error instead of unexpectedly opening a fullscreen projection window.

---

## 2. Exact Command Behavior Matrix

Every column shows what happens to concrete commands under each condition:

| Scenario | `cordis prev` / `next` / `goto` | `cordis blackout` / `clear-text` / `clear-bg` / `freeze` / `clear` | `cordis song play` / `bible project` / `media bg` / `stage alert` | `cordis status` (read-only) |
| --- | --- | --- | --- | --- |
| **Desktop `.exe` closed** (daemon not running) | Fails (exit `1`): *"Cordis não está aberto"* | Fails (exit `1`): *"Cordis não está aberto"* | Fails (exit `1`): *"Cordis não está aberto"* | Fails (exit `1`): *"Cordis não está aberto"* |
| **CLI toggle OFF** (`enabled: false`), app open | Blocked (`403 CLI_DISABLED`) | Blocked (`403 CLI_DISABLED`) | Blocked (`403 CLI_DISABLED`) | **Allowed** (healthcheck + shows `cliEnabled: false`) |
| **CLI ON, Operator UI closed** (e.g. dev daemon running alone) | Blocked (`403 OPERATOR_UI_CLOSED`) | Blocked (`403 OPERATOR_UI_CLOSED`) | Blocked (`403 OPERATOR_UI_CLOSED`) | **Allowed** (shows `clients.operator: 0`) |
| **CLI ON, Operator UI open, Projector closed** | **Runs** + prints warning: *"Nenhum telão conectado"* | **Runs** + prints warning: *"Nenhum telão conectado"* | **Runs** + prints warning: *"Nenhum telão conectado"* | **Allowed** (shows `clients.projector: 0`) |
| **CLI ON, Operator UI & Projector open** | **Runs** cleanly | **Runs** cleanly | **Runs** cleanly | **Allowed** |
| **In-app Operator UI (`ws?type=operator`, loopback)** | Always allowed | Always allowed | Always allowed | Always allowed |
| **Phone with `/remote/preacher` token** (`remote.enabled: true`) | Allowed (RBAC) | Blocked (`403`) | Blocked (`403`) | N/A |
| **Phone with `/remote/operator` token** (`remote.enabled: true`) | Allowed | Allowed | Allowed | N/A |
| **Random device on Wi-Fi (no token)** | **Always blocked (`403 LOOPBACK_ONLY`)** | **Always blocked (`403 LOOPBACK_ONLY`)** | **Always blocked (`403 LOOPBACK_ONLY`)** | Allowed only from loopback (or keep read-only telemetry non-sensitive) |
| **Projector / Stage / Broadcast WS sending `DISPATCH`** | **Ignored/rejected** (read-only display sockets) | **Ignored/rejected** | **Ignored/rejected** | N/A |

*(Note: inside the FSM itself, `NAV_PREV` / `NAV_NEXT` remain no-ops when `totalSlides <= 0`, `blackout` still toggles on `EMPTY` mode, and `PRESENT_ITEM` still clears `blackout` / `clearText` per `BR-FSM-03`.)*

---

## 3. Configuration Contract (`data/cli-config.json`)

Persisted alongside `data/remote-config.json` in `resolveRuntimePaths()` (`apps/daemon/src/runtime-paths.ts`). Strictly JSON, validated with Zod v4:

```ts
export const CliConfigSchema = z.object({
  enabled: z.boolean().default(false),
});

export type CliConfig = z.infer<typeof CliConfigSchema>;
```

- **Corrupted or missing file:** safely falls back to `{ enabled: false }` (fail-closed) and logs a warning via `createLogger('cli-access')`.
- **Opt-in default confirmed:** `enabled` defaults to `false` everywhere (dev and packaged builds), because not all users know about or need the CLI.
- **Operator UI requirement is a fixed invariant** (not stored in config and not toggleable).
- **Atomic writes:** writes temp file + rename so concurrent reads never see partial JSON.
- **Zero YAML, zero spoofable client headers:** access is determined purely by socket source IP (`serverInstance.requestIP(request)`), active WebSocket client registry, and `cli-config.json` / `remote-config.json`.

---

## 4. Enforcement & Caller Identity Architecture

Because Cordis already routes the Operator UI over WebSocket (`ws-client.ts`) and LAN phones over `/api/remote/dispatch` (`remote-service.ts`), the daemon can enforce strict separation with minimal code:

1. **WebSocket Client Registry (`apps/daemon/src/ws/ws-handler.ts`):**
   - Track live connection counts by `clientType`: `operator`, `projector`, `stage`, `broadcast` (replacing the undifferentiated single count).
   - Expose `getClientCounts(): { total: number; operator: number; projector: number; stage: number; broadcast: number }`.
   - Enforce on WS `message`: only `clientType === 'operator'` connected from loopback (`127.0.0.1`, `::1`, `::ffff:127.0.0.1`) may dispatch `DISPATCH` messages. Other `clientType` values (`projector`, `stage`, `broadcast`) are read-only subscribers.
   - *(Note: LAN `/remote/operator` uses HTTP `POST /api/remote/dispatch` with its Bearer/body token — it does not rely on WS `DISPATCH`.)*

2. **CLI Access Guard (`apps/daemon/src/api/cli-access-guard.ts`):**
   - Helper `isLoopbackRequest(request, serverInstance)` checks `requestIP(request)?.address` against `127.0.0.1`, `::1`, `::ffff:127.0.0.1`.
   - Helper `authorizeCliMutation(request, serverInstance, context)`:
     1. If `!isLoopbackRequest(...)` → `403 { ok: false, code: 'LOOPBACK_ONLY', error: 'Acesso direto permitido apenas nesta máquina. Use /remote com token na rede local.' }`
     2. If `!cliConfig.enabled` → `403 { ok: false, code: 'CLI_DISABLED', error: 'CLI desativada. Ative em Ferramentas → Linha de Comando (CLI).' }`
     3. If `clientCounts.operator === 0` → `403 { ok: false, code: 'OPERATOR_UI_CLOSED', error: 'Abra a janela do operador do Cordis para executar comandos da CLI.' }`
     4. Otherwise → allowed.
   - Admin endpoints (`GET/PUT /api/cli/config`, `/api/remote/info`, `/api/remote/rotate`, `/api/remote/config`) require `isLoopbackRequest(...)` (fixing the `BR-REM-01` audit gap so LAN phones cannot toggle CLI or rotate/read operator tokens).

3. **Guarded Mutation Routes:**
   - `POST /api/fsm/dispatch`
   - `POST /api/liturgy/quick-text` (and CLI-triggered liturgy mutations when `isLoopbackRequest` + non-UI? **Decision needed** — see Section 7!)
   - `POST /api/stage/alert`, `POST /api/stage/countdown`, `POST /api/stage/message` (called by both Operator UI/remote and CLI — see Section 7 for clean handling so Operator UI HTTP calls keep working even when `cliConfig.enabled === false`!).

4. **Important Edge Case — Shared HTTP Endpoints Used by Both UI and CLI:**
   - Some routes like `POST /api/stage/alert`, `POST /api/liturgy/quick-text`, `POST /api/automation/test-trigger` are called by **both** the Operator UI (via `fetch` / Ky) and the CLI.
   - If the user sets `cliConfig.enabled = false`, **clicking a button inside the Operator UI must STILL work!**
   - Clean solution:
     - **Option 1 (Recommended — minimal & unspoofable):** On every daemon boot, `apps/daemon` generates an ephemeral in-memory **session nonce** (`operatorSessionSecret`) and passes it **only** inside the initial `SYNC_STATE` WebSocket payload to loopback `clientType === 'operator'` sockets. The UI sends it on mutating HTTP calls (`X-Cordis-Ui-Session`), which bypasses the CLI toggle (because the caller proved it is an active Operator UI connected to this daemon!).
     - **Option 2:** Route all UI mutations exclusively over the authenticated `operator` WS channel (larger refactor across slices).
   - **Option 1** keeps `cli-config.json` honest: turning CLI OFF blocks `cordis` CLI and external `curl`/scripts, while every single button inside the Operator UI keeps working with zero regression and zero spoofability (external processes cannot read the WS nonce without already owning the Operator session).

5. **Extended `/api/status` & CLI UX (`apps/daemon/src/cli/client.ts`):**
   - `GET /api/status` remains open on loopback for Tauri splash boot polling and `cordis status`.
   - Response adds:
     ```json
     {
       "ok": true,
       "state": { ... },
       "clients": 2,
       "clientCounts": { "total": 2, "operator": 1, "projector": 1, "stage": 0, "broadcast": 0 },
       "songsCount": 120,
       "cli": { "enabled": false }
     }
     ```
   - `dispatchFsm` checks `clientCounts.projector === 0` after a successful command and prints a concise non-fatal warning in human mode (and includes `warnings: [...]` in `--json` mode).
   - When the daemon is unreachable (`ECONNREFUSED` / fetch error), CLI prints a clean message:
     - Human mode: `Cordis não está aberto. Abra o aplicativo Cordis e tente novamente.`
     - `--json` mode: `{ "ok": false, "code": "DAEMON_UNREACHABLE", "error": "Cordis não está aberto." }`
   - When daemon returns `403 CLI_DISABLED` or `403 OPERATOR_UI_CLOSED`, CLI prints the structured reason and exits with code `1`.

---

## 5. Operator UI Settings Surface (Replacing `AgentSkillsModal`)

Instead of adding a separate menu entry, **replace the existing `AgentSkillsModal` ("Skills & CLI") screen directly** with a CLI-focused modal (`CliAccessModal.tsx`), keeping zero dead code or legacy aliases:

- **Files to replace/rename:**
  - Delete `slices/navigation/ui/components/AgentSkillsModal.tsx` → create `slices/navigation/ui/components/CliAccessModal.tsx`.
  - `slices/navigation/ui/components/TopBarToolsMenu.tsx` (line 148): rename `'skills'` / `'Skills & CLI'` / `onOpenSkills` → `'cli'` / `'Linha de Comando (CLI)'` / `onOpenCli`.
  - `slices/navigation/ui/types/topbar-types.ts` (line 41): rename `onOpenSkills` → `onOpenCli`.
  - `apps/ui/src/operator/hooks/useOperatorModalsAndLiturgy.ts` (lines 68, 135): rename `isSkillsOpen` → `isCliModalOpen`.
  - `apps/ui/src/operator/OperatorView.tsx` (lines 47, 85) and `apps/ui/src/operator/components/OperatorModalsStack.tsx` (lines 13, 184-189): wire `CliAccessModal`.

- **Visual layout (matching `RemoteServerControls.tsx` Slate Pro Studio language — `Modal`, `Surface`, `Switch`, `Badge`, `Button`):**
  1. **Control Header — Permitir CLI (`Switch` → `cliConfig.enabled`):**
     - Clear subtitle: `Ativa nesta máquina (127.0.0.1)` vs. `Desativada`.
     - Fixed invariant notice right below (no toggle): *"Comandos de alteração da CLI exigem que a janela do operador esteja aberta."*
  2. **Live Status Pills:** Operador conectado (`1`/`0`), Telão (`/projector`), Palco (`/stage`).
  3. **Quick Commands & Automation Reference (migrated from `AgentSkillsModal`):**
     - Grouped, copyable CLI command snippets for:
       - **Projeção:** `cordis next`, `cordis prev`, `cordis clear`, `cordis blackout`
       - **Roteiro & Acervo:** `cordis song search "Graça"`, `cordis bible search "amor"`, `cordis liturgy add-note "..."`
       - **Automação & Logs:** `cordis automation list --json`, `cordis automation run <flowId> --json`, `cordis automation logs --json`
       - **Diagnóstico:** `cordis status`
     - Secondary **"Copiar Prompt para Agentes"** button per group so agent-workflow prompts stay accessible without dominating the screen.
     - Visually dimmed/hinted when `enabled` is `false` (still copyable so users can explore before turning it on).
- Note on **File Size & Component Rules:** keep UI modal `<= 200` lines (extract static command catalog into a `.ts` file), use `useSignal` / TanStack Query v5 + Ky + Zod v4, max 12 props, no raw HTML controls.

---

## 6. Verification & Doc Updates (When Implementing)

- **Unit/Integration tests (`bun test`):**
  - `CliConfigRepository`: defaults on missing/corrupt file, atomic save/load, Zod validation.
  - `authorizeCliMutation`: loopback vs. LAN IP, `enabled: false`, `operator: 0` vs `operator: 1`, valid UI session nonce bypass.
  - `ws-handler`: `getClientCounts()` updates on open/close, rejects `DISPATCH` from `projector`/`stage`/`broadcast` and non-loopback `operator`.
  - `remote-router`: `/api/remote/info|rotate|config` reject non-loopback callers.
  - `cli.test.ts`: structured error codes (`DAEMON_UNREACHABLE`, `CLI_DISABLED`, `OPERATOR_UI_CLOSED`) and `projector === 0` warning.
- **E2E (`make test-e2e`):** Toggle CLI in UI → verify `POST /api/fsm/dispatch` transitions `403 → 200 → 403` and a11y passes.
- **Docs to update in the same implementation diff:**
  - `docs/BUSINESS_RULES.md` (add `BR-CLI-01`, resolve `BR-REM-01` audit gap note)
  - `docs/FLOWS.md` (add CLI Access Control flow)
  - `docs/ARCHITECTURE.md` (document `data/cli-config.json` and `/api/cli/config`)
  - Full gate: `make check`.

---

## 7. Remaining Open Decisions Before Implementation

1. **Should `cordis status` stay allowed when CLI is disabled?**
   - **Recommended:** Yes (read-only telemetry, needed by Tauri boot polling and health checks, clearly reports `cli.enabled: false`).
2. **Shared UI/CLI routes (`POST /api/stage/alert`, `POST /api/liturgy/quick-text`, etc.):**
   - **Recommended:** Protect via Option 1 (ephemeral WS session nonce sent automatically by the UI on HTTP mutations) so turning CLI OFF blocks external scripts while keeping every UI button working seamlessly.
3. **Confirm whether `remote-operator` calling `/api/stage/alert` also works:**
   - While implementing Option 1, also allow requests carrying a valid `operator` remote token (fixing the remaining half of `BR-REM-01` in `docs/BUSINESS_RULES.md`).

*(Resolved decisions: `enabled` defaults to `false` everywhere as opt-in; `requireOperatorUi` is a fixed non-toggleable invariant; `AgentSkillsModal` is replaced directly by `CliAccessModal`.)*
