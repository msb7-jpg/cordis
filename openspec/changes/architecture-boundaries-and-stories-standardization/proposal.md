# Proposal: Arquitetura em Slices Verticais Coesas, Fronteiras Estritas e Padronização de Stories

## Por que

O Cordis adota a arquitetura de **Vertical Slices** (ADR 0001), mas a evolução rápida da base de código expôs quatro sintomas graves de desorganização e acoplamento:

1. **Pastas Excessivamente Planas (Flat Folders):**
   * `slices/navigation/ui/components` acumulou **50 arquivos**.
   * `slices/automation/ui/components` acumulou **31 arquivos**.
   * `slices/media/ui/components` acumulou **28 arquivos**.
   * `slices/navigation/ui/hooks` acumulou **25 arquivos**.
2. **Efeito Colateral do Gate de 200 Linhas (`max-lines`):**
   * Ao fatiar componentes para obedecer ao limite estrito de 200 linhas, desenvolvedores e agentes extraíram helpers para o caminho de menor atrito: criaram arquivos `*-helpers.ts` jogados diretamente dentro de `ui/components/` (9 arquivos) ou dentro de `hooks/` (**28 arquivos** que não são hooks: 24 em `slices/*/ui/hooks/` + 4 em `apps/ui/src/**/hooks/`).
   * O linter aceita qualquer arquivo `.ts` dentro de `hooks/`, mascarando renderizadores de canvas, resolvedores de colisão e formatadores como se fossem hooks do React.
3. **A "God Slice" `slices/navigation` e Acoplamento Cruzado:**
   * Tornou-se um "junk drawer" que acumula simultaneamente: o Display Engine do telão (`ProjectorScreen`), o TopBar do Operador, a Live Slide Strip, o Estúdio de Temas e Tipografia, a Calibração de Monitores, o Auto-Updater/Diagnósticos do Tauri, o Acesso CLI e o repositório central de `settings.json`.
   * Existem **~50 imports cruzados de UI** entre fatias (incluindo ciclo bidirecional `navigation` ↔ `media`): 6 fatias importam `FrozenIndicatorIcon`/`useFrozenSnapshot` de `navigation`, e `pptx`/`liturgy` importam componentes e helpers internos de `media`.
4. **Poluição Visual de Stories Colocalizadas:**
   * Com **61 arquivos** `*.stories.tsx` colocalizados lado a lado com os componentes (`36` em `apps/ui/src/components/ui/`, sendo 2 em `motion/`, `22` em `slices/*/ui/components/` e `3` em `tools/webgl-backgrounds/`), a listagem de diretórios inchou significativamente.
   * Enquanto os testes unitários foram padronizados em diretórios isolados `__tests__/`, as stories permaneceram soltas na raiz das pastas de componentes.

## O Que Muda

1. **Padronização de Stories em `__stories__/`:**
   * Mover todas as **61 stories** colocalizadas para pastas `__stories__/` (incluindo `apps/ui/src/components/ui/motion/__stories__/`), espelhando a convenção já adotada para `__tests__/`.
   * Atualizar `.storybook/main.ts` e `eslint.config.js` para reconhecer e aplicar overrides estritos em `**/__stories__/**`.
2. **Subpastas por Sub-Domínio / Feature Coesa dentro de Todas as Slices Ricas:**
   * Abandonar o agrupamento estritamente plano dentro de `slices/<domain>/ui/components/` quando uma fatia tiver mais de 8 componentes.
   * Cobrir todas as 9 fatias acima desse limite: `navigation` (50), `automation` (31), `media` (28), `bible` (18), `stage` (16), `remote` (13), `pptx` (11), `songs` (10) e `liturgy` (10).
   * Eliminar os 9 arquivos `.ts` soltos em `ui/components/` (mover para `utils/` ou para a subpasta funcional coesa).
   * Atualizar `dynamicRenderersOverrideConfig` em `eslint.config.js` (que possui 11 paths hardcoded, incluindo a entrada obsoleta `WaveformProgressBar.tsx`) e referências hardcoded em `AGENTS.md` e `.agents/skills/cordis-domain/SKILL.md`.
3. **Higienização e Auditoria de Hooks:**
   * Mover os **28 arquivos** que não começam com `use*` (24 em `slices/*/ui/hooks/` + 4 em `apps/ui/src/**/hooks/`) para `utils/` ou para os subdomínios correspondentes (nenhum deles usa `useRef`/`useEffect`/`useCallback`).
   * Restringir `hooks/` exclusivamente a funções que implementem React Hooks ou consumo de Signals.
4. **Reforço dos Gates Mecânicos no ESLint (sem novas dependências):**
   * Adicionar validação local para que arquivos em `*/ui/hooks/**` e `apps/ui/src/**/hooks/**` devam se chamar `use*.ts` (ou `use-*.ts`).
   * Garantir que a raiz de `ui/components/` não contenha arquivos `.ts` e que `.tsx` sigam `PascalCase.tsx` (estendendo plugin local em `packages/eslint-plugin-component-exports/`).
   * Atualizar `eslint-plugin-boundaries` com estratégia explícita para resolver/desacoplar os ~50 imports cruzados entre fatias da UI (promoção para `@ui/components/ui/`, fachada pública em `index.ts` ou allowlist temporária documentada).
5. **Plano de Desmembramento da Fatia `navigation`:**
   * Definir a migração gradual de responsabilidades para fatias com limites de contexto bem definidos:
     * `slices/projection` (Renderizador de Telão HDMI, blackout, freeze, camadas de palco).
     * `slices/themes` (Tipografia, backgrounds de adoração e bíblia).
     * `slices/settings` (Calibração de monitores, JSONC `settings.json`, diagnósticos e updater).
     * `apps/ui/src/operator/shell` (TopBar, controle de janelas e status de conexão).

## Capabilities

### Novas Capabilities
- `stories-and-tests-directory-standard`: Padronização de todas as 61 stories em pastas `__stories__/`, análogo a `__tests__/`, limpando visualmente as pastas de componentes e unificando as regras de lint e build.
- `vertical-slice-subdomains-and-boundaries`: Estrutura de subpastas semânticas por feature dentro de todas as 9 fatias verticais ricas e isolamento de contratos e componentes públicos.
- `eslint-mechanical-gates-reinforcement`: Novas regras mecânicas locais de linter para proibir arquivos não-hook em `hooks/`, helpers soltos em `components/` e importações profundas entre fatias.

## Impacto

- **Tooling & Linter:** `.storybook/main.ts`, `eslint.config.js` (incluindo `dynamicRenderersOverrideConfig`), `packages/eslint-plugin-component-exports/`.
- **Documentação & Regras de Agentes:** `AGENTS.md`, `GEMINI.md`, `docs/PATTERNS.md`, `.agents/rules/frontend.md`, `.agents/skills/cordis-domain/SKILL.md`.
- **Árvore de Arquivos:** Reorganização interna de `navigation`, `automation`, `media`, `bible`, `stage`, `remote`, `pptx`, `songs`, `liturgy`, `apps/ui/src/components/ui/`, `apps/ui/src/core/tour/hooks/`, `apps/ui/src/operator/hooks/` e `tools/webgl-backgrounds/`.
- **Execução em Ondas:** Recomenda-se separar a execução em PRs independentes (cada uma fechando `make check`): (1) Stories em `__stories__/`, (2) Hooks & helpers, (3) Subpastas + overrides/docs, (4) Desacoplamento cross-slice + gates ESLint.
