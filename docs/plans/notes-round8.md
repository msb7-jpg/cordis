# Plano — Notes Round 8 (Frost, Redesign de Modais 3 Camadas, Auto-Apply, Fontes do Sistema e Paridade Holyrics)

> Origem: [`docs/notes/notes.md`](../notes/notes.md), decisões confirmadas pelo usuário e protótipo `cordis_redesign_dos_modais.html`.
> Referência de regras: [`docs/BUSINESS_RULES.md`](../BUSINESS_RULES.md), [`docs/FLOWS.md`](../FLOWS.md), [`docs/DESIGN.md`](../DESIGN.md) e [`AGENTS.md`](../../AGENTS.md).

---

## Decisões Aprovadas

| Tema | Decisão |
|---|---|
| **Glow congelado (`glow-wrong-color.png`)** | Já recebeu `useFrozenState(state)` no commit `aba3912`. Confirmar em teste/repro (lag de 1 render via `useEffect`, interação com `blackout` ao vivo e reload enquanto congelado). |
| **Gelo em fundos variados (`ice-not-well-visible.png`)** | Manter `.cordis-frost-rim` removido (conforme edição local em `apps/ui/src/index.css`). Flicker no resize já corrigido em `useFrostBorderOverlay.ts`; testar variações de intensidade/contraste em fundos vermelho, azul, amarelo, verde, claro e escuro e apresentar comparativo visual para escolher o ajuste recomendado. |
| **Fonte / Tipografia (`Exibição` vs. `Tema`)** | **Opção A (confirmado):** remover `Fonte de Saída`, `Escala de Texto` e `Margem Segura` de `MonitorConfigModal`, mantendo-o focado em monitor/resolução/auto-present/calibração física e `ProjectionThemeModal` como fonte única de tipografia. Incluir em `MonitorConfigModal` um botão de atalho para abrir diretamente o diálogo de Tema. |
| **Ícone do Tema** | Substituir o ícone `Palette` pelo pincel (`Paintbrush` do `lucide-react`) nos botões/menus de Tema da Projeção. |
| **Fontes do sistema** | Adicionar endpoint no backend (ex.: `GET /api/display/fonts`) para listar fontes instaladas no SO sem novas dependências (`fc-list` no Linux, `reg query` no Windows, diretórios padrão no macOS), mescladas com a lista curada e cacheadas em memória. |
| **Calibração (`MonitorConfigModal`)** | Converter **todo** o modal para **auto-apply** (debounced em sliders, imediato em cliques/selects/nudge), sem spam de toast a cada micro-ajuste, e incluir botão global de **Restaurar padrões**. |
| **Sliders vintage (barras verticais)** | **Adiado / fora deste round** (aguardando melhor inspiração visual). |
| **Auto-present no 2º monitor** | Ativar automaticamente ao detectar 2º monitor no boot (com toggle em `settings.json` / `MonitorConfigModal`), exibindo imediatamente o papel de parede configurado (comportamento original do `WallpaperView` no Holyrics). |
| **WebView2 `Ctrl+Shift+R` / `Ctrl+R`** | Exibir o **mesmo diálogo customizado** de confirmação para `Ctrl+R`, `Cmd+R`, `F5` e `Ctrl+Shift+R` / `Cmd+Shift+R` (sem popup nativo do Edge/WebView2). Auditar também `Ctrl+P`, `F7`, `Ctrl+F` e menu de contexto nativo fora de inputs/Monaco. |
| **Indicador Snowflake congelado** | Elevar o snapshot congelado para store/contexto compartilhado para que o indicador de gelo permaneça visível no item congelado mesmo ao navegar para outro louvor, versículo, mídia ou apresentação (todas as 6 superfícies mapeadas). |
| **Ícone `Ocultar Letra` (`lyrics-off.png`)** | Criar ícone SVG customizado via `adaptIcon` em `apps/ui/src/components/ui/icons.tsx` baseado no código-fonte de `Music` / `Music2` do `lucide-react` (nota musical única `Music2` + traço diagonal com máscara de recorte). |
| **Redesign dos Modais (3 Camadas)** | Adaptar o protótipo `cordis_redesign_dos_modais.html` aos tokens `@theme` do Cordis (`apps/ui/src/index.css`), com novos tokens semânticos de profundidade para **Bíblia Sagrada**, **Editar Música** e **Automações & Integrações**. |

---

## Achados da Pesquisa

