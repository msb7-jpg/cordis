# Tasks

## 1. Sincronia, teardown e telemetria autoritativa de vídeo (`video-playback-sync-and-lifecycle`)

- [x] 1.1 Adicionar `senderRole?: 'projector' | 'preview'` em `MEDIA_PLAYBACK_STATUS` (`apps/ui/src/core/sync/ws-types.ts`), ajustar relay em `apps/daemon/src/ws/ws-handler.ts` (`boundServer.publish` ou roteamento local em `apps/ui/src/core/sync/ws-client.ts` sem loops de feedback) e garantir que apenas `/projector` visível (`document.visibilityState === 'visible'`) publique status autoritativo; passar `disableMediaTelemetry` em `slices/remote/ui/components/SlideStageCarousel.tsx`.
- [x] 1.2 Atualizar `slices/media/ui/store/media-playback-store.ts` e `media-playback-helpers.ts` para resetar `videoStatus` na troca de `source`, `projectedAt` ou saída de `MEDIA` vídeo, filtrar `subscribeMediaStatus` e `deriveVideoViewModel` por `status.source`, e impedir que `applyOptimisticVideoStatus` zere duração conhecida.
- [x] 1.3 Atualizar `slices/navigation/ui/components/BackgroundVideoLoop.tsx` e `slices/navigation/ui/hooks/useBackgroundVideo.ts` com `key={`${background.source}::${projectedAt ?? 0}`}` e teardown determinístico (`pause()`, limpar `src`, `load()`); atualizar `slices/navigation/ui/hooks/fullscreen-video-sync.ts` para não silenciar `AbortError` como `muted = true`, publicar status após todo comando (inclusive falha de `play()` e `pause()` já pausado), ouvir `playing`/`error`/`stalled`/`waiting`/`emptied`, e re-solicitar `requestStatus` com retry limitado no mount e na reconexão WS.
- [x] 1.4 Implementar política `BR-FSM-05` (decisão A3) em `slices/navigation/ui/components/ProjectorScreen.tsx` e `ProjectorStageLayers.tsx`: manter `<video>` em tela cheia montado (oculto visualmente) e pausado automaticamente sob `blackout` (`F1`) e `showWallpaper` (`F3`), manter montado atrás de `clearBg`, remover `isFullscreenMedia` de `wallpaperLayer`, e alinhar alvo de comando em `OutputMonitorPanel.tsx` / `UnifiedMediaPlayerPanel.tsx` quando `freeze` (`F4`) estiver ativo.
- [x] 1.5 Atualizar o slider em `slices/media/ui/components/UnifiedMediaPlayerPanel.tsx` com signal local de arrasto (`draggingTime`) em `onValueChange` e disparo de `seek` em `onValueCommit`; adicionar/atualizar testes em `slices/media/ui/__tests__/media-playback-store.test.ts` e `slices/navigation/ui/__tests__/`.

## 2. Controles `F1–F4` abaixo da prévia e ocultação do `LiveSlideStrip` (`output-controls-placement-and-live-strip`)

- [x] 2.1 Simplificar `slices/navigation/ui/components/OutputControlsToolbar.tsx` para sempre usar ícones compactos (sem expansão `@[540px]` de texto/`<Kbd>`, sem `strokeWidth={1.75}`), preservando `aria-label`, `aria-pressed`, `title`, e incluir botão `Sair (ESC)` apenas com ícone (`X` + `<Separator orientation="vertical" />`) quando `state.mode !== 'EMPTY'`.
- [x] 2.2 Montar `OutputControlsToolbar` em `slices/navigation/ui/components/OutputMonitorPanel.tsx` diretamente abaixo de `<AspectFitFrame>` (substituindo `onToggleFreeze` por `onToggleOutputControl` + `onClearScreen`, mantendo `<= 200` linhas efetivas e `<= 12` props; extrair constantes de demo se necessário) e atualizar `apps/ui/src/operator/components/OperatorConsoleColumns.tsx`.
- [x] 2.3 Remover `OutputControlsToolbar` de `LiveSlideStrip.tsx`, `LiveSlideStripHeader.tsx`, `TourSampleLiveStrip.tsx` e `live-slide-strip-types.ts`; criar `shouldShowLiveSlideStrip(mode)` em `slices/navigation/ui/hooks/live-slide-strip-helpers.ts` retornando `true` somente para `SONG`, `BIBLE`, `PPTX` e `TEXT`, retornando `null` em `LiveSlideStrip.tsx` para `EMPTY`, `MEDIA` e `COUNTDOWN` (exceto durante o passo do tour).
- [x] 2.4 Endurecer `LiveSlideThumbCard.tsx` / `resolveStripLiveSlides` para que `mode === 'MEDIA'` nunca sobreponha `<ForegroundTextDisplay>` branco sem scrim sobre miniaturas de vídeo; atualizar `apps/ui/src/core/tour/tour-steps.ts` (`output-controls` `placement: 'left'`).

## 3. Testes unitários, E2E e verificação integrada

- [ ] 3.1 Atualizar `slices/navigation/ui/__tests__/live-slide-strip-helpers.test.ts` cobrindo `shouldShowLiveSlideStrip` e thumbnails `MEDIA`; atualizar `e2e/operator-console.e2e.ts` para validar `F1–F4` em `OutputMonitorPanel`, `live-slide-strip` oculto em `EMPTY`/`MEDIA` e visível em `SONG`.
- [ ] 3.2 Executar `make check` e confirmar exit code `0` sem novos warnings ou estouros de `max-lines`.
- [ ] 3.3 Executar `bunx playwright test e2e/operator-console.e2e.ts` e validar manualmente: reprodução sem `/projector` externo mostra progresso real e play/pause funciona, troca Vídeo A → Vídeo B não trava nem muta, `Blackout`/`Papel de Parede` pausa preservando posição e `LiveSlideStrip` não aparece para vídeo/imagem/vazio.

## Workflow follow-up

- Atualizar `docs/BUSINESS_RULES.md` (`BR-FSM-05` e `BR-OPS-04`, corrigindo o drift existente), `docs/FLOWS.md` (§1.3, §1.4, §4.1) e remover os 2 itens resolvidos de `docs/notes/notes.md`.
- Criar commit semântico e arquivar a change após validação.
