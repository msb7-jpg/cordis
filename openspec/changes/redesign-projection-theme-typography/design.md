# Design

## Context

Veja `proposal.md` para motivação e escopo. Estado atual verificado no repositório:

- `slices/navigation/contracts/projector-contracts.ts`: `GlobalThemeConfigSchema` já contém `fontFamily`, `fontSizeScale` (`0.7`–`1.6`), `fontWeight` (`TextFontWeightSchema = z.enum(['normal', 'semibold', 'bold'])`), `textColor`, `textShadow`, `alignment.vertical` (`'top' | 'center' | 'bottom'`) e `safeAreaMarginPercent` (`0`–`30`, default `3`). `mergeProjectorWithTheme` já propaga os 7 campos tipográficos e `DisplayRepository.saveGlobalTheme` valida e persiste em `settings.json` transmitindo via WS.
- `slices/navigation/ui/components/ProjectionThemeModal.tsx` (136 linhas): já implementa o shell `size="2xl"`, `height="fixed-lg"`, `align="top"`, `testId="projection-theme-modal"`, cabeçalho `[Fundos] [Tipografia]` e rodapé `Restaurar Padrões` / `Fechar` / `Salvar Tema Global`.
- `slices/navigation/ui/components/ThemeTypographyFields.tsx` (172 linhas): renderiza grade 2 colunas com `ColorInput` solto ao lado de um `<span>` simples para o HEX.
- `slices/navigation/ui/components/ThemeTypographyPreview.tsx` (59 linhas): envolve `<AspectFitFrame ratio="16/9"><ProjectorScreen isPreview /></AspectFitFrame>` dentro de `max-w-md` (`data-testid="theme-typography-preview"`), exibindo texto fixo de 2 linhas.
- `slices/navigation/ui/components/ProjectorScreen.tsx` (135 linhas): já está listado em `dynamicRenderersOverrideConfig` no `eslint.config.js` (permitindo `style={{ ... }}` dinâmico), enquanto `ThemeTypographyPreview.tsx` não está.
- `slices/navigation/ui/components/ForegroundTextDisplay.tsx` (231 linhas): aplica `padding: ${config.safeAreaMarginPercent}%` no estágio virtual `1920×1080`.
- `slices/navigation/ui/hooks/useAutoFitText.ts` (149 linhas): lê `computed.fontFamily` em `readInnerGeometry`, mas não reexecuta `useLayoutEffect` quando `fontFamily` muda.
- `apps/ui/src/components/ui/icons.tsx` (272 linhas): não exporta `SquareDashed` ainda, embora `lucide-react@0.475.0` já inclua o ícone.
- `e2e/remote-parity-and-motion.e2e.ts` (L13–26): exige `[data-testid="theme-typography-preview"] [data-slot="aspect-fit-frame"]` com `width > 200` e `height > 100`.
- `e2e/operator-console.e2e.ts` (L140–151): exige `projection-theme-modal`, botões `Fundos` e `Tipografia`, `Fechar`, e ausência de `Transições`, `Criar Fundo` e `Presets:`.

## Goals / Non-Goals

**Goals:**
- Entregar o layout em 2 colunas da aba **Tipografia** fiel ao mockup `docs/notes/new-tipograpghy-modal.png`, sem necessidade de rolagem vertical em resoluções padrão de desktop.
- Oferecer prévia fiel 1:1 via `<ProjectorScreen isPreview />` com presets de densidade (`2 linhas`, `4 linhas`, `Versículo`) e guia visual de margem segura exatamente alinhado ao `padding` do texto projetado.
- Permitir edição direta de cor via swatch (`ColorInput`) ou campo HEX validado `#RRGGBB`.
- Atualizar a medição de auto-fit ao trocar `Fonte Padrão`.

**Non-Goals:**
- Alterar `GlobalThemeConfigSchema`, `ProjectorDisplayConfigSchema`, `DisplayRepository` ou contratos de backend/FSM.
- Redesenhar a aba `Fundos` (`ThemeBackgroundPicker.tsx`).
- Alterar `DualBibleColumns.tsx` (que mantém `font-bold` hardcoded — item fora do escopo desta change).
- Adicionar novas dependências externas.

## Decisions

