# Relatório de Refatoração: Prop Drilling, Excesso de Callbacks e Componentes com Excesso de Props

Este documento documenta o diagnóstico inicial, os arquivos afetados, as soluções arquiteturais adotadas e a matriz de verificação para eliminação de prop drilling, callbacks excessivos e componentes com interfaces de props infladas no Cordis.

---

## 1. Problemas Iniciais Apontados

Conforme registrado no backlog vivo (`docs/notes/notes.md`, linhas 131–137) e verificado via análise AST:

1. **Prop Drilling ($\ge 3$ a 6 níveis):**
   - Propagação de dados e handlers por múltiplos componentes intermediários sem consumo real nesses nós intermediários (ex.: `OperatorView` $\to$ `OperatorConsoleColumns` $\to$ `LiturgyScheduleColumn` $\to$ `LiturgyScheduleTabContent` $\to$ `LiturgyLettersTab`).
   - `BibleStudioModal` instanciando estado global de navegação e propagando 20 props para o painel de leitura e 15 para o navegador de três cliques.
2. **Excesso de Callbacks e "God Hooks":**
   - Componentes recebendo entre 10 e 20 callbacks individuais (`onProjectX`, `onSelectX`, `onDeleteX`, `onRevealX`, etc.).
   - Hooks centralizadores gigantescos (`useOperatorController`, `useBibleStudioController`, `useOperatorModalsAndLiturgy`) retornando dezenas de sinais e funções que precisavam ser manualmente desestruturados e repassados.
3. **Componentes com Excesso de Props (até 28 props):**
   - Interfaces infladas violando o princípio de responsabilidade única e tornando refatorações, testes e composição frágeis.

---

## 2. Soluções Arquiteturais Aplicadas

### A. Prevenção Mecânica Determinística (ESLint Gate)
- **Regra criada:** `packages/eslint-plugin-component-exports/src/max-props-rule.ts` (`component-exports/max-component-props`).
- **Comportamento:** Falha imediata em `make check` / CI se qualquer interface ou type alias `*Props` exceder **12 propriedades**.
- **Regra de ouro:** **Zero allowlists e zero fallbacks legados.** Todos os componentes do monorepo devem se adequar à métrica.

### B. Agrupamento de Domínio (Estado + Ações / Comandos)
- Separação entre alvos/estados (`state` ou `target`) e comandos executáveis (`actions`).
- Redução direta de 28 props $\to$ 2 props (`MediaContextMenu`) e 18 props $\to$ 2 props (`MediaGridToolbar`, `PlayerTransportControls`).

### C. Scoped Contexts com Contratos Estreitos (Eliminação do Prop Drilling)
- Contextos devem expor **interfaces mínimas e explícitas** (nunca `ReturnType<typeof use*Controller>` bruto).
- No Cordis com **Preact Signals (`@preact/signals-react`)**, o custo zero de re-renderização exige passar **referências estáveis de `Signal`** (sem desempacotar `.value` antes do nó folha).
- Aplicado em:
  - `LiturgyTabContext` (`slices/liturgy/ui/context/LiturgyTabContext.tsx`).
  - `BibleStudioContext` (`slices/bible/ui/context/BibleStudioContext.tsx`) — `{ reading, navigator, actions }`.
  - `MediaGridContext` (`slices/media/ui/context/MediaGridContext.tsx`) — `{ selection, filteredMedia, cardActions, activeBackground, currentAudioTrackId }`.

### D. Slots e Composição de Componentes
- Componentes orquestradores de layout atuam como invólucros de slots (`children`), permitindo que cada sub-painel acesse diretamente suas queries TanStack ou contextos de domínio sem repasse cego de propriedades.

---

## 3. Matriz de Componentes Afetados e Status de Resolução

