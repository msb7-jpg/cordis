# Design: Arquitetura em Slices Verticais Coesas, Fronteiras Estritas e Padronização de Stories

## 1. Visão Geral da Arquitetura Alvo

A arquitetura do Cordis continuará sendo baseada em **Vertical Slices**, mas evoluindo da camada rasa técnica (`components/`, `hooks/`) para **Cohesive Feature Packaging** dentro de cada fatia.

### 1.1 Layout Interno Padronizado para Slices Ricas

Quando uma fatia ultrapassa 8 componentes ou atende a múltiplos sub-fluxos, sua estrutura de UI deve ser organizada da seguinte forma:

```text
slices/<domain>/ui/
├── components/
│   ├── <sub-feature-a>/
│   │   ├── FeatureAView.tsx
│   │   ├── FeatureAItem.tsx
│   │   ├── feature-a-helpers.ts     # Helpers encapsulados da feature
│   │   └── __stories__/             # Stories da sub-feature isoladas
│   │       └── FeatureAView.stories.tsx
│   ├── <sub-feature-b>/
│   │   ├── FeatureBView.tsx
│   │   └── __stories__/
│   │       └── FeatureBView.stories.tsx
│   └── __stories__/                 # Stories de componentes top-level
├── hooks/                           # APENAS use*.ts
│   ├── useFeatureAController.ts
│   └── useFeatureB.ts
├── utils/                           # Funções puras, cálculos, formatters
│   ├── calculation-engine.ts
│   └── text-helpers.ts
├── services/                        # Clientes Ky / HTTP
├── queries/                         # TanStack Query keys e options
└── __tests__/                       # Testes unitários de UI e hooks
```

---

## 2. Padronização de Stories (`__stories__/`)

### 2.1 Por que `__stories__/` é superior à colocalização plana no Cordis

1. **Despoluição Visual Imediata:**
   Em `apps/ui/src/components/ui/`, **36 stories** (34 na raiz + 2 em `motion/`) estavam colocalizadas junto aos 51 arquivos de produção. Com `__stories__/`:
   * A pasta raiz `components/ui/` exibe apenas os componentes/primitivas de produção e seus exports.
   * As 2 stories de `components/ui/motion/` (`presence-primitives.stories.tsx`, `tour-overlay.stories.tsx`) ficam em `components/ui/motion/__stories__/`.
   * O desenvolvedor e o agente conseguem bater o olho e encontrar os componentes rapidamente.
2. **Paridade com `__tests__/`:**
   Todo o ecossistema do projeto já utiliza pastas `__tests__/` para testes unitários. Adotar `__stories__/` cria uma simetria cognitiva natural:
   * Código em produção: raiz da pasta / subpasta temática.
   * Validação de comportamento: `__tests__/`.
   * Documentação visual e cenários interativos: `__stories__/`.
3. **Isolamento de Regras do ESLint e Bundlers:**
   * Em vez de fazer matches de arquivos com extensões `.stories.tsx` dispersos, o ESLint pode aplicar regras relaxadas ou específicas diretamente pelo glob `**/__stories__/**`.
   * O bundle de produção (`vite.config.ts`) tem garantia trivial de que nenhuma story entrará na árvore de build.

### 2.2 Configuração do Storybook

Em `.storybook/main.ts`, os globs de busca são simplificados:

```typescript
const config: StorybookConfig = {
  stories: [
    '../apps/ui/src/components/ui/**/__stories__/*.stories.@(ts|tsx)',
    '../slices/*/ui/**/__stories__/*.stories.@(ts|tsx)',
    '../apps/ui/src/operator/**/__stories__/*.stories.@(ts|tsx)',
    '../tools/webgl-backgrounds/**/__stories__/*.stories.@(ts|tsx)',
  ],
  // ...
};
```

---

## 3. Desmantelamento dos Sintomas de Flat Folders

