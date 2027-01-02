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
- **TanStack Query v5:** Leitura via `queryOptions` tipadas com chaves hierárquicas (`query-keys.ts`). Use atualizações otimistas síncronas em `onMutate` (com rollback em `onError`) para ações rápidas/reordenação (ex.: passo de versículo, drag-and-drop); use invalidação de chaves em `onSuccess` para mutações CRUD comuns. Sempre passe `signal` para cancelamento.
- **Paridade Desktop ↔ Mobile & Prevenção:** Reutilize builders puros em `slices/<dominio>/contracts/` e `<ProjectorScreen isPreview />` conforme [`docs/notes/remote-desktop-parity-rules.md`](../../docs/notes/remote-desktop-parity-rules.md). Ao mexer em DnD, Tauri release, miniaturas/lixeira ou barras em `1024px`, consulte [`docs/RECURRING_ISSUES.md`](../../docs/RECURRING_ISSUES.md).

## Design System & Componentes
- **Primitivas Obrigatórias:** Importe componentes e ícones de `@ui/components/ui/*`. Proibidas tags HTML nativas (`<button>`, `<input>`, etc.) e containers com cromo arbitrário fora da biblioteca base.
- **Tokens Semânticos:** Use classes `@theme` (`apps/ui/src/index.css`).
- **Flex/Grid:** Sempre adicione `min-w-0` em filhos de `flex-1` e CSS Grid contendo texto truncado ou tabelas.
- **Tamanho Máximo:** <= 200 linhas por módulo UI, <= 120 linhas para orquestradores (`OperatorView.tsx`, etc.). Delegue lógica para `use<Dominio>Controller.ts`.
- **Exports & Estrutura:** Componentes React `.tsx` em slices usam `PascalCase.tsx` e exportam exclusivamente o componente e sua interface de props. Slices com > 8 componentes organizam `ui/components/` em subpastas temáticas; arquivos `.ts` não-componente vivem em `ui/utils/`. Pastas `hooks/` aceitam apenas `use*.ts` (`use[A-Z]` ou `use-`). Stories vivem em `__stories__/` (espelhando `__tests__/`).
