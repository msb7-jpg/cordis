# Plano: Backlog de Notas (`docs/notes/notes.md`)

Plano estruturado em 3 frentes independentes para resolver as pendências abertas em [`docs/notes/notes.md`](../notes/notes.md) após a limpeza dos 12 itens já entregues nos commits `b46cb7ba`, `f41b8c1e`, `40448c36`, `740640c2`, `2db69398` e `e9a4ece5`.

---

## Frente 1 — UX & Pipeline PPTX

### 1.1 Padronização `PptxRenderProgressBar` ↔ `LibrarySelectionBar`
- **Arquivos:**
  - `slices/pptx/ui/components/files/PptxRenderProgressBar.tsx`
  - `slices/media/ui/components/grid/LibrarySelectionBar.tsx`
  - `slices/pptx/ui/components/files/PptxFilesPanel.tsx`
- **Mudança:**
  - Adotar em `PptxRenderProgressBar` o mesmo container pill de `LibrarySelectionBar` (`px-2.5 pt-2 pb-0.5`, `Surface` com `tone="base-subtle"`, `border="subtle"`, `radius="lg"`, `padding="px-sm"`).
  - Quando ambas as barras estiverem ativas simultaneamente, empilhar com espaçamento uniforme (`gap-1.5`) sem sobrepor ou clipar os cards abaixo.

### 1.2 Loading nos cards, animação da progress bar, slides progressivos e performance
- **Arquivos:**
  - `slices/pptx/ui/components/deck/PptxDeckCover.tsx`
  - `slices/pptx/ui/components/deck/PptxDeckRow.tsx`
  - `slices/pptx/ui/store/pptx-render-progress-store.ts`
  - `slices/pptx/daemon/pptx-render-coordinator.ts`
  - `slices/pptx/daemon/pptx-renderer.ts`
- **Mudança:**
  - Substituir o badge central `0/12` por shimmer/pulse sutil no card inteiro enquanto o deck está sendo processado; manter badge discreto ou "Na fila" opaco nos cards pendentes.
  - Aprimorar animação da barra de progresso para refletir atividade contínua mesmo enquanto o slide 0 ainda está convertendo.
  - Invalidar/atualizar cache do deck assim que cada slide renderizado estiver disponível (em vez de aguardar apenas o término completo do deck).
  - Medir tempo por etapa no daemon (`soffice`/PowerPoint COM vs rasterização PDF→PNG) com `createLogger` para identificar e eliminar o principal gargalo.

### 1.3 Banner de fallback (`PptxFallbackBanner`) e detecção do PowerPoint
- **Arquivos:**
  - `apps/ui/src/operator/components/PptxFallbackBanner.tsx`
  - `slices/pptx/daemon/pptx-engine-detector.ts`
- **Mudança:**
  - Enxugar a mensagem principal para 1 linha direta citando PowerPoint/LibreOffice, mantendo `"Como resolver"` e opções claras no modal (explicar uso do Microsoft PowerPoint já instalado / Microsoft 365 + link direto para baixar o LibreOffice gratuito).
  - Desabilitar `"Re-renderizar"` tanto quando `isRerendering` for `true` quanto quando `pptxRenderProgressStore` indicar `status === 'rendering'`.
  - **Diagnóstico de detecção do PowerPoint COM:** o probe atual em `pptx-engine-detector.ts` usa `powershell.exe` com timeout de `4000ms` e cacheia o resultado em memória (`cachedCapabilities`). Em cold start no Windows/WSL2 o PowerShell pode ultrapassar `4s`, gerando falso `text_fallback`. Aumentar resiliência/timeout do probe, logar quando der timeout (hoje `stderr: 'ignore'` e `timedOut` retornam `false` silenciosamente) e garantir `forceRefresh` ao clicar em `"Re-renderizar"`.