### 3.1 Higienização em `slices/automation/ui/`
Atualmente com 31 arquivos (27 `.tsx`, 1 `.ts`, 3 stories) e 13 hooks planos. Reorganização:
* `components/canvas/`: `AutomationCanvas.tsx`, `AutomationCanvasToolbar.tsx`, `AutomationAddNodeMenu.tsx`, `AutomationFlowsDrawer.tsx`, `AutomationModal.tsx`.
* `components/nodes/`: `ActionNode.tsx`, `ConditionNode.tsx`, `SwitchNode.tsx`, `TriggerNode.tsx`, `MergeNode.tsx`, `AutomationNodeExecBadge.tsx`.
* `components/inspectors/`: `AutomationNodeInspector.tsx`, `AutomationActionFields.tsx`, `AutomationConditionFields.tsx`, `AutomationFsmActionFields.tsx`, `AutomationLumikitActionFields.tsx`, `AutomationNotifyActionFields.tsx`, `AutomationObsActionFields.tsx`, `AutomationSwitchFields.tsx`.
* `components/history/`: `AutomationHistoryPanel.tsx`, `AutomationHistoryGraphView.tsx`, `AutomationHistoryInspector.tsx`.
* `components/integrations/`: `ObsConnectionModal.tsx`, `LumikitConnectionModal.tsx`, `LumikitPageStepper.tsx`, `LumikitSceneIcon.tsx`, `ConnectionFeedbackBanner.tsx`.
* **Movimentação de Helpers/Falsos Hooks:**
  * De `ui/components/` para `ui/utils/`: `automation-history-helpers.ts`.
  * De `ui/hooks/` para `ui/utils/`: `automation-canvas-helpers.ts`, `automation-error-formatter.ts`, `automation-node-template.ts`, `canvas-actions.ts`, `canvas-mutations.ts`, `node-collision.ts`.

### 3.2 Higienização em `slices/media/ui/`
Atualmente com 28 arquivos (19 `.tsx`, 4 `.ts`, 5 stories) planos. Reorganização:
* `components/grid/`: `MediaGridPanel.tsx`, `MediaGridCard.tsx`, `MediaGridToolbar.tsx`, `MediaGridOverlays.tsx`, `MediaGridStatusView.tsx`, `MediaVirtualizedRows.tsx`, `MediaFolderBreadcrumbs.tsx`, `FolderPreviewCard.tsx`, `LibrarySelectionBar.tsx`.
* `components/context-menu/`: `MediaContextMenu.tsx`, `MediaContextItemSection.tsx`, `MediaContextDirectorySections.tsx`, `MediaContextBatchSection.tsx`.
* `components/player/`: `UnifiedMediaPlayerPanel.tsx`, `PlayerTransportControls.tsx`, `PlayerEqualizerDrawer.tsx`, `UnifiedPlayerEmptyState.tsx`.
* `components/preview/`: `MediaPreviewModal.tsx`, `MediaVideoThumb.tsx`.
* **Movimentação de Helpers/Falsos Hooks:**
  * De `ui/components/` para `ui/utils/`: `media-grid-card-helpers.ts`, `media-grid-panel-helpers.ts`, `media-unified-rows.ts`, `unified-player-helpers.ts`.
  * De `ui/hooks/` para `ui/utils/`: `marquee-selection-helpers.ts`, `media-grid-helpers.ts`, `media-grid-actions.ts`.

### 3.3 Higienização de `slices/navigation` e Plano de Desmembramento
* **Fase A (Imediata - Agrupamento e Limpeza):**
  * `components/projector/`: `ProjectorScreen.tsx`, `BackgroundVideoLoop.tsx`, `ForegroundTextDisplay.tsx`, `DualBibleColumns.tsx`, `FrostBorderOverlay.tsx`, `BlackoutOverlay.tsx`, `BlurredFillImage.tsx`, `CountdownOverlayDisplay.tsx`, `ProjectorStageLayers.tsx`, `SongCoverDisplay.tsx`, `PreviewAmbientGlow.tsx`.
  * `components/live-strip/`: `LiveSlideStrip.tsx`, `LiveSlideStripHeader.tsx`, `LiveSlideThumbCard.tsx`, `SlidePreviewCard.tsx`, `OutputMonitorPanel.tsx`, `OutputControlsToolbar.tsx`, `TourSampleLiveStrip.tsx`, `FrozenIndicatorIcon.tsx`.
  * `components/theme-studio/`: `ProjectionThemeModal.tsx`, `ThemeBackgroundPicker.tsx`, `ThemeTypographyFields.tsx`, `ThemeTypographyPreview.tsx`.
  * `components/topbar/`: `OperatorTopBar.tsx`, `TopBarElapsedClock.tsx`, `TopBarEventMenu.tsx`, `TopBarMonitorButton.tsx`, `TopBarStageStatusButtons.tsx`, `TopBarToolSlots.tsx`, `TopBarToolsMenu.tsx`, `WindowControls.tsx`, `TopBarToolsMenuSections.tsx` (renomeado de `topbar-tools-entries.tsx`).
  * `components/system-modals/`: `DiagnosticsModal.tsx`, `DiagnosticsUpdaterSection.tsx`, `MonitorConfigModal.tsx`, `MonitorCalibrationSection.tsx`, `MonitorTypographySection.tsx`, `BroadcastStyleModal.tsx`, `BroadcastStylePreview.tsx`, `CliAccessModal.tsx`, `CliCommandRow.tsx`.
  * **Movimentação de Helpers/Falsos Hooks:**
    * De `ui/components/` para `ui/utils/`: `cli-command-catalog.ts`, `topbar-tool-catalog.ts`.
    * De `ui/hooks/` para `ui/utils/`: `frost-crystal-renderer.ts`, `frost-frame-painter.ts`, `auto-fit-measure.ts`, `fullscreen-video-sync.ts`, `monitor-detection.ts`, `projector-presets.ts`, `live-slide-strip-helpers.ts`.
