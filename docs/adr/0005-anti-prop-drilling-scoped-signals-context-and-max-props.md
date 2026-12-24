# ADR 0005: Eliminação de Prop Drilling, Scoped Signals Context e Limite Mecânico de Props

- **Status:** Accepted
- **Date:** 2026-12-24

## Contexto

À medida que a aplicação cresceu com controladores ricos e múltiplos painéis interativos no console do operador, identificamos três sintomas críticos de acoplamento e débito técnico registrados no backlog (`docs/notes/notes.md`):

1. **Prop Drilling Profundo ($\ge 3$ até 6 níveis):** Componentes intermediários de layout atuavam como meros "correios" (couriers), recebendo entre 15 e 25 propriedades sem consumi-las, apenas para repassá-las a filhos distantes (ex.: `OperatorView` $\to$ `OperatorConsoleColumns` $\to$ `LiturgyScheduleColumn` $\to$ `LiturgyScheduleTabContent` $\to$ abas; `MediaGridPanel` $\to$ `MediaVirtualizedRows` $\to$ `MediaGridCard`; `BibleStudioModal` $\to$ `BibleStudioReadingPane`).
2. **Explosão de Props e Callbacks Fragmentados:** Interfaces continham até 28 propriedades (`MediaContextMenuProps`: 28, `OperatorTopBarProps`: 25, `MediaGridOverlaysProps`: 22, `LiturgyScheduleColumnProps`: 21), a maioria sendo listas desestruturadas de callbacks (`onX`, `onY`, `onZ`).
3. **"God Hooks" Monolíticos:** Hooks orquestradores de topo geravam dezenas de sinais e handlers que precisavam ser manualmente desempacotados e roteados árvore abaixo.

## Decisão

Adotamos um conjunto integrado de padrões arquiteturais e uma trava mecânica determinística:

### 1. Portão Mecânico Determinístico (`component-exports/max-component-props`)
- Implementamos a regra de ESLint `max-component-props` no pacote local `packages/eslint-plugin-component-exports`.
- Capped em no máximo **12 propriedades** por interface ou type alias `*Props`.
- **Zero Allowlists e Zero Fallbacks:** A regra foi ativada globalmente no `eslint.config.js` sem listas de exceção. Qualquer novo componente que ultrapassar 12 props quebra imediatamente o `make check`.

### 2. Scoped Signals Context (Eliminação do Prop Drilling sem Re-render Cascading)
- Aproveitamos a reatividade fina do `@preact/signals-react` com o transformador Vite `@preact/signals-react-transform`.
- Criamos contextos de escopo delimitados por fatia vertical:
  - `BibleStudioContext` (`slices/bible/ui/context/BibleStudioContext.tsx`): reduziu o repasse de 35 props para **0 props**, com os painéis consumindo o contexto diretamente.
  - `LiturgyTabContext` (`slices/liturgy/ui/context/LiturgyTabContext.tsx`): eliminou o repasse de opções entre a coluna de liturgia e suas abas filhas.
  - `MediaGridContext` (`slices/media/ui/context/MediaGridContext.tsx`): removeu 8 callbacks da camada intermediária de virtualização (`MediaVirtualizedRows`), ligando os cards diretamente às ações.
- **Vantagem de Performance:** Como os contextos provêm referências estáveis para controladores e sinais, componentes intermediários de layout **não sofrem re-renderização** quando o estado interno do sinal muda; apenas o nó folha que lê `.value` é atualizado.

### 3. Agrupamento em Objetos Coesos de Domínio (Target/State + Actions)
- Interfaces de componentes com múltiplas ações foram refatoradas para separar dados/alvos (`target` ou `state`) de comandos executáveis (`actions`).
- Exemplo: `MediaContextMenuProps` reduziu de 28 props para 2 (`{ target, actions }`); `PlayerTransportControls` reduziu de 18 para 2 (`{ state, actions }`).

### 4. Composição por Slots (`children` e `data-slot`)
- Componentes de casca de layout (como `OperatorConsoleColumns` e `OperatorWorkspacePanel`) deixam de atuar como intermediários de estado, delegando a cada painel de domínio o consumo de seus próprios hooks TanStack Query ou contextos de fatia.

---

## Tradeoffs e Alternativas Consideradas

| Alternativa | Vantagens | Desvantagens | Veredito |
| :--- | :--- | :--- | :--- |
| **Estado Global Monolítico (Redux / Zustand)** | Elimina prop drilling completamente. | Quebra as fronteiras de fatias verticais (`boundaries`), expõe estado efêmero de UI para o monorepo inteiro e induz acoplamento temporal. | **Rejeitado.** |
| **React Context Tradicional (`useState` / `useReducer`)** | Padrão nativo do React. | Qualquer atualização de estado re-renderiza toda a subárvore consumidora, exigindo memoização complexa (`useMemo`, `useCallback`) que é banida no Cordis. | **Rejeitado.** |
| **Prop Drilling Plano com Desestruturação** | Transparente e explícito. | Interfaces inchadas (20+ props), refatorações barulhentas, alto atrito cognitivo e quebra frequente de regras de `max-lines`. | **Rejeitado.** |
| **Preact Signals + Scoped Context (Adotado)** | Zero re-render cascading, isolamento estrito de fatias verticais, compatível com o portão de 12 props e tipagem estrita. | Exige instanciar um Provider no topo da fatia vertical e garantir que o hook consumidor lance erro amigável se chamado fora do Provider. | **Adotado.** |

---

## Consequências

- **100% dos componentes do monorepo** agora possuem $\le 8$ propriedades, muito abaixo do teto de 12 props.
- O padrão "courier" de repasse de propriedades $\ge 3$ níveis foi erradicado no Roteiro, Grade de Mídias e Estúdio Bíblico.
- A integridade arquitetural é garantida no CI através de `bun run check` e `make check`, sem margem para regressões silenciosas.
