# ADR 0002: Pure Immutable FSM & WebSocket `useSyncExternalStore` Sync

- **Status:** Accepted
- **Date:** 2026-12-13

## Context
Live projection requires deterministic state transitions across multiple simultaneous outputs (Operator, Projector, Stage, Broadcast, LAN Remotes) without React effect race conditions or duplicate WebSocket connections.

## Decision
- Model projection state as a pure reducer `(ScreenState, ActionCommand) => ScreenState` inside `packages/core/src/fsm/` with monotonic `version` increments and zero side effects.
- Broadcast state over a single Bun WebSocket topic (`'screen-state'`) using `SYNC_STATE` on connect and incremental `STATE_CHANGED` / `STAGE_STATE_CHANGED` / `DISPLAY_CONFIG_CHANGED` events.
- Consume live daemon state in React via `LumenWebSocketStore` and `useSyncExternalStore` (never `new WebSocket()` in `useEffect`).

## Consequences
- State transitions are 100% unit-testable in isolation and stay synchronized across all connected displays.
- React components remain decoupled from WebSocket lifecycle management.