### 1. Auditoria de Modais (Auto-Apply vs. Salvar Manual)
- **`MonitorConfigModal` (`useMonitorConfigDraft.ts`)** era o **único** modal híbrido: `nudgeCalibration` e `resetCalibration` salvavam na hora com toast (`Configuração de monitor aplicada.`), enquanto seleção de monitor, resolução e sliders ficavam apenas em `draft` até clicar em **Aplicar Configurações**.
- Os demais modais são consistentes:
  - `ProjectionThemeModal` (`useProjectionThemeDraft.ts`): salvar manual.
  - `BroadcastStyleModal` (`useBroadcastStyleDraft.ts`): salvar manual.
  - `SettingsModal` (`useSettingsModalController.ts`): salvar manual.
  - `AutomationModal` (`useAutomationCanvas.ts`): salvar manual (exceto criação/teste de fluxo).
  - `KeymapModal` (`useKeymapModal.ts`): salvar manual / restaurar padrão.
  - `TopBarToolSlots`: auto-apply silencioso (toast apenas em erro).

### 2. Paridade Holyrics — `ESC` e `WallpaperView`
- **`ESC` no Holyrics (`holyrics-source/`):**
  - `InsertShortcut.addEscToDispose(this)` fecha qualquer modal/diálogo aberto **antes** de encerrar a apresentação.
  - Em `PresentationControl.java:157`, `PresentationControllerViewFooter.java:171`, `BiblePresentationControl.java:108`, `AutomaticShowControl.java:175` e `VLCView.java:34`, `VK_ESCAPE` (27) chama `exit()`/`stop()` para encerrar a projeção ativa.
- **Causas do desalinhamento no Cordis:**
  1. `slices/keymap/ui/hooks/useKeybindings.ts` escuta em **`capture: true`** e sempre chama `event.preventDefault()` + `event.stopPropagation()` ao dar match em `NAV_CLEAR` (`Escape`).
  2. `shouldSkipBinding` nunca ignora `NAV_CLEAR` quando um modal, popover, drawer ou input está ativo — ele intercepta o `Escape` antes do handler do próprio modal!
  3. `apps/ui/src/operator/hooks/useOperatorController.ts:171` passa apenas `isModalOpen: isBibleStudioOpen.value` (não cobre `SettingsModal`, `MonitorConfigModal`, `AutomationModal`, `SongEditor`, etc.).
  4. `apps/ui/src/projector/hooks/useProjectorShortcuts.ts` não trata `Escape` quando a janela do projetor está em foco.
- **Comportamento alvo (paridade estrita com Holyrics):**
  1. Se houver popover, menu, Spotlight, tour ou modal aberto → fecha apenas a camada superior; **não** encerra a projeção.
  2. Sem overlay aberto e com projeção ativa (janela do operador **ou** do projetor) → despacha `CLEAR_SCREEN`, mantendo a janela do projetor aberta no papel de parede.
  - Atualizar `docs/BUSINESS_RULES.md` e `docs/FLOWS.md` junto com a mudança (verificar `exit()` de `PresentationControllerViewFooter.java` e `staticExit()` de `MusicMain.java` antes de editar).
- **Auto-present no 2º monitor (`WallpaperView.java:88-104`):**
  - Thread watcher verifica a cada 5s se há monitor secundário conectado (e nenhum vídeo fullscreen aberto) e mantém a janela undecorated fullscreen aberta (`setFocusable(false)`, `toBack()`), exibindo `WALLPAPER_IMAGE64` se `DISPLAY_WALLPAPER` estiver ativo ou fundo preto caso contrário.
  - No Cordis: manter a janela `projector` em fullscreen no 2º monitor desde o boot (controlável por config em `settings.json`), renderizando o estado `EMPTY` + `globalTheme.wallpaper`.

### 3. Mapeamento de Tokens — Sistema de 3 Camadas (`cordis_redesign_dos_modais.html`)
Tokens existentes em `apps/ui/src/index.css`:
- `--color-canvas: #0f0f12`
- `--color-surface: #16161a`
- `--color-elevated: #222227`
- `--color-hover: #32323a`
- `--color-backdrop: rgba(0, 0, 0, 0.78)`
- `--color-border: rgba(255, 255, 255, 0.07)` / `--color-border-strong: rgba(255, 255, 255, 0.12)`

Novos tokens semânticos mínimos propostos para `apps/ui/src/index.css`:
- `--color-well: #0a0a0d` *(Camada 2 — poço rebaixado para versículos, grade de slides 16:9 e canvas React Flow)*
- `--color-surface-high: #1c1c21` *(Camada 3 — cartões ativos, nós e inputs dentro do chrome/poço)*
- `--color-surface-float: rgba(22, 22, 26, 0.88)` *(toolbars/popovers flutuantes sobre o canvas)*
- `--color-backdrop-blur: rgba(8, 8, 11, 0.70)` *(scrim com `backdrop-blur-md` estático — sem animar raio de blur)*
- `--shadow-modal` e `--shadow-specular-top` *(elevação suave + luz especular superior `inset 0 1px 0 rgba(255, 255, 255, 0.075)`)*
- CTA primário suavizado (evitar branco puro `#FFFFFF` em botões full-width assimétricos).