### Verificação Frente 1
- Testes unitários de `PptxDeckRow` e `PptxRenderProgressBar`.
- **Testes de integração com arquivos `.pptx` reais** (cobrindo `pptx-router.ts`, `pptx-render-coordinator.ts` e `pptx-render-storage.ts` além dos casos de erro já em `pptx-router-and-coordinator.test.ts`):
  - Reconhecimento correto de deck/slide **já renderizado** (PNG presente em `.renders/<deckId>/`) vs **não renderizado** / `text_fallback`.
  - Fluxo completo de `re-render` e `re-render-batch`: transição de estados de loading (`idle` → `rendering` → `idle`), contagem de slides processados e liberação de lock.
  - Estado de loading na UI durante a renderização (shimmer no card, badge de fila e botão `Re-renderizar` desabilitado).
- Verificação visual dos estados: somente selecionados, somente renderizando, ambos ativos simultaneamente e fallback durante renderização.

---

## Frente 2 — Modais de Tema & Legendas

### 2.1 Layout compartilhado de 2 colunas com preview fixo
- **Arquivos:**
  - `slices/navigation/ui/components/theme-studio/ProjectionThemeModal.tsx`
  - `slices/navigation/ui/components/system-modals/BroadcastStyleModal.tsx`
  - `slices/navigation/ui/components/system-modals/BroadcastStylePreview.tsx`
  - Referência: `docs/notes/redesign_do_dialog_tema_da_proje_o.html`
- **Mudança:**
  - Extrair um shell reutilizável de modal em 2 colunas: coluna esquerda fixa com preview 16:9 ao vivo (usando `<ProjectorScreen isPreview />` ou fundo real configurável) e coluna direita rolável com controles + rodapé fixo.
  - Finalizar a aderência de `ProjectionThemeModal` ao HTML de referência (abas `Fundos` e `Tipografia` alterando apenas o painel direito enquanto o preview permanece intacto na esquerda).
  - Migrar `BroadcastStyleModal` para o mesmo shell, incluindo imagem/fundo real atrás da legenda para evidenciar o controle de opacidade do fundo.

### Verificação Frente 2
- Testes unitários dos previews (`theme-typography-preview.test.tsx` e novo teste de `BroadcastStylePreview`).
- Conferir que ambos os modais mantêm altura estável (`fixed-lg`/`fixed-xl`) e não exigem scroll para alcançar o botão de salvar/aplicar.

---

## Frente 3 — Controles & Ações

### 3.1 Bug `F3` (expandir imagem com fundo desfocado) e `F1` (blackout vermelho)
- **Arquivos:**
  - `slices/navigation/ui/components/live-strip/OutputControlsToolbar.tsx`
  - `apps/ui/src/components/ui/button.tsx` (inspecionar variante `destructive`)
  - Componentes de renderização de imagem/wallpaper (`ProjectorStageLayers.tsx` / `ProjectorScreen.tsx`)
- **Mudança:**
  - Rastrear o efeito do estado `showWallpaper` (`F3`) no stage/CSS para corrigir a expansão indevida da imagem fora da proporção padrão com fundo desfocado nas sobras.
  - Ajustar o estilo ativo de `F1` (`blackout`) para destacar claramente em vermelho quando ativado (`aria-pressed={true}`).

### 3.2 Expansão da Command Palette (`SpotlightDialog`)
- **Arquivos:**
  - `apps/ui/src/operator/components/SpotlightDialog.tsx`
  - `apps/ui/src/operator/spotlight/SpotlightQuickActions.tsx`
  - `apps/ui/src/operator/spotlight/SpotlightToolActions.tsx`
- **Mudança:**
  - Adicionar grupo de ações rápidas executáveis diretamente pela paleta:
    - Controles de saída (`F1–F4`: blackout, ocultar letra, papel de parede, congelar).
    - Abertura de modais principais (Tema da Projeção, Configurações da Legenda, Diagnóstico).
    - Toggle de ligar/desligar a CLI/IA.

### Verificação Frente 3
- Atualizar `output-controls-toolbar.test.tsx` e adicionar testes unitários para as novas ações do `SpotlightDialog`.
- Validar em `make check` ao concluir cada frente.

---

## Ordem de Execução Sugerida
1. **Frente 1** (maior impacto visual/operacional imediato e já tem prints claros).
2. **Frente 2** (consolidar layout compartilhado de 2 colunas para Tema + Legenda).
3. **Frente 3** (correção rápida de `F1`/`F3` + expansão do `SpotlightDialog`).
