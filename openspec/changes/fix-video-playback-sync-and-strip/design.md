# Design

## Context

Veja `proposal.md` para motivação e escopo. Achados confirmados no código:

- `packages/core/src/fsm/`: `ActionCommand` não possui comandos de transporte de vídeo; `PRESENT_ITEM` (`mode: 'MEDIA'`) limpa `blackout`, `clearText`, `showWallpaper` e preserva `clearBg`/`freeze`; `CLEAR_SCREEN` restaura `worshipBackground` ao sair de `'MEDIA'` e preserva todos os flags de `outputControl`.
- `apps/daemon/src/ws/ws-handler.ts:117-119`: retransmite `MEDIA_PLAYBACK_COMMAND` e `MEDIA_PLAYBACK_STATUS` via `socket.publish('screen-state', rawMessage)`, que no Bun exclui o próprio socket remetente.
- `apps/ui/src/core/sync/ws-client.ts:158-168`: não faz loopback local para `mediaCommandChannel`/`mediaStatusChannel` e conecta sempre com `?type=operator` (inclusive em `/projector` e `/stage`).
- `slices/media/ui/store/media-playback-store.ts` (L48–52, 215–233) & `media-playback-helpers.ts` (L52–69, 159–182): não zera `videoStatus` na troca Vídeo A → Vídeo B, não checa `status.source`, e `applyOptimisticVideoStatus` fabrica `{ currentTime: 0, duration: 0 }` quando `videoStatus` é `null`.
- `slices/navigation/ui/hooks/fullscreen-video-sync.ts` (L35–52, 68–135, 146–215): `play` engole erro (`catch(() => {})`), `pause` não chama `publishStatus()`, `AbortError` aciona `video.muted = true` silenciosamente, `requestStatus` dispara apenas uma vez no mount e não há listeners de `playing`/`error`/`stalled`/`waiting`/`emptied`.
- `slices/navigation/ui/components/BackgroundVideoLoop.tsx` & `useBackgroundVideo.ts`: `<video>` não possui `key` e as deps do effect omitem `projectedAt`/`version`.
- `slices/navigation/ui/components/ProjectorScreen.tsx` (L53, 60–92) & `ProjectorStageLayers.tsx` (L59, 70–80): `blackout` (após 645ms), `showWallpaper` e `clearBg` desmontam `<video>`; `wallpaperLayer` recebe `isFullscreenMedia` e sequestra `attachFullscreenVideoSync`; `freeze` congela `effectiveState` no projetor enquanto `UnifiedMediaPlayerPanel` observa `state` vivo.
- `apps/ui/src-tauri/tauri.conf.json` + `daemon.rs`: a janela oculta `projector` (`visible: false`) navega para `/projector` no boot e emite status mutado/pausado que trava `externalStatusSeen = true` no preview. `slices/remote/ui/components/SlideStageCarousel.tsx` também monta `<ProjectorScreen isPreview />` e pode sobrescrever `videoStatus`.
- `slices/navigation/ui/components/OutputMonitorPanel.tsx` (180 linhas), `OutputControlsToolbar.tsx` (79 linhas), `LiveSlideStrip.tsx` (171 linhas), `LiveSlideStripHeader.tsx` (124 linhas), `LiveSlideThumbCard.tsx` (L88, L128–172): `OutputControlsToolbar` vive exclusivamente em `LiveSlideStrip`; `resolveStripLiveSlides` cria slide sintético sem `imageUrl` para vídeo com `showScrim = false`, causando overflow de `<ForegroundTextDisplay>` branco sobre a miniatura.
- **Doc drift existente**: `BR-OPS-04` (`docs/BUSINESS_RULES.md:72-73`) já dizia que controles `F1–F4` ficavam em `OutputMonitorPanel` e barra vazia era `h-7`, divergindo do código atual (`h-11` com `F1–F4` no footer). Esta change alinha código e documentação.

## Goals / Non-Goals

**Goals:**
- Eliminar todas as 5 causas raiz (RC-1 a RC-5) de perda de sincronia, `00:00 / 00:00` e botões play/pause travados.
- Implementar política `BR-FSM-05` decidida (A3): vídeo em tela cheia permanece montado e pausa automaticamente sob `blackout` (`F1`) e `showWallpaper` (`F3`), preservando posição e controles.
- Implementar layout decidido (A2): `F1–F4` (apenas ícones) + `Sair (ESC)` logo abaixo do card 16:9 em `OutputMonitorPanel`, e `LiveSlideStrip` oculto em `EMPTY`, `MEDIA` e `COUNTDOWN`.
- Garantir que `LiveSlideThumbCard` nunca renderize texto branco sem scrim sobre miniaturas de vídeo.

