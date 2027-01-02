# Spec Delta: Subdomínios Coesos em Slices Verticais e Fronteiras Estritas

## Purpose

Definir a disciplina de agrupamento de componentes por subdomínio/feature dentro de fatias verticais ricas, eliminar arquivos auxiliares soltos em locais inapropriados e restringir vazamento de fronteiras entre fatias.

## ADDED Requirements

### Requirement: Slices com mais de 8 componentes organizam sua UI em subpastas funcionais
Toda fatia cujo módulo de UI possua mais de 8 componentes React DEVE organizar os componentes em subpastas temáticas (ex: `components/canvas/`, `components/nodes/`, `components/history/`). É PROIBIDO manter mais de 15 componentes planos no mesmo nível de diretório. Essa regra abrange todas as 9 slices atuais acima do limite: `navigation`, `automation`, `media`, `bible`, `stage`, `remote`, `pptx`, `songs` e `liturgy`.

#### Scenario: Visualização de componentes de fatias complexas
- **WHEN** o diretório `components/` de qualquer uma dessas 9 slices é inspecionado
- **THEN** os componentes estão agrupados em subpastas coesas por funcionalidade, e não em uma pasta plana única

### Requirement: Arquivos na pasta `hooks/` devem ser exclusivamente React Hooks
Todo arquivo dentro de qualquer diretório `hooks/` (`slices/*/ui/hooks/` e `apps/ui/src/**/hooks/`) DEVE começar com o prefixo `use` (em camelCase ou kebab-case com `use-`) e DEVE exportar uma função de hook React ou Signal.
Funções utilitárias puras, formatadores, renderizadores de canvas e ações de negócio DEVEM residir em `utils/`, `services/` ou subpastas de feature.

#### Scenario: Helper não-hook colocado em `hooks/`
- **WHEN** um arquivo como `node-collision.ts` ou `timer-actions.ts` é criado
- **THEN** ele DEVE ser posicionado em `utils/` e NUNCA em `hooks/`

### Requirement: A raiz de `components/` não contém arquivos utilitários `.ts`
Arquivos com extensão `.ts` que não renderizam JSX (catálogos de dados, helpers, formatadores) NÃO DEVEM residir soltos na raiz de `ui/components/`. Eles DEVEM ser movidos para `ui/utils/` ou encapsulados na subpasta temática correspondente.

#### Scenario: Fatiamento de componente por limite de 200 linhas
- **WHEN** um componente ultrapassa 200 linhas e suas funções auxiliares puras são extraídas
- **THEN** os helpers devem ser posicionados em um módulo dentro de `utils/` ou na subpasta coesa da feature, e não jogados soltos na raiz de `components/`
