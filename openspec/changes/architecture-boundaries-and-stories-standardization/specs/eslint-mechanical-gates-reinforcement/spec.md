# Spec Delta: Reforço Mecânico de Gates de Arquitetura no ESLint

## Purpose

Enforçar mecanicamente no `make check` as restrições de nomenclatura de hooks, proibição de arquivos auxiliares soltos em componentes e isolamento de importações entre fatias.

## ADDED Requirements

### Requirement: O ESLint valida a nomenclatura de arquivos em diretórios `hooks/` sem novas dependências
A configuração de ESLint DEVE validar via regra local (sem adicionar dependências externas como `eslint-plugin-unicorn`) que arquivos dentro de `**/hooks/**` (`slices/*/ui/hooks/**` e `apps/ui/src/**/hooks/**`) possuam nomes iniciados por `use`.

#### Scenario: Arquivo utilitário é criado na pasta `hooks/`
- **WHEN** um arquivo `slices/automation/ui/hooks/canvas-mutations.ts` ou `apps/ui/src/operator/hooks/operator-workspace-helpers.ts` é inspecionado pelo ESLint
- **THEN** o linter deve apontar erro de nomenclatura ou restrição de pasta, exigindo que resida em `utils/`

### Requirement: O plugin local `component-exports` exige que arquivos `.tsx` exportem apenas componentes PascalCase
A implementação local em `packages/eslint-plugin-component-exports/` DEVE ser estendida para validar que todo arquivo `.tsx` dentro de `slices/*/ui/components/**` tenha nome em `PascalCase.tsx` (enquanto `kebab-case.tsx` permanece restrito às primitivas em `apps/ui/src/components/ui/`) e exporte componentes React correspondentes.

#### Scenario: Arquivo com nomenclatura inconsistente
- **WHEN** o arquivo `topbar-tools-entries.tsx` é inspecionado
- **THEN** ele deve ser renomeado para refletir o componente exportado (`TopBarToolsMenuSections.tsx`) ou convertido para helper puro `.ts` se não for um componente

### Requirement: Overrides por path em `eslint.config.js` acompanham as subpastas
O bloco `dynamicRenderersOverrideConfig` em `eslint.config.js` DEVE refletir os novos caminhos em subpastas de todos os renderizadores ativos com estilos dinâmicos e remover entradas obsoletas (ex: `WaveformProgressBar.tsx`).

#### Scenario: Renderizador movido para subpasta funcional
- **WHEN** `ProjectorScreen.tsx` é movido para `slices/navigation/ui/components/projector/ProjectorScreen.tsx`
- **THEN** `dynamicRenderersOverrideConfig` corresponde ao novo caminho e `make check` não falha em `shadcn/no-inline-styles`

### Requirement: `eslint-plugin-boundaries` audita importações profundas entre fatias
A política de dependências do `eslint-plugin-boundaries` DEVE proibir importações diretas de arquivos internos de uma slice por outra slice (ex: `slices/A` importando de `slices/B/ui/components/**`, `hooks/**` ou `store/**`), permitindo apenas o consumo de contratos em `slices/B/contracts`, fachadas públicas (`index.ts`) ou módulos promovidos para `@ui/components/ui/` / `packages/core`. Caso algum acoplamento dependa da Fase B de desmembramento, ele DEVE constar em allowlist temporária mínima na configuração do linter.

#### Scenario: Slice consome componente interno de outra slice
- **WHEN** `slices/songs/ui/components/backgrounds/SongBackgroundPickerView.tsx` tenta importar `SlidePreviewCard` diretamente de `slices/navigation/ui/components/live-strip/SlidePreviewCard`
- **THEN** o linter deve rejeitar a importação ou exigir que o componente seja promovido para `@ui/components/ui/` ou exposto na fachada pública
