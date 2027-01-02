# Proposal

## Why

A aba **Tipografia** de `ProjectionThemeModal` ainda exibe um layout empilhado em coluna única com controles acima e uma prévia limitada (`max-w-md`) abaixo, exigindo rolagem vertical para ajustar fonte, alinhamento, tamanho, margem e peso ao mesmo tempo em que se observa o resultado no telão.

O novo design documentado em `docs/notes/notes.md` (referência visual `docs/notes/new-tipograpghy-modal.png`) reorganiza a aba em duas colunas lado a lado: prévia 16:9 ampliada à esquerda com guias de margem segura e presets rápidos de densidade de texto (`2 linhas`, `4 linhas`, `Versículo`), e controles tipográficos empilhados à direita — sem nenhuma alteração de schema ou backend.

## What Changes

- **Layout em 2 colunas na aba Tipografia (`ProjectionThemeModal.tsx`, `ThemeTypographyPreview.tsx`, `ThemeTypographyFields.tsx`)**:
  - Cabeçalho preserva `Paintbrush` + `"Tema da Projeção"`, `SegmentedControl` `[Fundos] [Tipografia]` e botão de fechar `✕` (enquadrando o ícone em uma superfície elevada discreta conforme o mockup).
  - Coluna esquerda (~55–60%, com divisor vertical `border-r border-border-subtle`): cabeçalho `PRÉVIA DA PROJEÇÃO` + `<Badge variant="secondary" size="xs">16:9</Badge>`, `<AspectFitFrame ratio="16/9">` ocupando toda a largura da coluna (removendo `max-w-md`) com `<ProjectorScreen isPreview showSafeAreaGuide />`, e barra inferior contendo `SegmentedControl` `[2 linhas] [4 linhas] [Versículo]` + botão toggle `[Guias de margem]` (`aria-pressed`, ativo por padrão).
  - Coluna direita (~40–45%, padding apenas à esquerda `pl-*` conforme `docs/DESIGN.md`): pilha vertical com (1) `Fonte Padrão` em largura total, (2) grid de 2 colunas para `Alinhamento Vertical` e `Cor do Texto` (swatch + campo HEX `#RRGGBB` emoldurado na altura `h-8`), (3) slider `Tamanho do Texto` com percentual, (4) slider `Margem Segura Padrão` com percentual e (5) `SegmentedControl` `Peso (Negrito)` `[Normal] [Semi] [Bold]`.
  - Rodapé preservado: `"Restaurar Padrões"` (ghost à esquerda), `"Fechar"` (ghost) e `"Salvar Tema Global"` (`StatefulButton` primário à direita).
- **Guias de margem segura pixel-exact em `ProjectorScreen.tsx`**:
  - Adicionar prop opcional `showSafeAreaGuide?: boolean` renderizando uma moldura pontilhada sobre o wrapper **não escalado** (`previewWrapperRef`) usando `padding: ${effectiveConfig.safeAreaMarginPercent}%` (para espelhar exatamente a resolução percentual relativa à largura de `ForegroundTextDisplay` e manter o traço tracejado nítido em `1px`).
- **Ícone `SquareDashed` em `apps/ui/src/components/ui/icons.tsx`**:
  - Exportar `SquareDashed` via `adaptIcon` (mantendo `strokeWidth={1.5}` travado) para o botão `[Guias de margem]`.
- **Reatividade de auto-fit ao trocar `fontFamily` (`useAutoFitText.ts`)**:
  - Garantir que `useAutoFitContainer` reexecute a medição de tamanho ótimo quando `config.fontFamily` mudar.
- **Reconciliação de microcopy**:
  - Alinhar as mensagens de toast de salvamento (`useProjectionThemeDraft.ts`) ao termo canônico `"Tema Global"` definido em `docs/DESIGN.md` e no botão do rodapé `"Salvar Tema Global"` (sem alterar o diff não-stageado durante este planejamento).

## Capabilities

### New Capabilities
- `projection-theme-typography-modal`: Reorganiza a aba de Tipografia do modal de Tema da Projeção em layout de 2 colunas com prévia 16:9 ao vivo em escala cheia, guias de margem segura pixel-exact, presets de densidade de texto (`2 linhas`, `4 linhas`, `Versículo`), seletor de cor com swatch + HEX emoldurado e refit automático ao alterar a família da fonte.

### Modified Capabilities
<!-- Nenhuma spec existente em openspec/specs/. -->

## Impact

- **UI (`slices/navigation/ui/`)**: `components/ProjectionThemeModal.tsx`, `components/ThemeTypographyPreview.tsx`, `components/ThemeTypographyFields.tsx`, `components/ProjectorScreen.tsx`, `hooks/useAutoFitText.ts`, `hooks/useProjectionThemeDraft.ts` (reconciliação de toast durante implementação).
- **Design System (`apps/ui/src/components/ui/`)**: `icons.tsx` (exportar `SquareDashed` de `lucide-react`).
- **Schema / Daemon**: Nenhum impacto — `GlobalThemeConfigSchema` (`slices/navigation/contracts/projector-contracts.ts`) e `DisplayRepository` já suportam todos os campos.
- **Testes & Docs**: Preservar assertions de `e2e/operator-console.e2e.ts` e `e2e/remote-parity-and-motion.e2e.ts`; adicionar testes unitários cobrindo presets de amostra e toggle de guias de margem; atualizar `docs/FLOWS.md` se o fluxo de edição do tema ganhar detalhes.