**Non-Goals:**
- Mover comandos de transporte contínuo (`play`, `pause`, `seek`) para dentro do reducer puro da FSM (`packages/core/src/fsm/`).
- Alterar o comportamento de desmontagem de estágios **não-vídeo** durante `blackout` (economia de recursos preservada para letras/Bíblia/PPTX).
- Criar novas dependências externas.

## Decisions

### 1. Roteamento sem exclusão de remetente + papel explícito (`senderRole`) (RC-1 & RC-5)
- **Decisão**:
  - Estender `MEDIA_PLAYBACK_STATUS` em `ws-types.ts` com `senderRole?: 'projector' | 'preview'` (e manter compatibilidade limpa atualizando os dois emissores diretamente — sem shims legados).
  - Em `apps/daemon/src/ws/ws-handler.ts`, usar `boundServer.publish('screen-state', rawMessage)` em vez de `socket.publish(...)` (ou rotear localmente no `ws-client.ts` para o par preview ↔ store dentro do mesmo cliente) garantindo que, sem `/projector` externo, `mediaPlaybackStore` e `attachPreviewVideoMirror` conversem normalmente sem criar loops (o próprio emissor ignora mensagens que não são para seu papel).
  - Apenas uma janela `/projector` **visível** (`document.visibilityState === 'visible'`) pode publicar `senderRole: 'projector'`. Janelas `/projector` ocultas no boot Tauri e previews móveis (`/remote/*` via prop opcional `disableMediaTelemetry` em `ProjectorScreen`) nunca publicam `MEDIA_PLAYBACK_STATUS` no WebSocket.
- **Alternativa descartada**: Manter `socket.publish` e criar uma segunda conexão WebSocket exclusiva para o preview — rejeitada por duplicar estado e recursos.

### 2. Teardown determinístico por `key` + filtro estrito por `source` + telemetria autoritativa (RC-2 & RC-3)
- **Decisão**:
  - Em `BackgroundVideoLoop.tsx`, aplicar `key={`${background.source}::${projectedAt ?? 0}`}` no `<video>`. Na limpeza do effect em `useBackgroundVideo.ts`, pausar, remover `src` e chamar `load()`.
  - Em `fullscreen-video-sync.ts`, distinguir `error.name === 'AbortError'` de `NotAllowedError` — nunca mutar automaticamente em `AbortError`. Após **todo** comando (`play`, `pause`, `seek`, `setVolume`, `setMuted`, `setLoop`, `requestStatus`), chamar `publishStatus()` (no `.then`/`.catch` de `play()` e diretamente após `pause()`). Registrar listeners para `playing`, `error`, `stalled`, `waiting` e `emptied`.
  - Em `media-playback-store.ts`, zerar `videoStatus` quando `mode !== 'MEDIA'`, `background.type !== 'video'`, `background.source` muda ou `projectedAt` muda; ignorar pacotes `MEDIA_PLAYBACK_STATUS` cujo `status.source` não coincida com o vídeo ativo.
  - Em `media-playback-helpers.ts`, `applyOptimisticVideoStatus` não deve sobrescrever uma duração conhecida com `0`.
  - Em `UnifiedMediaPlayerPanel.tsx`, usar signal local `draggingTime` no `Slider` `onValueChange` e enviar `seek` somente em `onValueCommit`, evitando corrida contra updates de `200ms`.
  - Solicitar `requestStatus` no mount/troca de vídeo e em reconexão WS, com retry limitado (ex.: até 3 tentativas espaçadas enquanto `videoStatus === null`).

