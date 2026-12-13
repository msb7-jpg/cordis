# Architecture Decision Records (ADRs)

Index of major architectural and tooling decisions for LumenLite (`new-holyrics`). Each milestone lives in `docs/adr/`.

| ADR | Title | Status |
| --- | --- | --- |
| [0001](adr/0001-vertical-slice-bun-monorepo.md) | Vertical Slice Monorepo on Bun + SQLite WAL + JSON/Zod v4 | Accepted |
| [0002](adr/0002-pure-fsm-and-external-store-sync.md) | Pure Immutable FSM & WebSocket `useSyncExternalStore` Sync | Accepted |
| [0003](adr/0003-react-signals-tanstack-and-reactuses.md) | React 19 + Preact Signals + TanStack Query + `@reactuses/core` | Accepted |
| [0004](adr/0004-zero-overlap-mechanical-gates.md) | Zero-Overlap Mechanical Gates & Typed String Comparison | Accepted |

---

## Creating a New ADR

1. Create `docs/adr/<NNNN>-<kebab-case-title>.md` using the next sequential 4-digit number.
2. Keep it concise: **Context**, **Decision**, **Consequences** (and **Alternatives Rejected** if relevant).
3. Add a row to the index table above in the same commit.
