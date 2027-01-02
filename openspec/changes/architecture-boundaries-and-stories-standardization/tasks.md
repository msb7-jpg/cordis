# Tasks: Arquitetura em Slices Verticais Coesas, Fronteiras Estritas e Padronização de Stories

> Executar em **ondas independentes** (cada onda fecha `make check` antes da próxima).

## Onda 1: Padronização de Stories em `__stories__/`

- [x] 1.1 Criar `apps/ui/src/components/ui/__stories__/` e mover as 34 stories da raiz para dentro dele; criar `apps/ui/src/components/ui/motion/__stories__/` e mover as 2 stories de motion (`presence-primitives.stories.tsx`, `tour-overlay.stories.tsx`).
- [x] 1.2 Mover as 22 stories colocalizadas em `slices/*/ui/components/` para suas respectivas pastas `__stories__/`.
- [x] 1.3 Mover as 3 stories de `tools/webgl-backgrounds/` para `tools/webgl-backgrounds/__stories__/`.
- [x] 1.4 Atualizar os globs em `.storybook/main.ts` para apontar para `**/__stories__/*.stories.@(ts|tsx)`.
- [x] 1.5 Atualizar `eslint.config.js` (`storiesOverrideConfig`) para aplicar as exceções baseando-se em `**/__stories__/**`.
- [x] 1.6 Rodar `make check`, `bunx storybook tools docs list` e `bun run build-storybook` para validar que todas as **61 stories** continuam compilando e indexadas.

---

## Onda 2: Higienização e Despejo de Falsos Hooks e Helpers

- [x] 2.1 Mover os **24 arquivos `.ts`** que não começam com `use*` de `slices/*/ui/hooks/` para `slices/*/ui/utils/`:
  - `slices/navigation/ui/hooks/` (7): `frost-crystal-renderer.ts`, `frost-frame-painter.ts`, `auto-fit-measure.ts`, `fullscreen-video-sync.ts`, `monitor-detection.ts`, `projector-presets.ts`, `live-slide-strip-helpers.ts`.
  - `slices/automation/ui/hooks/` (6): `automation-canvas-helpers.ts`, `automation-error-formatter.ts`, `automation-node-template.ts`, `canvas-actions.ts`, `canvas-mutations.ts`, `node-collision.ts`.
  - `slices/bible/ui/hooks/` (4): `bible-studio-controller-helpers.ts`, `bible-studio-actions.ts`, `bible-studio-helpers.ts`, `verse-range-helpers.ts`.
  - `slices/media/ui/hooks/` (3): `marquee-selection-helpers.ts`, `media-grid-helpers.ts`, `media-grid-actions.ts`.
  - `slices/pptx/ui/hooks/` (2): `pptx-files-helpers.ts`, `pptx-files-actions.ts`.
  - `slices/stage/ui/hooks/` (2): `timer-payload.ts`, `timer-actions.ts`.
- [x] 2.2 Mover os **4 arquivos `.ts`** que não começam com `use*` em `apps/ui/src/**/hooks/` para `utils/`:
  - `apps/ui/src/core/tour/hooks/tour-placement.ts` → `apps/ui/src/core/tour/utils/`.
  - `apps/ui/src/operator/hooks/` (3): `liturgy-action-helpers.ts`, `operator-projection-helpers.ts`, `operator-workspace-helpers.ts` → `apps/ui/src/operator/utils/`.
- [x] 2.3 Mover os **9 arquivos `.ts`** soltos em `ui/components/` para `ui/utils/`:
  - `topbar-tool-catalog.ts`, `cli-command-catalog.ts`, `remote-liturgy-projector.ts`, `media-grid-card-helpers.ts`, `media-grid-panel-helpers.ts`, `media-unified-rows.ts`, `unified-player-helpers.ts`, `pptx-files-menu-helpers.ts`, `automation-history-helpers.ts`.