* **Fase B (Evolução de Domínio):**
  * Desmembrar `slices/navigation` em:
    * `slices/projection`: Display engine puro e camadas de projeção.
    * `slices/themes`: Editor visual e contratos de temas/tipografia.
    * `slices/settings`: Monitores, JSONC `settings.json`, diagnósticos e CLI.
    * `apps/ui/src/operator/shell`: TopBar, controle de janelas e navegação do operador.

### 3.4 Higienização em `slices/bible/ui/`
Atualmente com 18 arquivos (16 `.tsx`, 2 stories) planos. Reorganização:
* `components/studio/`: `BibleStudioModal.tsx`, `BibleStudioChapterToolbar.tsx`, `BibleStudioFooter.tsx`, `BibleStudioKeywordResults.tsx`, `BibleStudioReadingPane.tsx`, `BibleStudioSearchBar.tsx`.
* `components/navigator/`: `BibleThreeClickNavigator.tsx`, `BibleBookChapterBrowser.tsx`, `BibleBookGridSection.tsx`, `BibleVerseGrid.tsx`, `BibleVerseGridHeader.tsx`, `BibleShortcutHint.tsx`.
* `components/search/`: `BibleSearchExplorer.tsx`, `BibleSearchRangeCard.tsx`.
* `components/workspace/`: `BibleWorkspacePanel.tsx`, `BibleDownloadModal.tsx`.
* **Movimentação de Falsos Hooks:** `bible-studio-controller-helpers.ts`, `bible-studio-actions.ts`, `bible-studio-helpers.ts`, `verse-range-helpers.ts` saem de `ui/hooks/` para `ui/utils/`.

### 3.5 Higienização em `slices/stage/ui/`
Atualmente com 16 arquivos (13 `.tsx`, 3 stories) planos. Reorganização:
* `components/shell/`: `StageView.tsx`, `StageHeader.tsx`, `StageTabLayout.tsx`, `StageTabPanel.tsx`, `LowerThirdOverlay.tsx`.
* `components/alerts/`: `ActiveAlertQueueStack.tsx`, `AlertsControlModal.tsx`, `AlertsTabPanel.tsx`, `StageMessageModal.tsx`.
* `components/timer/`: `TimerControlModal.tsx`, `TimerModeInput.tsx`, `TimerReadoutCard.tsx`, `TimerTabPanel.tsx`.
* **Movimentação de Falsos Hooks:** `timer-payload.ts`, `timer-actions.ts` saem de `ui/hooks/` para `ui/utils/`.

### 3.6 Higienização em `slices/remote/ui/`
Atualmente com 13 arquivos (12 `.tsx`, 1 `.ts`) planos. Reorganização:
* `components/operator/`: `OperatorRemoteView.tsx`, `OperatorRemoteBibleTab.tsx`, `OperatorRemoteControlTab.tsx`, `OperatorRemoteLiturgyTab.tsx`, `OperatorRemoteSecondaryTabs.tsx`.
* `components/preacher/`: `PreacherRemoteView.tsx`, `SlideStageCarousel.tsx`, `AdjacentSlidePeekCard.tsx`, `SlideHoldLightbox.tsx`.
* `components/server/`: `RemotePairingModal.tsx`, `RemoteScreensPanel.tsx`, `RemoteServerControls.tsx`.
* **Movimentação de Helpers:** `remote-liturgy-projector.ts` sai de `ui/components/` para `ui/utils/`.