### 1. Guia de margem segura dentro de `ProjectorScreen.tsx` sobre o wrapper não escalado
- **Decisão**: Adicionar prop opcional `showSafeAreaGuide?: boolean` em `ProjectorScreen.tsx` e renderizar uma camada `pointer-events-none` diretamente no `previewWrapperRef` (fora do estágio escalado `1920×1080`) com `padding: `${effectiveConfig.safeAreaMarginPercent}%`` e um `div` interno `h-full w-full border border-dashed border-foreground/35`.
- **Racional (armadilha crítica de CSS)**: Em CSS, `padding` percentual nos **quatro lados** (inclusive `top` e `bottom`) é calculado em relação à **largura** do containing block. Usar `inset: ${percent}%` em um overlay 16:9 produziria margem vertical incorreta (`3%` da altura em vez de `3%` da largura = `5.33%` da altura). Além disso, renderizar fora da escala CSS mantém o tracejado nítido em `1px` em vez de encolher para `~0.25px`, e `ProjectorScreen.tsx` já possui permissão de `style` dinâmico no ESLint (`dynamicRenderersOverrideConfig`).
- **Alternativa descartada**: Desenhar o guia em `ThemeTypographyPreview.tsx` com `inset` — rejeitada por quebrar a paridade geométrica e violar `shadcn/no-inline-styles`.

### 2. Presets de densidade de amostra reutilizando `<ProjectorScreen isPreview />`
- **Decisão**: Manter um mapa tipado (`as const`) em `ThemeTypographyPreview.tsx` com três presets:
  - `'two-lines'` (`2 linhas`): `mode: 'SONG'`, `content: ['Grandioso és Tu, meu Deus', 'Em todo o tempo fiel']`
  - `'four-lines'` (`4 linhas`): `mode: 'SONG'`, estrofe de 4 linhas representativa
  - `'verse'` (`Versículo`): `mode: 'BIBLE'`, versículo com `reference: 'Salmos 23:1 · ACF'`
  Todos usam `INITIAL_SCREEN_STATE.background` para que `resolveEffectiveProjectionBackground` aplique corretamente `globalTheme.defaultBackground` ou `globalTheme.bibleBackground`.
- **Racional**: Cumpre a regra de paridade 1:1 de `docs/notes/remote-desktop-parity-rules.md` e permite testar quebras de linha reais e cor/fundo bíblico antes de salvar.
- **Alternativa descartada**: Renderizar `<p>` paralelo sobre um `<div>` — proibido pelas regras de paridade de preview.

### 3. Split horizontal em 2 colunas sem scroll desnecessário e respeitando `docs/DESIGN.md`
- **Decisão**: Na aba `Tipografia`, usar layout `grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]` preenchendo a altura útil do `ModalBody` (`padding="none"` quando em `Tipografia` ou wrapper interno consistente com o rail `px-5`), coluna esquerda com `border-r border-border-subtle pr-5` e coluna direita com padding **apenas à esquerda** (`pl-5`, regra de split-column de `docs/DESIGN.md`).
- **Controle `Cor do Texto`**: Envolver `<ColorInput size="sm" />` e `<Input variant="ghost" />` dentro de um `<Surface tone="base" border="all" radius="md" className="flex h-8 items-center gap-2 px-2">` alinhado à altura `h-8` do `SelectTrigger` de `Alinhamento Vertical`. Aceitar digitação de `#RRGGBB` (aplicando ao draft apenas quando válido ou ao confirmar/blur, preservando `#FFFFFF` em maiúsculas).
- **Alternativa descartada**: Manter `ColorInput` solto ao lado de `<span>` — não atende ao visual emoldurado do mockup nem permite colar códigos HEX.

### 4. Reatividade do auto-fit a mudanças de `fontFamily`
- **Decisão**: Passar `fontFamily` como dependência adicional no `useLayoutEffect` de `useAutoFitContainer` (`slices/navigation/ui/hooks/useAutoFitText.ts`), sem quebrar assinaturas existentes (parâmetro opcional ou leitura de `config.fontFamily` já presente em `ForegroundTextDisplay`).
- **Alternativa descartada**: Depender apenas do `ResizeObserver` — não dispara quando somente `fontFamily` muda.

## Risks / Trade-offs

- **[Risco] Modal muito baixo ou estreito em viewports `1024×720` cortando o slider inferior ou `Peso (Negrito)`** → Manter `ModalBody` com fallback rolável quando necessário e verificar visualmente em `1024×720` e `1280×720` que ambos os painéis cabem sem overflow horizontal (`min-w-0` nos filhos do grid).
- **[Risco] `fontFamily` de fonte local não carregada disparar recálculo repetido** → `useAutoFitText` já utiliza cache LRU (`auto-fit-measure.ts`) indexado por `fontFamily`, mantendo recálculos leves.
- **[Risco] Conflito com diff não-stageado em `useProjectionThemeDraft.ts`** → Durante a implementação, decidir/confirmar com o usuário se os toasts permanecem `"Tema Global"` (canônico em `docs/DESIGN.md`) ou `"Tema"`.
- **[Risco] Limite de 200 linhas de código por módulo UI** → `ProjectionThemeModal.tsx` (136), `ThemeTypographyPreview.tsx` (59), `ThemeTypographyFields.tsx` (172) e `ProjectorScreen.tsx` (135) têm folga; extrair presets/constantes para helper dedicado caso algum arquivo se aproxime de 190 linhas efetivas.
