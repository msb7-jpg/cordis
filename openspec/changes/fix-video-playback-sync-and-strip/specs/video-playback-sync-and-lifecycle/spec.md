# Spec Delta

## Purpose

Corrige todas as causas raiz de dessincronia (`00:00 / 00:00`), congelamento de controles e play/pause inoperante no player de vídeo, atualizando `BR-FSM-05` para manter o vídeo montado e pausado automaticamente sob `blackout` (`F1`) e `showWallpaper` (`F3`).

## ADDED Requirements

### Requirement: Reliable telemetry and command delivery for both external projector and local preview
Video transport commands (`MEDIA_PLAYBACK_COMMAND`) and status telemetry (`MEDIA_PLAYBACK_STATUS`) MUST be delivered cleanly whether an external visible `/projector` window is connected or only the operator console preview mirror is active, without self-echo feedback loops.

#### Scenario: Operator controls a fullscreen video with no external projector window open
- **WHEN** the operator projects a fullscreen video (`mode: 'MEDIA'`) without an external `/projector` window attached
- **THEN** `attachPreviewVideoMirror` receives transport commands and delivers progress updates (`currentTime`, `duration`, `isPlaying`) to `mediaPlaybackStore` instead of remaining stuck at `00:00 / 00:00`

#### Scenario: Hidden Tauri projector window or mobile remote preview does not hijack telemetry
- **WHEN** a hidden `/projector` window (`document.visibilityState !== 'visible'`) or a `/remote/*` carousel preview renders the video
- **THEN** it does not publish `MEDIA_PLAYBACK_STATUS` over WebSocket and cannot overwrite active playback status or latch `externalStatusSeen` with `duration: 0`

### Requirement: Deterministic video teardown and source-scoped status on switch or re-projection
Switching directly from Video A to Video B or re-projecting the same video MUST cleanly remount the `<video>` element, reset `videoStatus`, and reject stale telemetry whose `source` does not match the active video. `AbortError` during reload MUST NOT silently mute the video.

#### Scenario: Operator switches directly from Video A to Video B
- **WHEN** Video B is projected while Video A is playing and late `MEDIA_PLAYBACK_STATUS` packets for Video A arrive
- **THEN** `mediaPlaybackStore` clears Video A's status immediately, ignores late Video A packets, remounts `<video>` keyed by `${source}::${projectedAt}`, and does not auto-mute on `AbortError`

#### Scenario: Operator re-projects the same video after it stopped or ended
- **WHEN** `PRESENT_ITEM` projects the same `source` with a new `projectedAt`
- **THEN** the `<video>` remounts cleanly and begins fresh playback from `00:00`

### Requirement: Authoritative playback status on play/pause/errors and committed seek
`fullscreen-video-sync` MUST publish authoritative `MEDIA_PLAYBACK_STATUS` after every transport command (including rejected `play()` calls and `pause()` on already-paused elements) and listen to `playing`, `error`, `stalled`, `waiting`, and `emptied`. The progress slider MUST hold a local drag value during `onValueChange` and send `seek` on `onValueCommit`.

#### Scenario: Browser blocks autoplay or unmuted play()
- **WHEN** `video.play()` rejects with `NotAllowedError`
- **THEN** the handler emits authoritative status with `isPlaying: false` so `UnifiedMediaPlayerPanel` reconciles immediately instead of staying stuck in an optimistic playing state

#### Scenario: Operator drags the progress scrubber
- **WHEN** the operator drags the video slider across multiple positions
- **THEN** `seek` is dispatched on `onValueCommit` without flooding intermediate WebSocket seek commands against `timeupdate`

### Requirement: Fullscreen video stays mounted and auto-pauses during blackout and wallpaper overlays
Under `BR-FSM-05`, when `mode === 'MEDIA'` with a fullscreen `<video>` is active and `blackout` (`F1`) or `showWallpaper` (`F3`) turns on, the `<video>` MUST remain mounted (visually hidden behind the overlay) and automatically pause while preserving `currentTime`, `duration`, and live player controls. Video wallpapers MUST NOT attach fullscreen media sync, and `clearBg` MUST hide rather than unmount the active video.

#### Scenario: Operator activates Blackout (F1) during a playing video
- **WHEN** the operator toggles `blackout` on while a fullscreen video is at `01:15 / 04:00`
- **THEN** the projector fades to black, the video remains mounted and pauses automatically preserving `01:15 / 04:00` in `UnifiedMediaPlayerPanel`, and disabling `blackout` allows resuming from `01:15` instead of restarting at `00:00`

#### Scenario: Operator activates Wallpaper (F3) with a video wallpaper configured
- **WHEN** `showWallpaper` is toggled on during a fullscreen video while `globalTheme.wallpaper` is a video
- **THEN** the wallpaper renders visually without attaching `attachFullscreenVideoSync`, and the projected video stays mounted and paused with its own playback status preserved

#### Scenario: Operator toggles Freeze (F4) while switching or clearing video
- **WHEN** `freeze` is active on a projected video
- **THEN** `UnifiedMediaPlayerPanel` stays aligned with the frozen video target and does not silently drop commands due to source mismatch