- [x] 2.4 Renomear `topbar-tools-entries.tsx` para PascalCase (`TopBarToolsMenuSections.tsx`) ou converter para helper `.ts` em `ui/utils/`.
- [x] 2.5 Atualizar todos os imports correspondentes (incluindo `AGENTS.md` se `media-grid-card-helpers.ts` mudar) e validar com `make check`.

---

## Onda 3: Subpastas Semânticas em Todas as 9 Slices Ricas

- [x] 3.1 Reorganizar `slices/automation/ui/components/` em: `canvas/`, `nodes/`, `inspectors/`, `history/`, `integrations/`.
- [x] 3.2 Reorganizar `slices/media/ui/components/` em: `grid/`, `context-menu/`, `player/`, `preview/`.
- [x] 3.3 Reorganizar `slices/navigation/ui/components/` em: `projector/`, `live-strip/`, `theme-studio/`, `topbar/`, `system-modals/` (incluindo `PreviewAmbientGlow.tsx`, `TourSampleLiveStrip.tsx`, `FrozenIndicatorIcon.tsx`, `DiagnosticsUpdaterSection.tsx`, `MonitorCalibrationSection.tsx`, `MonitorTypographySection.tsx`, `BroadcastStylePreview.tsx`, `CliCommandRow.tsx`).
- [x] 3.4 Reorganizar `slices/bible/ui/components/` em: `studio/`, `navigator/`, `search/`, `workspace/`.
- [x] 3.5 Reorganizar `slices/stage/ui/components/` em: `shell/`, `alerts/`, `timer/`.
- [x] 3.6 Reorganizar `slices/remote/ui/components/` em: `operator/`, `preacher/`, `server/`.
- [x] 3.7 Reorganizar `slices/pptx/ui/components/` em: `files/`, `deck/`.
- [x] 3.8 Reorganizar `slices/songs/ui/components/` em: `editor/`, `backgrounds/`, `importer/`.
- [x] 3.9 Reorganizar `slices/liturgy/ui/components/` em: `schedule/`, `notes/`.
- [x] 3.10 Atualizar `dynamicRenderersOverrideConfig` em `eslint.config.js` (10 paths ativos + remover entrada obsoleta `WaveformProgressBar.tsx`).
- [x] 3.11 Atualizar paths hardcoded em `AGENTS.md` e `.agents/skills/cordis-domain/SKILL.md`.
- [x] 3.12 Atualizar imports internos/externos e validar com `make check`.

---

## Onda 4: Cross-Slice Boundaries, Gates Mecânicos no ESLint & Documentação

- [x] 4.1 Aplicar a tabela de resolução de cross-slice imports do `design.md` §4.1 (promover primitivas agnósticas para `@ui/components/ui/`, helpers puros para `apps/ui/src/core/` ou `packages/core`, e expor componentes de domínio via `index.ts` público).
- [x] 4.2 Implementar regra local de ESLint (sem novas dependências) para exigir que arquivos em `*/ui/hooks/**` e `apps/ui/src/**/hooks/**` comecem com `use`.
- [x] 4.3 Implementar verificação local para proibir arquivos `.ts` soltos na raiz de `ui/components/` e exigir `PascalCase.tsx` em `slices/*/ui/components/**` (estendendo `packages/eslint-plugin-component-exports/`).
- [x] 4.4 Configurar `eslint-plugin-boundaries` para restringir cross-slice imports profundos de UI (`ui/components/**`, `ui/hooks/**`, `ui/store/**`), com allowlist temporária mínima e explícita apenas para o que depender da Fase B.
- [x] 4.5 Atualizar `docs/PATTERNS.md`, `AGENTS.md` e `.agents/rules/frontend.md` documentando as regras de subpastas por feature, pasta `__stories__/` e destinação estrita de helpers.
- [ ] 4.6 Rodar a suíte completa de verificação (`make check` + `make test-e2e`). *(Status: `make check`, `bun run lint` sem warnings, `bun run build` e `bun run build-storybook` passaram; `make test-e2e` bloqueado no ambiente atual por `EADDRINUSE` na porta `4040` em nível de host/WSL2, inclusive para `Bun.serve({ port: 4040 })` isolado.)*