### 3. Vídeo montado e pausado sob `blackout` / `showWallpaper` / `clearBg` + alvo consistente em `freeze` (RC-4, decisão A3)
- **Decisão**:
  - Quando `mode === 'MEDIA' && background.type === 'video'`:
    - Manter `<BackgroundVideoLoop isFullscreenMedia />` montado atrás de `blackout` (`F1`), `showWallpaper` (`F3`) e `clearBg` (usando ocultação visual via CSS em vez de desmontar).
    - Ao entrar em `blackout` ou `showWallpaper`, pausar automaticamente o `<video>` e emitir status autoritativo com a posição preservada (`currentTime`, `duration`), permitindo que o operador retome de onde parou ao desativar o overlay ou clicar Play.
    - Para modos sem vídeo em tela cheia, manter a otimização atual de desmontar o estágio em `isFullyBlackedOut`.
  - Em `ProjectorScreen.tsx`, **remover `isFullscreenMedia`** do `<BackgroundVideoLoop background={wallpaperLayer} />` para que wallpapers animados jamais sequestrem `attachFullscreenVideoSync`.
  - Com `freeze` (`F4`) ativo, manter o `UnifiedMediaPlayerPanel` vinculado ao vídeo efetivamente congelado/exibido no projetor (ou sinalizar/bloquear troca de alvo incompatível) até descongelar, evitando comandos descartados por mismatch de `source`.

### 4. `OutputControlsToolbar` compacto abaixo do preview + `LiveSlideStrip` apenas para modos com slides (decisão A2)
- **Decisão**:
  - Simplificar `OutputControlsToolbar.tsx` para renderizar sempre os 4 botões compactos **apenas com ícones** (`Blackout F1`, `Ocultar Letra F2`, `Papel de Parede F3`, `Congelar F4` — sem `<span>` de rótulo nem `<Kbd>` expandidos, mantendo `aria-label`, `aria-pressed`, `title` e removendo `strokeWidth={1.75}`), mais um botão discreto opcional/integrado `Sair (ESC)` (`X`, separado por `<Separator orientation="vertical" />`, ativo quando `state.mode !== 'EMPTY'`).
  - Montar `OutputControlsToolbar` em `OutputMonitorPanel.tsx` diretamente abaixo de `<AspectFitFrame>` (dentro do `output-monitor-top-pane`, mantendo `OutputMonitorPanel.tsx` `<= 200` linhas efetivas — extrair constantes `TOUR_DEFAULT_WALLPAPER*` para helper se necessário).
  - Substituir `onToggleFreeze` em `OutputMonitorPanelProps` por `onToggleOutputControl` e `onClearScreen` (total `<= 12` props), atualizando `OperatorConsoleColumns.tsx`.
  - Em `LiveSlideStrip.tsx`, remover `OutputControlsToolbar` do modo vazio e de `LiveSlideStripHeader.tsx`/`TourSampleLiveStrip.tsx`/`live-slide-strip-types.ts`. Criar helper puro `shouldShowLiveSlideStrip(mode: MasterMode)` retornando `true` apenas para `SONG`, `BIBLE`, `PPTX` e `TEXT`. Quando `!isTourLiveStepActive && !shouldShowLiveSlideStrip(state.mode)`, retornar `null`.
  - Em `LiveSlideThumbCard.tsx` / `live-slide-strip-helpers.ts`, garantir que `mode === 'MEDIA'` nunca renderize `<ForegroundTextDisplay>` branco sem scrim (renderizar thumbnail limpa com gradiente/título truncado apenas se aplicável).
  - Atualizar `apps/ui/src/core/tour/tour-steps.ts` (`output-controls` `placement: 'left'`, já que o alvo agora está na coluna direita logo abaixo da prévia).

## Risks / Trade-offs

- **[Risco] Vídeo pausado sob `blackout` consumir memória de decodificador** → Aceitável e intencional (apenas 1 vídeo em tela cheia por vez conforme `BR-FSM-01`), e ao sair via `ESC` (`CLEAR_SCREEN`) o `<video>` é desmontado normalmente.
- **[Risco] `OutputControlsToolbar` abaixo do preview apertar altura do `output-monitor-top` em `1024×720`** → Como são botões `icon-sm` (`h-7`) em linha única (`~32px` total incluindo `gap-1.5`), ajustar `defaultSize`/`minSize` do `ResizablePanel` superior se necessário e validar visualmente no Playwright.
- **[Risco] `e2e/operator-console.e2e.ts` espera `Blackout` dentro de `live-slide-strip`** → Atualizar os seletores do teste E2E na mesma change para validar `F1–F4` dentro de `OutputMonitorPanel` (`[data-tour="output-controls"]`) e confirmar ausência de `live-slide-strip` em `EMPTY`/`MEDIA`.
- **[Risco] Loop infinito se `senderRole` não filtrar corretamente em `ws-client.ts`** → Cobrir com teste unitário em `media-playback-store.test.ts` e `fullscreen-video-sync.test.ts` simulando preview local e projetor externo simultâneos.