### 3.7 Higienização em `slices/pptx/ui/`
Atualmente com 11 arquivos (9 `.tsx`, 1 `.ts`, 1 story) planos. Reorganização:
* `components/files/`: `PptxFilesPanel.tsx`, `PptxFilesToolbar.tsx`, `PptxFilesContextMenu.tsx`, `PptxFilesStatusView.tsx`, `PptxBatchRerenderMenu.tsx`, `PptxRenderProgressBar.tsx`.
* `components/deck/`: `PptxDeckModal.tsx`, `PptxDeckRow.tsx`, `PptxPreviewModal.tsx`.
* **Movimentação de Helpers/Falsos Hooks:**
  * De `ui/components/` para `ui/utils/`: `pptx-files-menu-helpers.ts`.
  * De `ui/hooks/` para `ui/utils/`: `pptx-files-helpers.ts`, `pptx-files-actions.ts`.

### 3.8 Higienização em `slices/songs/ui/`
Atualmente com 10 arquivos (9 `.tsx`, 1 story) planos. Reorganização:
* `components/editor/`: `SongEditorTab.tsx`, `SongStanzaGrid.tsx`, `SongSearchList.tsx`, `SongHistoryModal.tsx`.
* `components/backgrounds/`: `SongBackgroundPickerView.tsx`, `SongBackgroundPickerGrid.tsx`.
* `components/importer/`: `SongImporterModal.tsx`, `SongBackupImportTab.tsx`, `SongOnlineSearchTab.tsx`.

### 3.9 Higienização em `slices/liturgy/ui/`
Atualmente com 10 arquivos (10 `.tsx`) planos. Reorganização:
* `components/schedule/`: `LiturgyScheduleColumn.tsx`, `LiturgyScheduleTabContent.tsx`, `LiturgyColumnTabsBar.tsx`, `LiturgyRoteiroTab.tsx`, `LiturgyLettersTab.tsx`, `LiturgyItemCard.tsx`, `LiturgyContextMenu.tsx`.
* `components/notes/`: `LiturgyNoteModal.tsx`, `QuickTextModal.tsx`, `TextNoteWorkspacePanel.tsx`.

### 3.10 Falsos Hooks em `apps/ui/src/`
* `apps/ui/src/core/tour/hooks/tour-placement.ts` → `apps/ui/src/core/tour/utils/tour-placement.ts`.
* `apps/ui/src/operator/hooks/{liturgy-action-helpers,operator-projection-helpers,operator-workspace-helpers}.ts` → `apps/ui/src/operator/utils/`.

*(Verificado: nenhum dos 28 arquivos não-hook em `slices/*/ui/hooks/` e `apps/ui/src/**/hooks/` importa `useRef`, `useEffect` ou `useCallback`, portanto a mudança para `utils/` não viola `hooksAndStoresConfig`.)*

---

## 4. Resolução de Cross-Slice Imports e Gates Mecânicos (`make check`)

### 4.1 Estratégia para os ~50 Cross-Slice Imports Atuais

Antes de ativar `eslint-plugin-boundaries` entre slices de UI, cada acoplamento precisa de um destino explícito:

