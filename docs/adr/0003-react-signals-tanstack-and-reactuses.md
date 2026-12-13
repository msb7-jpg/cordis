# ADR 0003: React 19 + Preact Signals + TanStack Query + `@reactuses/core`

- **Status:** Accepted
- **Date:** 2026-12-13

## Context
Live operator panels re-render frequently on search input, marquee selection, playback telemetry, and WebSocket updates. Ad-hoc `useState`/`useMemo`/`useEffect` chains lead to bloated components and fragile dependency arrays.

## Decision
- Use **TanStack Query v5** (`queryOptions` + hierarchical query keys) + Ky + Zod v4 for all HTTP server state.
- Use **`@preact/signals-react`** (`useSignal`, `useComputed`) with `@preact/signals-react-transform` in Vite for fine-grained local/derived UI state, banning `useState`/`useMemo` in UI modules and restricting `useEffect`/`useRef` to `**/hooks/*.ts` and `**/store/*.ts`.
- Standardize utility hooks on **`@reactuses/core`** (replacing `@siberiacancode/reactuse`).

## Consequences
- Eliminates redundant component re-renders and enforces clean separation between server state, external stores, lifecycle hooks, and local UI state.