---

## Fases de Implementação

### Fase 1 — Fixes Rápidos, Frost Visual, Ícone e ScrollArea
1. **Fade-out do gelo nos slides pequenos (`small-slide-ice-animation.png`):**
   - Manter `<FrostBorderOverlay isFrozen={isFrozen} />` montado em `LiveSlideThumbCard.tsx` e `AdjacentSlidePeekCard.tsx` (igual a `ProjectorScreen.tsx:209`) em vez de desmontar com `isFrozen && ...`.
2. **Confirmação do glow congelado (`glow-wrong-color.png`):**
   - Verificar `useFrozenState.ts` (troca rápida com freeze, `blackout` e reload congelado) e corrigir caso reproduza lag de 1 render.
3. **Visibilidade do gelo em diferentes fundos (`ice-not-well-visible.png`):**
   - Manter `.cordis-frost-rim` comentado/removido em `apps/ui/src/index.css`.
   - Testar variações de intensidade e contraste de `frost-frame-painter.ts` em fundos vermelho, azul, amarelo, verde, claro e escuro; gerar prints comparativos para escolha final e atualizar screenshots do `README.md`.
4. **Remover `Monitores` redundante dos fixados:**
   - Remover entrada `id: 'monitors'` de `slices/navigation/ui/components/topbar-tool-catalog.ts` (e ajustar `TopBarToolId`/schemas/testes correspondentes).
5. **Ícone customizado `LyricsOff` (`lyrics-off.png`):**
   - Basear no path/circle de `node_modules/lucide-react/dist/esm/icons/music-2.js` (`circle cx="8" cy="18" r="4"`, `path d="M12 18V2l7 4"`) + barra diagonal com recorte limpo via `adaptIcon` em `apps/ui/src/components/ui/icons.tsx`; aplicar em `OutputControlsToolbar.tsx`.
6. **`ScrollArea` horizontal no `LiveSlideStrip`:**
   - Adicionar suporte a `orientation: 'vertical' | 'horizontal' | 'both'` em `apps/ui/src/components/ui/scroll-area.tsx`.
   - Trocar `<div className="... overflow-x-auto">` em `LiveSlideStrip.tsx` por `<ScrollArea orientation="horizontal" viewportRef={scrollContainerRef}>`.
7. **Investigação do `SettingsModal` (comentários + tecla `Espaço`):**
   - Confirmar carregamento de comentários JSONC na primeira abertura (`settings-repository.ts` / `settings-queries.ts`).
   - Reproduzir e corrigir vazamento/bloqueio de `Space` no Monaco (`useKeybindings.ts`, `json-editor.tsx` e `isModalOpen`).

### Fase 2 — Sincronização CLI ↔ UI, Auto-Apply, Tipografia e WebView2
1. **Sync em tempo real do Roteiro (`LITURGY_UPDATED`):**
   - Emitir evento WebSocket `LITURGY_UPDATED` nas rotas mutáveis de `slices/liturgy/daemon/routes/liturgy-router.ts` (`save`, `reorder`, `item`, `title`, `quick-text` com `addToLiturgy`, `DELETE /item/:id`).
   - Assinar em `apps/ui/src/core/hooks/useOperatorToastBridge.ts` e invalidar `liturgyKeys.current()`.
2. **Fontes do sistema (`GET /api/display/fonts`) + Limpeza do `MonitorConfigModal` (Opção A) + Ícone `Paintbrush`:**
   - Criar leitor backend cross-platform com cache em memória (sem novas dependências) para listar fontes instaladas (`fc-list` no Linux, `reg query` no Windows, fallback seguro com lista curada).
   - Remover `Fonte de Saída`, `Escala de Texto` e `Margem Segura` de `MonitorTypographySection.tsx` / `MonitorConfigModal.tsx`, deixando apenas resolução/proporção (e `autoPresentOnSecondary` na Fase 5) + calibração física, e adicionar um botão de atalho que abre `ProjectionThemeModal` diretamente.
   - Garantir que `ProjectionThemeModal` seja a fonte única de tipografia (consumindo fontes do sistema + curadas).
   - Trocar `Palette` por `Paintbrush` (`lucide-react`) em todos os pontos de entrada do Tema da Projeção.
3. **`MonitorConfigModal` 100% Auto-Apply + Reset Global:**
   - Persistir todas as alterações automaticamente (imediato em cliques/selects/nudge; debounced em sliders) sem toast a cada ajuste fino (disparar toast apenas em erro ou no clique de **Restaurar padrões**).
   - Remover o botão manual **Aplicar Configurações** e adicionar **Restaurar padrões** global.