| Origem | Símbolo(s) | Consumidores | Destino Alvo |
| :--- | :--- | :--- | :--- |
| `navigation` | `FrozenIndicatorIcon`, `useFrozenSnapshot`, `isFrozen*` | `bible`, `remote`, `songs`, `media`, `liturgy`, `pptx` | Promover ícone para `@ui/components/ui/` ou fachada pública `slices/projection/index.ts` (allowlist temporária até Fase B) |
| `navigation` | `ProjectorScreen`, `SlidePreviewCard`, `FrostBorderOverlay`, `PreviewAmbientGlow`, `BroadcastStyleModal`, `useFrozenSlideTracker` | `songs`, `pptx`, `remote` | Exportar via fachada pública `index.ts` (e futuramente `slices/projection` / `slices/themes`) |
| `media` | `isInternalCordisDrag`, `splitDisplayFileName` | `liturgy`, `pptx` | Mover para `apps/ui/src/core/` ou `packages/core` (Drag MIME/helpers puros) |
| `media` | `useMarqueeSelection`, `FolderPreviewCard`, `LibrarySelectionBar`, `MediaFolderBreadcrumbs`, `MediaContextMenu` | `liturgy`, `pptx` | Promover primitivas agnósticas de biblioteca para `@ui/components/ui/` ou `apps/ui/src/core/` |
| `media` | `MediaVideoThumb`, `UnifiedMediaPlayerPanel`, `mediaPlaybackStore` | `navigation`, `songs` | Expor via fachada pública `@slices/media` (`index.ts`) para quebrar ciclo |
| `stage` | `LowerThirdOverlay` | `navigation` (`ProjectorScreen`, `ProjectorStageLayers`) | Expor via fachada pública `@slices/stage` (`index.ts`) |
| `pptx`, `media`, `songs` | `PptxFilesPanel`, `MediaGridPanel`, `SongSearchList`, `renderPdfFileToPresentation` | `liturgy` | Expor via fachada pública `index.ts` de cada slice (composição no container de roteiro) |
| `bible`, `liturgy` | `BibleSearchExplorer`, `liturgy-live-matcher` | `remote` | Expor via fachada pública `index.ts` de cada slice |

### 4.2 Novas Regras e Restrições de Linter (sem novas dependências)

1. **Restrição Estrita de Hooks (`eslint.config.js` / plugin local):**
   * Adicionar regra local (sem adicionar deps como `eslint-plugin-unicorn`) exigindo que todo arquivo dentro de `slices/*/ui/hooks/*.ts` ou `apps/ui/src/**/hooks/*.ts` comece obrigatoriamente com `use-` ou `use[A-Z]`.
   * Qualquer arquivo utilitário deve ser rejeitado se estiver dentro de `hooks/`.
2. **Componentes Puros em `components/`:**
   * Nenhum arquivo `.ts` pode residir diretamente na raiz de `ui/components/`. Se não renderiza JSX (não é `.tsx`), deve ficar em `utils/`, `services/`, `queries/` ou `types/`.
   * Estender `packages/eslint-plugin-component-exports/` para validar que arquivos `.tsx` em `slices/*/ui/components/**` sigam `PascalCase.tsx`.
3. **Atualização de `dynamicRenderersOverrideConfig` (`eslint.config.js:413-430`):**
   * Atualizar os 10 paths hardcoded ativos que mudam de subpasta (`ProjectorScreen.tsx`, `BackgroundVideoLoop.tsx`, `ForegroundTextDisplay.tsx`, `CountdownOverlayDisplay.tsx`, `SongCoverDisplay.tsx`, `DualBibleColumns.tsx`, `LiveSlideThumbCard.tsx`, `MediaVirtualizedRows.tsx`, `MediaGridPanel.tsx`, `PptxFilesPanel.tsx`).
   * Remover a entrada obsoleta `slices/media/ui/components/WaveformProgressBar.tsx` (arquivo não existe mais).
4. **Cross-Slice Imports (`eslint-plugin-boundaries`):**
   * Proibir que `slices/<domain-a>` importe diretamente de `slices/<domain-b>/ui/components/**`, `hooks/**` ou `store/**`.
   * Permitir apenas `slices/<domain-b>/contracts/**`, fachadas públicas (`index.ts`) ou módulos promovidos para `@ui/components/ui/` / `packages/core`.
   * Durante a transição, manter allowlist mínima e explícita (sem `eslint-disable` em arquivos individuais).

### 4.3 Execução em Ondas (PRs Independentes)

1. **Onda 1 (Baixo risco):** Padronização das 61 stories em `__stories__/` + `.storybook/main.ts` + `storiesOverrideConfig`.
2. **Onda 2 (Baixo risco):** Limpeza dos 28 falsos hooks + 9 `.ts` soltos em `components/` + renomeio de `topbar-tools-entries.tsx`.
3. **Onda 3 (Médio risco):** Subpastas semânticas nas 9 slices + atualização de `dynamicRenderersOverrideConfig`, `AGENTS.md` e `.agents/skills/cordis-domain/SKILL.md`.
4. **Onda 4 (Médio/alto risco):** Resolução/fachadas dos cross-slice imports + novas regras locais de ESLint + `eslint-plugin-boundaries` + atualização de docs (`docs/PATTERNS.md`, `.agents/rules/frontend.md`).