| Arquivo | Componente / Interface | Props Inicial | Props Final | Solução Aplicada | Status |
| :--- | :--- | :---: | :---: | :--- | :---: |
| `slices/media/ui/components/MediaContextMenu.tsx` | `MediaContextMenuProps` | 28 | **2** | Agrupado em `target` + `actions` | ✅ Concluído |
| `slices/navigation/ui/components/OperatorTopBar.tsx` | `OperatorTopBarProps` | 25 | **3** | Agrupado em `status`, `event`, `tools` | ✅ Concluído |
| `slices/media/ui/components/MediaGridOverlays.tsx` | `MediaGridOverlaysProps` | 22 | **2** | Agrupado em `state` + `actions` | ✅ Concluído |
| `slices/liturgy/ui/components/LiturgyScheduleColumn.tsx` | `LiturgyScheduleColumnProps` | 21 | **3** | Agrupado em `projection`, `songs`, `bible` | ✅ Concluído |
| `slices/liturgy/ui/components/LiturgyScheduleTabContent.tsx` | `LiturgyScheduleTabContentProps` | 20 | **5** | Agrupado em `projection`, `songs`, `controller` | ✅ Concluído |
| `slices/navigation/ui/components/TopBarToolsMenu.tsx` | `TopBarToolsMenuProps` | 19 | **2** | Agrupado em `status`, `actions` + hook local | ✅ Concluído |
| `slices/media/ui/components/PlayerTransportControls.tsx` | `PlayerTransportControlsProps` | 18 | **2** | Agrupado em `state` + `actions` | ✅ Concluído |
| `slices/media/ui/components/MediaGridToolbar.tsx` | `MediaGridToolbarProps` | 18 | **2** | Agrupado em `state` + `actions` | ✅ Concluído |
| `slices/navigation/ui/components/TopBarEventMenu.tsx` | `TopBarEventMenuProps` | 15 | **1** | Agrupado em `event` + hook local | ✅ Concluído |
| `slices/navigation/ui/components/LiveSlideStripHeader.tsx` | `LiveSlideStripHeaderProps` | 14 | **2** | Agrupado em `state` + `actions` | ✅ Concluído |
| `slices/media/ui/components/MediaContextItemSection.tsx` | `MediaContextItemSectionProps` | 13 | **2** | Agrupado em `target` + `actions` | ✅ Concluído |
| `slices/liturgy/ui/components/LiturgyLettersTab.tsx` | `LiturgyLettersTabProps` | 13 | **1** | `LiturgyTabContext` + `liveSongId` (removido `onAddSongToLiturgy` não usado) | ✅ Concluído |
| `slices/bible/ui/components/BibleStudioReadingPane.tsx` | `BibleStudioReadingPaneProps` | 20 | **0** | `BibleStudioContext` (Scoped Signals) | ✅ Concluído |
| `slices/bible/ui/components/BibleThreeClickNavigator.tsx` | `BibleThreeClickNavigatorProps` | 15 | **0** | `BibleStudioContext` (Scoped Signals) | ✅ Concluído |
| `apps/ui/src/operator/components/OperatorModalsStack.tsx` | `OperatorModalsStackProps` | 17 | **7** | Consumo direto via `controller` | ✅ Concluído |
| `apps/ui/src/operator/components/OperatorWorkspacePanel.tsx` | `OperatorWorkspacePanelProps` | 16 | **8** | Agrupado em `songs`, `bible`, `handlers` | ✅ Concluído |
| `slices/pptx/ui/components/PptxFilesToolbar.tsx` | `PptxFilesToolbarProps` | 15 | **2** | Agrupado em `state` + `actions` | ✅ Concluído |
| `slices/songs/ui/components/SongEditorTab.tsx` | `SongEditorTabProps` | 14 | **3** | Agrupado em `data` + `actions` | ✅ Concluído |
| `slices/liturgy/ui/components/LiturgyContextMenu.tsx` | `LiturgyContextMenuProps` | 20 | **2** | Agrupado em `target` + `actions` | ✅ Concluído |
| `slices/media/ui/components/MediaGridCard.tsx` | `MediaGridCardProps` | 13 | **2** | Agrupado em `state` + `actions` | ✅ Concluído |
| `slices/media/ui/components/MediaVirtualizedRows.tsx` | `MediaVirtualizedRowsProps` | 16 | **2** | Agrupado em `state` + `actions` | ✅ Concluído |

---

## 4. Limitações e Próximos Passos Conhecidos

- **Bolsas de ações fatiadas por responsabilidade:** `MediaContextMenuActions` foi reduzido de 18 campos planos para 5 campos por modo (`onClose`, `canvas`, `batch`, `folder`, `item`), e `OperatorTopBarToolActions` de 14 campos planos para 4 campos (`onOpenSpotlight`, `onOpenUpdate`, `operation`, `system`).
- **Estabilidade de `Signal` nos controladores (adiado intencionalmente):** `useBibleStudioController`, `useMediaGridController` e `useLiturgyController` ainda retornam parte dos campos desempacotados (`.value`), mas grande parte dos dados também deriva de objetos imutáveis externos (`ScreenState` via `useSyncExternalStore` e TanStack Query). Converter esses controladores para `Signal<T>` só deve ser feito caso profiling mostre re-renderização relevante.
- **Lixo removido na revisão pós-refatoração:** interfaces vazias `*Props {}` com `eslint-disable` em `BibleStudioReadingPane` e `BibleThreeClickNavigator`, e props não consumidas `onAddSelectedSong` / `onAddSongToLiturgy`.

---

## 5. Verificação

Cada refatoração é submetida a todos os portões de qualidade com zero sobreposição:
1. `tsc --noEmit`: zero erros de tipos e checagem estrita de parâmetros.
2. `biome format`: formatação consistente em todo o repositório.
3. `eslint`: sem violações de boundaries, max-lines e regras de exportação de componentes.
4. `fallow`: análise de complexidade ciclomática/cognitiva, duplicações e zero código morto.
5. `bun test`: 100% dos testes unitários e de integração passando.
