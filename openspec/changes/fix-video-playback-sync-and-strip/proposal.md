# Proposal

## Why

As notas em `docs/notes/notes.md` relataram perda recorrente de sincronia no player de vídeo (`00:00 / 00:00`, controles congelados, play/pause inoperante), vazamento de títulos longos de vídeo sobre a miniatura na gaveta inferior (`LiveSlideStrip`) e questionaram a necessidade da gaveta de slides em mídias contínuas sem lâminas.

A investigação no código confirmou **5 causas raiz concretas** no ciclo de vida de vídeo + o ponto de UX estrutural da barra inferior:

1. **Bun `socket.publish()` exclui o remetente (`apps/daemon/src/ws/ws-handler.ts:117-119`)**: sem janela `/projector` externa, `attachPreviewVideoMirror` e `mediaPlaybackStore` compartilham o mesmo socket `wsStore` e nunca trocam comandos nem telemetria → `00:00 / 00:00` e controles inertes.
2. **Corridas na troca Vídeo A → Vídeo B**: `mediaPlaybackStore` não reseta `videoStatus` ao trocar `source`/`projectedAt` nem valida `status.source === state.background.source`; `<video>` não possui `key`, gerando `AbortError` tratado silenciosamente como auto-mute e leitura de `duration` antigo; re-projetar o mesmo vídeo é no-op.
3. **Rejeição silenciosa de `play()` + estado otimista**: `video.play().catch(() => {})` e `pause()` sem `publishStatus()` deixam a UI alternando `isPlaying` indefinidamente enquanto o `<video>` segue parado.
4. **Conflito com controles de saída (`BR-FSM-05`)**: `blackout` (`F1`), `showWallpaper` (`F3`) e `clearBg` desmontam o `<video>` (e wallpaper em vídeo ainda sequestra `attachFullscreenVideoSync`); `freeze` (`F4`) congela `effectiveState` no projetor enquanto o painel lateral envia comandos para outro vídeo.
5. **Interferências de janelas/remotos & scrubber**: `requestStatus` único perde corrida no mount; a janela oculta `/projector` do Tauri e previews móveis de `/remote/*` podem travar `externalStatusSeen = true` com `duration: 0`; o slider dispara `seek` em cada pixel (`onValueChange`).
6. **Gaveta inferior (`LiveSlideStrip`) e controles `F1–F4`**: `OutputControlsToolbar` vivia dentro de `LiveSlideStrip`, forçando a barra inferior a permanecer sempre presente mesmo em `EMPTY`/`MEDIA`/`COUNTDOWN`, e `resolveStripLiveSlides` gerava um card sintético `"Slide 1"` sem `imageUrl` e com `showScrim = false` que desenhava `<ForegroundTextDisplay>` branco por cima do poster do vídeo.

## What Changes

- **Correção completa do ciclo de vida e sincronia de vídeo (`video-playback-sync-and-lifecycle`)**:
  - Corrigir roteamento local/WS entre `mediaPlaybackStore` e `attachPreviewVideoMirror` / `/projector` com identificação de origem (`senderRole: 'projector' | 'preview'`) evitando loops de feedback.
  - Resetar `videoStatus` ao trocar `source`, `projectedAt` ou sair de `mode === 'MEDIA'` de vídeo; filtrar `subscribeMediaStatus` e `deriveVideoViewModel` estritamente por `status.source === activeVideoSource`.
  - Adicionar `key={`${background.source}::${projectedAt ?? 0}`}` no `<video>` com teardown determinístico (`pause()`, limpar `src`, `load()`) e parar de silenciar `AbortError` como `muted = true`.
  - Publicar `MEDIA_PLAYBACK_STATUS` autoritativo após todo comando (`play`, `pause`, `seek`, `setVolume`, `setMuted`, `setLoop`, `requestStatus`), inclusive em rejeição de `play()` ou `pause()` já pausado, e ouvir `playing`, `error`, `stalled`, `waiting` e `emptied`.
  - **Política `BR-FSM-05` atualizada (decisão A3)**: quando `mode === 'MEDIA'` com vídeo em tela cheia e `blackout` (`F1`) ou `showWallpaper` (`F3`) ativar, **manter `<video>` montado (oculto atrás do overlay) e pausá-lo automaticamente**, preservando `currentTime`, `duration` e controles ativos para retomar sem voltar a `00:00`. Isolar wallpapers de vídeo (sem `isFullscreenMedia`), manter `<video>` montado atrás de `clearBg` e alinhar o alvo de comando do player quando `freeze` estiver ativo.
  - Apenas uma janela `/projector` **visível** (`document.visibilityState === 'visible'`) publica telemetria autoritativa; previews de `/remote/*` tornam-se estritamente read-only; re-solicitar status com retry limitado no mount e na reconexão WS; disparar `seek` apenas em `onValueCommit` no slider de progresso.
