# Spec Delta: Padrão de Diretório para Stories (`__stories__/`)

## Purpose

Estabelecer a convenção de diretório `__stories__/` para todos os arquivos de documentação e teste visual do Storybook (`*.stories.tsx`), garantindo despoluição visual das pastas de componentes e simetria com a convenção de testes unitários (`__tests__/`).

## ADDED Requirements

### Requirement: Arquivos de Storybook residem exclusivamente em pastas `__stories__/`
Todas as stories do Storybook (`*.stories.tsx`, `*.stories.ts`) DEVEM residir dentro de uma pasta `__stories__/` no mesmo nível ou subdiretório do componente ao qual pertencem (incluindo subpastas como `apps/ui/src/components/ui/motion/__stories__/`). É PROIBIDO manter arquivos `*.stories.tsx` soltos na raiz de pastas de componentes.

#### Scenario: Listagem de diretório de componentes não exibe arquivos de stories
- **WHEN** um desenvolvedor ou agente inspeciona o diretório `apps/ui/src/components/ui/` ou qualquer pasta `components/` de uma slice
- **THEN** apenas os componentes de produção e seus exports aparecem na raiz da pasta, enquanto as stories residem na pasta `__stories__/`

### Requirement: Storybook indexa e compila stories a partir das pastas `__stories__/`
A configuração de stories em `.storybook/main.ts` DEVE carregar os arquivos a partir do padrão de glob `**/__stories__/*.stories.@(ts|tsx)`.

#### Scenario: Execução do catálogo Storybook via CLI
- **WHEN** o comando `bunx storybook tools docs list` é executado
- **THEN** todos os 61 arquivos de stories (`36` em `apps/ui/src/components/ui/`, `22` em `slices/*/ui/components/` e `3` em `tools/webgl-backgrounds/`) continuam sendo indexados e descobertos com sucesso

### Requirement: Overrides de ESLint e TSConfig aplicam-se ao padrão `__stories__/`
As exceções de regras de linting para arquivos de Storybook (relaxamento de `max-lines`, `component-exports`, etc.) DEVEM ser aplicadas ao padrão de glob `**/__stories__/**`.

#### Scenario: Execução do gate mecânico completo
- **WHEN** o comando `make check` é executado
- **THEN** as stories dentro de `__stories__/` passam nas checagens estritas sem emitir alertas ou erros de linter