4. **Hardening de atalhos do navegador / WebView2 (`reload-guard.ts` + Tauri):**
   - Estender `isReloadShortcut` em `apps/ui/src/core/platform/reload-guard.ts` para cobrir `Ctrl+Shift+R` / `Cmd+Shift+R` com o **mesmo diálogo customizado** de confirmação.
   - Bloquear atalhos nativos indesejados em produção (`Ctrl+P`, `F7`, `Ctrl+F`, menu de contexto nativo fora de campos editáveis/Monaco) sem quebrar o modo dev.

### Fase 3 — Redesign dos Modais (Sistema de 3 Camadas)
1. **Tokens e primitiva `Modal` (`apps/ui/src/index.css`, `apps/ui/src/components/ui/modal.tsx`, `surface.tsx`):**
   - Adicionar `--color-well`, `--color-surface-high`, `--color-surface-float`, scrim translúcido com blur estático e `--shadow-specular-top`.
   - Atualizar `Modal` (`backdrop`, `dialog`, `header`, `footer`) e variantes de `Surface` seguindo `@shadcn/lint`.
2. **`BibleStudioModal` (`slices/bible/`):**
   - Consolidar as 3 barras superiores empilhadas em uma única command bar integrada.
   - Área de leitura de versículos no poço `--color-well`; seletor de livros/capítulos em superfície elevada.
3. **Editar Música (`slices/songs/ui/components/SongEditorTab.tsx` / workspace):**
   - Mover **Salvar Alterações** da coluna esquerda para um footer balanceado de largura total com CTA suavizado.
   - Colocar a grade de prévias 16:9 no poço `--color-well` e corrigir corte vertical de texto nos slides (`04`/`06`).
4. **`AutomationModal` (`slices/automation/`):**
   - Unificar as 2 barras superiores (mover segmented `Editor` / `Histórico` para `ModalHeader.actions`).
   - Toolbar compacta flutuante (`--color-surface-float`) sobre o canvas React Flow em `--color-well`.

### Fase 4 — Indicadores Snowflake e Animações Mobile
1. **Store compartilhada do snapshot congelado:**
   - Elevar o rastreamento de `useFrozenSlideTracker.ts` para store global/contexto leve que preserva `{ activeItemId, slideIndex, itemType, mediaSrc, fileSrc }` mesmo ao trocar de item.
   - Exibir indicador discreto de floco de neve nas 6 superfícies: `LiturgyItemCard`, `SongWorkspaceView`, `BibleWorkspaceView`, `MediaGridCard`, `PptxFilesPanel`/deck e abas remotas `Culto`/`Bíblia`.
2. **Animações equivalentes no Controle Remoto mobile (`slices/remote/`):**
   - Espelhar `PresencePanel mode="enter-only"`, `BlurReveal` e transições de pill ativa nas abas/views mobile de `OperatorRemoteView` e `PreacherRemoteView` (mantendo leveza em GPU mobile).

### Fase 5 — Desktop/Tauri & Paridade Holyrics (Validação em Hardware Real)
1. **Paridade completa do `ESC` (parar apresentação):**
   - Refatorar `useKeybindings.ts` e `useOperatorController.ts` para respeitar hierarquia em camadas (overlays primeiro → `CLEAR_SCREEN` quando livre) e adicionar handler `Escape` em `useProjectorShortcuts.ts`.
   - Atualizar `docs/BUSINESS_RULES.md`, `docs/FLOWS.md` e testes unitários/E2E.
2. **Auto-present no 2º monitor:**
   - Adicionar opção `autoPresentOnSecondary` (padrão `true`) em `settings.json` / `MonitorConfigModal`.
   - No boot Tauri, detectar monitor secundário, posicionar e abrir janela `projector` em fullscreen exibindo o papel de parede configurado (sem roubar foco do operador), espelhando `WallpaperView.start()`.
3. **Nomes amigáveis de monitores (EDID/modelo):**
   - Criar comando Rust em `apps/ui/src-tauri/src/` para consultar metadados reais do monitor (Windows: `DISPLAYCONFIG_GET_TARGET_NAME` / EDID; Linux: `xrandr` / sysfs EDID) e mesclar com `monitor-detection.ts` com fallback gracioso para o nome atual.

---

## Fora de Escopo / Adiado
- Sliders de calibração com marcadores verticais vintage *(aguardando inspiração)*.
- Metas externas de distribuição (`winget-pkgs`, repos Linux, code signing, validação NSIS em Windows real).
- Specs adiadas já existentes: `slide-transitions.md`, `song-auto-split.md`, Chrome Modern Web Guidance, vazamento/split de áudio, preview no fone, padrão obrigatório de hooks, integração Lumikit DMX.

---

## Gate de Verificação
- Após cada fase: `bun run typecheck`, `eslint`, `biome format` e captura visual (prints/vídeo) nas mudanças de UI/animação.
- Ao concluir o round: `make check` (`tsc`, `biome`, `eslint`, `fallow`, `bun test`) + `make test-e2e`.
