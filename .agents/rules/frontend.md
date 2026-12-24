---
trigger: glob
globs: "apps/ui/**, apps/broadcast/**, slices/*/ui/**"
description: "Padrões arquiteturais e invariantes para o frontend (React 19, Preact Signals, TanStack Query v5, Ky, Slate Pro Studio)."
---

# Padrões de Frontend

## Estado e Reatividade
- **Estado Local:** Use exclusivamente `useSignal` e `useComputed` de `@preact/signals-react`. `useState`, `useMemo` e `useSignals()` são proibidos.
- **Efeitos e Refs:** `useEffect` e `useRef` são restritos exclusivamente a `**/hooks/*.ts` e `**/store/*.ts`.
- **Sensores e Utilitários:** Use `@reactuses/core` (`useDebounce`, `useEventListener`, `useToggle`) para eventos e timers.
- **Estado em Tempo Real:** Consuma o daemon via `useSyncExternalStore` (`useScreenState()`, `useWsConnected()`, `useCommandDispatch()` em `CordisWebSocketStore`). Proibido `new WebSocket()` em componentes.

## Rede e Dados
- **Serviços HTTP:** Toda requisição passa por `slices/<dominio>/ui/services/*-service.ts` usando `httpClient` (`@ui/core/network/http-client`).
- **TanStack Query v5:** Leitura via `queryOptions` tipadas com chaves hierárquicas (`query-keys.ts`); mutações invalidam chaves em `onSuccess`. Sempre passe `signal` para cancelamento.

## Design System & Componentes
- **Primitivas Obrigatórias:** Importe componentes e ícones de `@ui/components/ui/*`. Proibidas tags HTML nativas (`<button>`, `<input>`, etc.) e containers com cromo arbitrário fora da biblioteca base.
- **Tokens Semânticos:** Use classes `@theme` (`apps/ui/src/index.css`).
- **Flex/Grid:** Sempre adicione `min-w-0` em filhos de `flex-1` e CSS Grid contendo texto truncado ou tabelas.
- **Tamanho Máximo:** <= 200 linhas por módulo UI, <= 120 linhas para orquestradores (`OperatorView.tsx`, etc.). Delegue lógica para `use<Dominio>Controller.ts`.
- **Exports:** Componentes React `.tsx` exportam exclusivamente o componente e sua interface de props.