- **Realocação dos controles `F1–F4` e ocultação do `LiveSlideStrip` em modos sem slides (`output-controls-placement-and-live-strip`, decisão A2)**:
  - Mover `OutputControlsToolbar` (`F1 Blackout`, `F2 Ocultar Letra`, `F3 Papel de Parede`, `F4 Congelar`) para `OutputMonitorPanel.tsx` logo abaixo do card de prévia 16:9 (`AspectFitFrame`), usando exclusivamente a **variação compacta apenas com ícones** (`aria-label`, `aria-pressed`, `title="${label} (${kbd})"`, sem expansão `@[540px]`, sem `strokeWidth={1.75}` legado).
  - Incluir um botão discreto apenas com ícone `Sair (ESC)` (`X`, disparando `CLEAR_SCREEN`, habilitado/visível quando `state.mode !== 'EMPTY'`) ao lado de `F1–F4`, separado por `<Separator orientation="vertical" />`, preservando saída em 1 clique para imagens, vídeos e cronômetros sem a faixa inferior.
  - Remover `OutputControlsToolbar` de `LiveSlideStrip.tsx`, `LiveSlideStripHeader.tsx`, `TourSampleLiveStrip.tsx` e `live-slide-strip-types.ts`.
  - **Ocultar completamente `LiveSlideStrip` (`return null`)** quando `!isTourLiveStepActive` e o modo não for baseado em slides (`shouldShowLiveSlideStrip(mode)` retorna `true` apenas para `SONG`, `BIBLE`, `PPTX` e `TEXT`; `false` para `EMPTY`, `MEDIA` e `COUNTDOWN`).
  - Endurecimento defensivo em `LiveSlideThumbCard.tsx` / `resolveStripLiveSlides` para que `mode === 'MEDIA'` nunca sobreponha `<ForegroundTextDisplay>` branco sem scrim sobre a miniatura do vídeo.

## Capabilities

### New Capabilities
- `video-playback-sync-and-lifecycle`: Garante telemetria autoritativa e controle confiável de vídeo em tela cheia entre `UnifiedMediaPlayerPanel`, `/projector` e preview local (corrigindo RC-1 a RC-5), mantendo o `<video>` montado e pausado automaticamente durante `blackout` (`F1`) e `showWallpaper` (`F3`).
- `output-controls-placement-and-live-strip`: Move `F1–F4` (apenas ícones) + `Sair (ESC)` para abaixo do preview em `OutputMonitorPanel`, oculta `LiveSlideStrip` em modos sem slides (`EMPTY`, `MEDIA`, `COUNTDOWN`) e elimina o overflow de texto sobre thumbnails de vídeo.

### Modified Capabilities
<!-- Nenhuma spec existente em openspec/specs/. -->

## Impact

- **Daemon (`apps/daemon/src/`)**: `ws/ws-handler.ts`.
- **Core UI & Sync (`apps/ui/src/`)**: `core/sync/ws-client.ts`, `core/sync/ws-types.ts`, `core/tour/tour-steps.ts`, `operator/components/OperatorConsoleColumns.tsx`.
- **Media (`slices/media/ui/`)**: `store/media-playback-store.ts`, `store/media-playback-helpers.ts`, `components/UnifiedMediaPlayerPanel.tsx`, `components/unified-player-helpers.ts`.
- **Navigation (`slices/navigation/ui/`)**: `hooks/fullscreen-video-sync.ts`, `hooks/useBackgroundVideo.ts`, `hooks/live-slide-strip-helpers.ts`, `components/BackgroundVideoLoop.tsx`, `components/ProjectorScreen.tsx`, `components/ProjectorStageLayers.tsx`, `components/OutputMonitorPanel.tsx`, `components/OutputControlsToolbar.tsx`, `components/LiveSlideStrip.tsx`, `components/LiveSlideStripHeader.tsx`, `components/LiveSlideThumbCard.tsx`, `components/TourSampleLiveStrip.tsx`, `types/live-slide-strip-types.ts`.
- **Remote (`slices/remote/ui/`)**: `components/SlideStageCarousel.tsx` (preview estritamente read-only, sem emitir `MEDIA_PLAYBACK_STATUS`).
- **Testes & Docs**: `media-playback-store.test.ts`, `live-slide-strip-helpers.test.ts`, `e2e/operator-console.e2e.ts`, `docs/BUSINESS_RULES.md` (`BR-FSM-05`, `BR-OPS-04`), `docs/FLOWS.md` (§1.3, §1.4, §4.1) e `docs/notes/notes.md`.
