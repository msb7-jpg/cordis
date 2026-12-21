# UX & Screen Audit — LumenLite (`new-holyrics`)

> **Audit Scope:** Task efficiency and cognitive load across all frontend screens, routes, workspaces, and modals in `new-holyrics` (`apps/ui`, `apps/broadcast`, `slices/*/ui`).
> **Method:** Source-grounded inspection against [`docs/FLOWS.md`](../FLOWS.md). Zero code changes made in this stage.

---

## Cross-Screen Patterns (Systemic Findings)

Before breaking down individual screens, four systemic patterns recur across multiple views:

1. **Duplicate / Split Entry Points for the Same Task:**
   - PPTX/PDF management exists in two places: the `Arquivos` tab (`LiturgyColumnTabsBar.tsx:39`, `LiturgyScheduleTabContent.tsx:125-145`) AND `PptxDeckModal` (`TopBarToolsMenu.tsx:110-114`, `PptxDeckModal.tsx:26-149`).
   - Bible search exists in three places: `Letras` tab (`LiturgyScheduleTabContent.tsx:61-86`), `SpotlightDialog` (`SpotlightDialog.tsx:79-100`), and `BibleStudioModal` (`BibleStudioModal.tsx:41-182`).
   - Text projection exists in two overlapping modals: `QuickTextModal` (`QuickTextModal.tsx:32-164`, which has *"Adicionar também ao Roteiro"*) and `LiturgyNoteModal` (`LiturgyNoteModal.tsx:35-136`).
2. **Missing Destructive Confirmations:**
   - Deleting a PPTX deck (`PptxDeckModal.tsx:86-93`), deleting an automation flow (`AutomationModal.tsx:118-127`), clearing automation history (`AutomationModal.tsx:157`), and removing a Bible translation (`BibleDownloadModal.tsx:101-110`) execute immediately without confirmation.
3. **Internal / Technical Jargon Exposed to Operators:**
   - `DiagnosticsModal.tsx:80-81` exposes `Revisão #{state.version} • <1ms`, `Modo: {state.mode}`, and `PowerPoint COM` / `PDF.js` (`DiagnosticsModal.tsx:26-30`).
   - `KeymapModal.tsx:36` titles the dialog `Atalhos de Teclado (keybindings.json)` and shows raw action identifiers (`item.action` in `KeymapModal.tsx:86`).
   - `OperatorRemoteSecondaryTabs.tsx:41` renders raw enum `item.type` (`SONG`, `BIBLE`, `PPTX`, `TEXT`, `MEDIA`) in `font-mono`.
   - `BibleDownloadModal.tsx:85` exposes `versículos indexados via SQLite FTS5`.
4. **Silent Failure / Missing Error Feedback on Async Actions:**
   - `PptxWorkspacePanel.tsx:67-76` (`handleRerender`) and `BibleDownloadModal.tsx:43-61` (`handleInstall` / `handleRemove`) have `try/finally` without `catch` error surfacing in the UI.

---

## 1. Operator Console — Global Shell (`/`)

**Files:** `apps/ui/src/operator/OperatorView.tsx`, `slices/navigation/ui/components/OperatorTopBar.tsx`, `slices/navigation/ui/components/TopBarToolsMenu.tsx`, `slices/navigation/ui/components/LiveSlideStrip.tsx`

### 1. 5-Second Clarity
- **Competes for attention:** The top bar (`OperatorTopBar.tsx:73-168`) places the Spotlight search button (`Buscar louvor, versículo ou mídia... Ctrl+K`) and `Bíblia F7` side-by-side in the center, while the actual primary operational workflow (selecting from Roteiro → projecting to Telão) sits in three split columns below (`OperatorConsoleColumns.tsx:39-101`).
- **Live strip:** When `state.mode === 'EMPTY'`, `LiveSlideStrip.tsx:61-74` collapses to a 28px bar (`Nenhuma apresentação ao vivo — duplo clique em um item para projetar`), keeping focus on preparation.

### 2. Missing Decision Context
- `OperatorTopBar.tsx:148-165` hides active stage states (`hasActivePastorMessage`, `hasRunningTimer`, `hasActiveAlert`) inside the `Ferramentas` dropdown (`TopBarToolsMenu.tsx:79-101`). During a live service, an operator cannot tell at a glance from the top bar whether a stage timer is running, a pastor message is displayed, or a lower-third alert is active without clicking `Ferramentas`.
- `LiveSlideStrip.tsx:121-125` renders a `480px`-scale preview of live slides, but does not show which output controls (`Blackout`, `Ocultar Letra`, `Congelar`) are currently masking the live output; the operator must look up at the right column (`OutputMonitorPanel.tsx:131-133`).

### 3. Noise & Excess
- `OperatorTopBar.tsx:75-83`: The `LumenLite` brand dot + label and `/` separator (`OperatorTopBar.tsx:85`) occupy horizontal header space on every screen width without acting as a navigation target.
- `TopBarToolsMenu.tsx:103-122`: `Apresentações (PPTX / PDF)` and `Traduções Bíblicas Offline` duplicate access paths already available inside the `Arquivos` tab and `BibleStudioModal` (`Versões` button at `BibleStudioModal.tsx:99-102`).
- `LiveSlideStrip.tsx:100-124`: Dedicated vertical `32px` zoom sidebar (`+` / `-`) next to the strip adds chrome for a rarely adjusted preference (`localStorage`).

### 4. Friction & Error Prevention
- `OperatorTopBar.tsx:106-111`: When `isConnected` is false, the top bar shows a passive `Reconectando...` badge without explaining if live projection is frozen or offering a retry/diagnostics shortcut.
- `LiveSlideStrip.tsx:92`: `ESC Sair` (`onClearScreen`) clears the live screen immediately with one click—no undo or confirmation if clicked accidentally mid-song.

### 5. Cut / Add / Move
- **REMOVE:** Redundant `/` separator and static `LumenLite` wordmark chrome (`OperatorTopBar.tsx:75-85`) if space is needed on smaller viewports; remove `Apresentações (PPTX / PDF)` from `TopBarToolsMenu.tsx:108-112` once `Arquivos` tab covers deck management.
- **ADD:** Inline status pill(s) in `OperatorTopBar.tsx` next to `Ferramentas` when `hasRunningTimer || hasActivePastorMessage || hasActiveAlert` is true (e.g., compact timer/alert chip that opens `StageControlModal` directly on that tab).
- **MOVE:** Move `LiveSlideStrip` zoom (`+`/`-`) controls into `LiveSlideStripHeader.tsx` as compact inline icon buttons to reclaim horizontal space for slide thumbnails.

---

## 2. Operator Left Column (`LiturgyScheduleColumn`)

**Files:** `slices/liturgy/ui/components/LiturgyScheduleColumn.tsx`, `slices/liturgy/ui/components/LiturgyColumnTabsBar.tsx`, `slices/liturgy/ui/components/LiturgyScheduleTabContent.tsx`

### 1. 5-Second Clarity
- **6 equal-weight tabs** (`Roteiro`, `Letras`, `Imagens`, `Vídeos`, `Áudio`, `Arquivos`) in `LiturgyColumnTabsBar.tsx:22-86` give identical visual priority to the primary service order (`Roteiro`) and secondary asset browsers.

### 2. Missing Decision Context
- In `LiturgyColumnTabsBar.tsx:52-66`, `Roteiro` shows no item count badge or live-item indicator when the operator switches to `Letras`, `Imagens`, or `Arquivos`.
- In `LiturgyScheduleColumn.tsx:114-141`, adding a song or Bible passage to `Roteiro` requires either right-clicking to open `LiturgyContextMenu` or navigating to `Letras` / `BibleStudioModal`; there is no direct `+ Adicionar` toolbar button in the `Roteiro` tab header.

### 3. Noise & Excess
- `LiturgyScheduleTabContent.tsx:61-86` (`Letras` tab) embeds both song search AND a `bibleLookupResult` preview, overlapping with `BibleStudioModal (F7)` and `SpotlightDialog (Ctrl+K)`.
- Context menu (`LiturgyContextMenu`) mixes item-specific actions (`Projetar`, `Duplicar`, `Mover`, `Remover`) with global creation actions (`Texto Rápido`, `Anotação de Culto`, `Cronômetro`, `Imagens`, `Arquivos`) in `LiturgyScheduleColumn.tsx:120-139`.

### 4. Friction & Error Prevention
- Drag-and-drop onto the `Roteiro` tab (`LiturgyScheduleColumn.tsx:76-86`) switches tabs automatically on drop, but there is no visual onboarding cue that `Imagens` / `Vídeos` / `Áudio` items can be dragged onto the `Roteiro` tab header (only a `title` tooltip at `LiturgyColumnTabsBar.tsx:63`).
- Double-clicking an image or video in `MediaGridPanel` projects immediately (`onProjectMedia`), while clicking `Áudio` loads the audio player (`docs/FLOWS.md` §4.1) — inconsistent click-to-project semantics across media tabs.

### 5. Cut / Add / Move
- **REMOVE:** Remove `onAddMediaTab` / `onAddFileTab` navigation entries from `LiturgyContextMenu` (`LiturgyScheduleColumn.tsx:133-138`)—switching tabs via context menu is redundant with the 6-tab bar above.
- **ADD:** Add a compact `+` action button in `Roteiro` header for quick creation (`Anotação de Culto`, `Texto Rápido`, `Passagem Bíblica`) so discoverability does not depend solely on right-click.
- **MOVE:** Group `Imagens`, `Vídeos`, `Áudio` under a single `Mídia` tab with an internal type filter pill, reducing top-level tab count from 6 to 4 (`Roteiro | Letras | Mídias | Arquivos`).

---

## 3. Operator Center Workspace (`OperatorWorkspacePanel`)

**Files:** `apps/ui/src/operator/components/OperatorWorkspacePanel.tsx`, `slices/songs/ui/components/SongStanzaGrid.tsx`, `slices/bible/ui/components/BibleWorkspacePanel.tsx`, `apps/ui/src/operator/components/PptxWorkspacePanel.tsx`

### 1. 5-Second Clarity
- **Good:** Single-click selects/focuses a card, double-click projects it (`SongStanzaGrid.tsx:63-95`, `PptxWorkspacePanel.tsx:148-156`).
- **Gap:** When nothing is selected (`OperatorWorkspacePanel.tsx:114-119`), `SongWorkspace` shows a generic `EmptyState` (`Selecione uma música, passagem bíblica ou apresentação para preparar no workspace`) with no quick-action buttons, whereas `BibleWorkspacePanel.tsx:58-73` provides an explicit `Abrir Bíblia (F7)` CTA.

### 2. Missing Decision Context
- `SongStanzaGrid.tsx:38-53`: Displays song title, artist, and `Editar`, plus Slide 0 (`Título` card) and stanzas, but does **not** show whether the song has a custom background image/video attached or which key/tempo/section labels exist (making it harder to distinguish similar verses/choruses at a glance).
- `PptxWorkspacePanel.tsx:86-108`: The header buttons `Anterior` / `Próximo` (`handlePrev` / `handleNext` at lines 45-53) either navigate the **live** projector (`if (isLive) dispatch(...)`) OR move **workspace focus** (`else setWorkspaceFocusedIndex(...)`). The button labels (`Anterior` / `Próximo`) do not indicate whether clicking them changes the live screen or only local preview focus.

### 3. Noise & Excess
- `PptxWorkspacePanel.tsx:96-107`: `Anterior` and `Próximo` buttons in the Workspace header duplicate `LiveSlideStripHeader` navigation when live, and are ambiguous when not live.
- `SongStanzaGrid.tsx:56-73`: Slide 0 (`Título` cover card) always occupies the full width of the first row even when the operator only wants to jump straight to Verse 1.

### 4. Friction & Error Prevention
- `PptxWorkspacePanel.tsx:67-76`: `handleRerender` has no `catch` block—if `POST /api/pptx/rerender` fails, `isRerendering.value` resets to `false` silently with zero feedback to the operator.
- `OperatorWorkspacePanel.tsx:114-119`: No keyboard hint (`Duplo clique ou Enter para projetar`) is visible in the empty workspace or stanza cards.

### 5. Cut / Add / Move
- **REMOVE:** Remove ambiguous `Anterior` / `Próximo` buttons from `PptxWorkspacePanel.tsx:96-107` when `!isLive` (or relabel explicitly to `Foco Anterior` / `Próximo Slide` vs `Ao Vivo`).
- **ADD:** Add error toast/banner in `PptxWorkspacePanel.tsx` when `rerenderPresentation` fails; add quick-action buttons (`Buscar Música`, `Abrir Bíblia (F7)`, `Texto Rápido`) to the default `EmptyState` in `OperatorWorkspacePanel.tsx:115-119`.
- **MOVE:** Display a compact badge in `SongStanzaGrid.tsx:41` when `song` has an associated background (`Fundo personalizado`), instead of requiring the user to open `Editar` (`SongImporterModal`) to check.

---

## 4. Operator Right Column (`OutputMonitorPanel`)

**Files:** `slices/navigation/ui/components/OutputMonitorPanel.tsx`, `slices/navigation/ui/components/OutputControlsToolbar.tsx`, `slices/media/ui/components/UnifiedMediaPlayerPanel.tsx`

### 1. 5-Second Clarity
- **Strong:** Top-to-bottom hierarchy is clear: Monitor status + `Abrir Telão` → 16:9 live preview → `Blackout` / `Ocultar Letra` / `Congelar` → Media Player → `Tema`.
- **Minor ambiguity:** `OutputMonitorPanel.tsx:78-96` shows `{monitors.length} Monitores` with a status dot (`destructive` for blackout, `live` for active, `faint` for empty). Clicking it opens `MonitorConfigModal`, which isn't immediately obvious from the label `1 Monitor` (reads like a status badge rather than a settings button).

### 2. Missing Decision Context
- `UnifiedMediaPlayerPanel.tsx:100-198`: When no audio track is loaded and no video is projected (`!view.isVideoMode && !snapshot.currentTrack`), the player still renders the full waveform bar, timecodes (`00:00 / 00:00`), and disabled transport controls, taking ~40% of the right column height (`initialSizes={[42, 58]}` at `OutputMonitorPanel.tsx:68`).

### 3. Noise & Excess
- `OutputMonitorPanel.tsx:148-153`: `Tema global ativo` text next to the `Tema` button provides no detail on *what* background/font is active.
- `UnifiedMediaPlayerPanel.tsx:49-59`: Mode switch (`Vídeo | Áudio`) only appears when both video is projected and an audio track exists, which is good, but `PlayerEqualizerDrawer` (`UnifiedMediaPlayerPanel.tsx:188-197`) lives inside the narrow 26% right column where 3-band EQ sliders + queue list compete for vertical space.

### 4. Friction & Error Prevention
- `OutputControlsToolbar.tsx:28-59`: `Blackout (F1)`, `Ocultar Letra (F2)`, and `Congelar (F4)` tooltips mention shortcuts, but the buttons themselves do not display the `F1`/`F2`/`F4` keycaps—forcing operators to memorize them or open `KeymapModal`.
- `OutputMonitorPanel.tsx:106-114`: `Abrir Telão` does not indicate whether the projector window is already open.

### 5. Cut / Add / Move
- **REMOVE:** Remove verbose `Tema global ativo` static text (`OutputMonitorPanel.tsx:149-151`); replace with a small color/thumbnail swatch on the `Tema` button.
- **ADD:** Add compact `Kbd` badges (`F1`, `F2`, `F4`) inside `OutputControlsToolbar.tsx` buttons; collapse `UnifiedMediaPlayerPanel` into a compact 1-line idle bar when neither video nor audio is loaded.
- **MOVE:** Label the monitor button `Monitores` (or add a small gear/sliders icon) so it clearly reads as a configuration trigger rather than a static count.

---

## 5. Projector Output (`/projector`)

**Files:** `apps/ui/src/projector/ProjectorView.tsx`

### 1. 5-Second Clarity
- Fullscreen `100vw × 100vh` scrim with `cursor-none` (`ProjectorView.tsx:34`). Appropriate for public projection.

### 2. Missing Decision Context
- None for the audience. For operators testing `/projector` in a browser tab without an active item, `ProjectorScreen` renders a dark canvas without any indication of whether WebSocket is connected.

### 3. Noise & Excess
- None (`ProjectorView.tsx` delegates cleanly to `ProjectorScreen`).

### 4. Friction & Error Prevention
- `ProjectorView.tsx:31` attaches `useProjectorShortcuts(dispatch)` so keyboard navigation works if the projector window has focus, which is helpful, though it has no visual safeguard if accidentally focused.

### 5. Cut / Add / Move
- **REMOVE:** Nothing.
- **ADD:** Nothing (keep public output 100% clean).
- **MOVE:** Nothing.

---

## 6. Stage Monitor (`/stage`)

**Files:** `slices/stage/ui/components/StageView.tsx`, `slices/stage/ui/components/StageHeader.tsx`

### 1. 5-Second Clarity
- Clear 7/5 split (`col-span-7` Current Slide vs `col-span-5` Next Slide at `StageView.tsx:111-164`). Current slide uses `text-4xl font-bold`, next slide uses `text-2xl font-semibold`, and pastor messages render as a full-width top banner (`StageView.tsx:96-108`).

### 2. Missing Decision Context
- `StageView.tsx:119-127`: Shows `SLIDE ATUAL ({mode})` and `Slide X de Y`, plus `StageHeader`, but if `outputControl.freeze` is active on the projector, `StageView` only passes `blackout` and `clearText` to `StageHeader` (`StageView.tsx:86-87`), omitting `freeze` status.

### 3. Noise & Excess
- `StageView.tsx:134-137`: Footer inside the Current Slide card (`LumenLite Stage Monitor` / `Sincronizado em Tempo Real (Sub-ms)`) is pure marketing/technical filler on a stage confidence monitor meant to be read from 5–15 meters away.
- `StageView.tsx:120`: `SLIDE ATUAL ({mode})` exposes raw internal mode enum (`SONG`, `BIBLE`, `PPTX`, `TEXT`, `EMPTY`) to musicians/preachers on stage.

### 4. Friction & Error Prevention
- `StageView.tsx:105`: `RECADO DA CABINE: {stageState.pastorMessage.message}` uses a hardcoded prefix that takes horizontal space on long urgent messages.

### 5. Cut / Add / Move
- **REMOVE:** Remove the footer (`LumenLite Stage Monitor` / `Sincronizado em Tempo Real (Sub-ms)`) from `StageView.tsx:134-137` and the raw `({mode})` enum from `StageView.tsx:120`.
- **ADD:** Pass `freeze={outputControl.freeze}` to `StageHeader` so the stage team knows when the main projector is frozen.
- **MOVE:** Nothing.

---

## 7. Broadcast Overlay (`/broadcast/`)

**Files:** `apps/broadcast/src/BroadcastView.tsx`

### 1. 5-Second Clarity
- Transparent `bg-transparent` OBS browser-source overlay (`BroadcastView.tsx:37-54`), rendering `LowerThirdOverlay` and `BroadcastCaptionCard` at the bottom center.

### 2. Missing Decision Context
- None (output-only OBS overlay).

### 3. Noise & Excess
- None.

### 4. Friction & Error Prevention
- `BroadcastView.tsx:38-40`: When `!isConnected || state.outputControl.blackout`, it returns an empty transparent `div`—correct behavior for live broadcast (never leak error banners onto a livestream).

### 5. Cut / Add / Move
- **REMOVE / ADD / MOVE:** No changes needed; keep output-only and failure-silent on stream.

---

## 8. Remote Token Gate (`/remote/*`)

**Files:** `apps/ui/src/remote/RemoteTokenGate.tsx`

### 1. 5-Second Clarity
- Immediate and clear: lock icon, `Acesso Restrito`, reason, token input, and `Validar Token` CTA (`RemoteTokenGate.tsx:41-68`).

### 2. Missing Decision Context
- `RemoteTokenGate.tsx:46`: Does not tell the mobile user *where* to get the token (e.g., *"Escaneie o QR Code na tela do operador em Ferramentas → Controle Remoto"*).

### 3. Noise & Excess
- None.

### 4. Friction & Error Prevention
- `RemoteTokenGate.tsx:55-59`: `Input` lacks `autoComplete="off"` / `autoCapitalize="none"` / `spellCheck={false}` attributes, which on mobile keyboards can auto-capitalize or autocorrect pairing tokens.

### 5. Cut / Add / Move
- **REMOVE:** Nothing.
- **ADD:** Add brief helper copy explaining how to re-scan the QR Code from the Operator Console; set `autoComplete="off"`, `autoCapitalize="none"`, and `spellCheck={false}` on the token input (`RemoteTokenGate.tsx:55`).
- **MOVE:** Nothing.

---

## 9. Preacher Remote (`/remote/preacher`)

**Files:** `slices/remote/ui/components/PreacherRemoteView.tsx`

### 1. 5-Second Clarity
- Very clear mobile hierarchy: Header (`title`, `Slide X/Y`, Timer pill) → 16:9 `SlideStageCarousel` → `RemoteSlideStrip` → `Próximo Slide` card → Fixed 2-column footer (`Slide Anterior` | `Próximo Slide`) (`PreacherRemoteView.tsx:86-160`).

### 2. Missing Decision Context
- `PreacherRemoteView.tsx:101-106`: `Slide X/Y` does not indicate when `state.mode === 'EMPTY'` or when `outputControl.blackout` / `clearText` is active, so a preacher seeing a dark preview may think the remote is disconnected.

### 3. Noise & Excess
- Minimal. The `PREVIEW DO TELÃO (16:9)` label (`PreacherRemoteView.tsx:125`) adds a small amount of technical wording (`16:9`).

### 4. Friction & Error Prevention
- `PreacherRemoteView.tsx:148-159`: Footer uses `Slide Anterior` / `Próximo Slide` (`size="xl"`), which is great for thumb reach, though `PreacherRemoteView` has no haptic/visual confirmation or disabled state on `Slide Anterior` when `slideIndex === 0` or `Próximo Slide` at the last slide.

### 5. Cut / Add / Move
- **REMOVE:** Drop `(16:9)` from `Preview do Telão (16:9)` (`PreacherRemoteView.tsx:125`).
- **ADD:** Disable `Slide Anterior` at index `0` and `Próximo Slide` at `totalSlides - 1` (when `totalSlides > 0`), and show a compact status pill if `blackout` or `clearText` is active.
- **MOVE:** Nothing.

---

## 10. Operator Mobile Remote (`/remote/operator`)

**Files:** `slices/remote/ui/components/OperatorRemoteView.tsx`, `slices/remote/ui/components/OperatorRemoteControlTab.tsx`, `slices/remote/ui/components/OperatorRemoteSecondaryTabs.tsx`

### 1. 5-Second Clarity
- 4-tab bar (`Saída | Culto | Bíblia | Alertas`) + 16:9 preview + 4 output buttons + bottom `Slide Anterior` / `Próximo Slide` footer (`OperatorRemoteView.tsx:48-118`).

### 2. Missing Decision Context
- `OperatorRemoteSecondaryTabs.tsx:31-62` (`Culto` tab): Lists all liturgy items (`SONG`, `BIBLE`, `PPTX`, `TEXT`, `MEDIA`), but disables `Projetar` for every type except `TEXT` (`disabled={item.type !== 'TEXT'}` at line 44). A mobile operator opening the `Culto` tab expects to project songs or Bible readings from the service order, and instead finds most buttons disabled with only a desktop `title` attribute (invisible on touch devices!).

### 3. Noise & Excess
- **Duplicate navigation controls on `Saída` tab:** `OperatorRemoteControlTab.tsx:42-59` renders `ChevronLeft` / `ChevronRight` buttons at the top-right of the preview, **directly above** `SlideStageCarousel` (swipe), `RemoteSlideStrip` (tap), AND the fixed footer (`Slide Anterior` / `Próximo Slide` in `OperatorRemoteView.tsx:107-117`). That is 4 ways to change slides on one small mobile screen.
- `OperatorRemoteSecondaryTabs.tsx:41`: Renders raw `item.type` (`SONG`, `BIBLE`, `PPTX`, `TEXT`) in `font-mono`.

### 4. Friction & Error Prevention
- **Inconsistent output controls:** `OperatorRemoteControlTab.tsx:95-102` includes `Limpar Fundo` (`clearBg`), which is not even present in the desktop `OutputControlsToolbar.tsx`, while `Blackout (F1)` (`OperatorRemoteControlTab.tsx:82`) displays desktop keyboard shortcut `(F1)` on a mobile touch screen.
- **Touch-unfriendly disabled explanation:** `OperatorRemoteSecondaryTabs.tsx:45-49` uses `title="..."` to explain why `Projetar` is disabled, which mobile browsers do not show on tap.
- `OperatorRemoteSecondaryTabs.tsx:114-126` (`Alertas` tab): `Enviar Alerta` hardcodes `AVISO DA CABINE` and `durationSeconds: 15` (`line 78`) with no duration selector or active-alert indicator showing whether an alert is currently on screen.

### 5. Cut / Add / Move
- **REMOVE:** Remove the redundant top-right `ChevronLeft` / `ChevronRight` buttons in `OperatorRemoteControlTab.tsx:41-60` (keep swipe + strip + bottom footer); remove `(F1)` from `Blackout (F1)` (`line 82`) on mobile; remove raw `item.type` monospace string in `OperatorRemoteSecondaryTabs.tsx:41` and replace with localized labels (`Música`, `Bíblia`, `Apresentação`, `Texto`).
- **ADD:** Show an active alert banner/status in the `Alertas` tab when an alert is live; in `Culto` tab, either enable projecting `SONG` / `BIBLE` items or hide/clearly label non-projectable items with visible subtext instead of a desktop-only `title` tooltip.
- **MOVE:** Align `OperatorRemoteControlTab` output buttons with desktop `OutputControlsToolbar` (or document `clearBg` parity).

---

## 11. Key Modals & Dialogs

### A. `SpotlightDialog` (`apps/ui/src/operator/components/SpotlightDialog.tsx`)
- **Clarity:** High — single search input, grouped results (Quick Actions, Bible, Songs).
- **Noise/Excess:** `SpotlightDialog.tsx:115` footer (`LumenLite Spotlight`) is decorative.
- **Friction:** Placeholder (`versículos (jo 3 16) ou ações (blackout)`) at `line 71` is good, but `isQuickActionsVisible` (`lines 51-55`) only matches `'blackout'`, `'ocultar'`, `'congelar'` — typing `'tela'`, `'limpar'`, or `'f1'` hides quick actions.
- **Cut/Add/Move:** **ADD** broader synonym matching for quick actions; **REMOVE** `LumenLite Spotlight` footer brand text.

### B. `BibleStudioModal` (`slices/bible/ui/components/BibleStudioModal.tsx`)
- **Clarity:** High — 2-column layout (7-col reading pane + 5-col 3-click navigator), dual-version selector in header, and `Busca Rápida (Ctrl+B)` overlay.
- **Noise/Excess:** `BibleStudioModal.tsx:99-102` has a `Versões` button (`onOpenBibleDownloads`) inside the header alongside two version `<Select>` dropdowns, which is convenient, though `TopBarToolsMenu.tsx:115-119` also exposes `Traduções Bíblicas Offline`.
- **Friction:** `BibleStudioModal.tsx:66` sets `closeOnEscape={!ctrl.isFastLookupOpen}`, which is good error prevention so `ESC` closes the fast-lookup overlay first rather than the entire studio.
- **Cut/Add/Move:** Keep as-is; well-structured for power users.

### C. `StageControlModal` (`slices/stage/ui/components/StageControlModal.tsx`)
- **Clarity:** Opens directly into the requested tab (`Palco & Recados`, `Cronômetros & Contagem`, or `Alertas Lower Third` via `SECTION_META` at `lines 23-27`).
- **Friction / Missing Context:** `StageControlModal` has **no tab switcher inside the modal** (`StageControlModal.tsx:33-44`). If the operator opens `Palco & Recados` and wants to start a timer next, they must close the modal, reopen `Ferramentas`, and click `Cronômetros & Contagem`.
- **Cut/Add/Move:** **ADD** a 3-tab `SegmentedControl` (`Palco | Cronômetro | Alertas`) in `StageControlModal`'s `ModalHeader` `actions` slot, keeping `initialTab` as the default active tab.

### D. `RemotePairingModal` (`slices/remote/ui/components/RemotePairingModal.tsx`)
- **Clarity:** Clear role toggle (`Púlpito do Pastor` vs `Operador Volante`) + large QR code + URL + Copy/Open/Renew actions.
- **Friction:** `Renovar Token` (`line 115`) invalidates existing paired devices immediately without a confirmation prompt. If clicked accidentally mid-service, the pastor's tablet loses access (`RemoteTokenGate` denied state).
- **Cut/Add/Move:** **ADD** a confirmation step (or inline two-click confirm) on `Renovar Token`.

### E. `MonitorConfigModal` (`slices/navigation/ui/components/MonitorConfigModal.tsx`)
- **Clarity:** Clear 3-part vertical flow: Detected Monitors → Typography → Calibration.
- **Friction:** `Aplicar Configurações` (`line 121`) persists draft changes, while `Centralizar` (`onCenterOffsets` at `lines 98-103`) persists immediately—mixing deferred-save and instant-save semantics in the same modal.
- **Cut/Add/Move:** **MOVE** `onCenterOffsets` to update `draft` like the other calibration controls so `Aplicar Configurações` is the single save action (or make all calibration changes apply consistently).

### F. `ProjectionThemeModal` (`slices/navigation/ui/components/ProjectionThemeModal.tsx`)
- **Clarity:** Well-organized into Worship Background, Bible Background, and Global Typography.
- **Friction:** `Restaurar Padrões` (`line 154`) resets the draft, and `Salvar Tema Global` (`line 162`) saves, which is consistent. However, there is no live 16:9 preview inside the modal, so the operator must save and inspect the right-column monitor to verify contrast/alignment.
- **Cut/Add/Move:** **ADD** a compact 16:9 `ProjectorScreen` preview or contrast warning if `textColor` matches dark/light backgrounds.

### G. `DiagnosticsModal` (`slices/navigation/ui/components/DiagnosticsModal.tsx`)
- **Noise/Excess & Jargon:** Exposes `Revisão #{state.version} • <1ms`, `Modo: {state.mode}`, `PowerPoint COM`, `LibreOffice Headless`, `PDF.js (Cliente)` (`lines 26-30, 80-95`). No copy-to-clipboard button for support/bug reports.
- **Cut/Add/Move:** **ADD** a `Copiar Diagnóstico` button; **MOVE** raw internal identifiers (`state.mode`, `state.version`) behind a human-readable summary or collapsible technical details block.

### H. `AutomationModal` (`slices/automation/ui/components/AutomationModal.tsx`)
- **Clarity:** Good 2-tab split (`Editor de Fluxos` | `Histórico`) with left flow list and right DAG canvas.
- **Friction:** `Excluir Fluxo` (`line 123`) deletes immediately without confirmation.
- **Cut/Add/Move:** **ADD** confirmation before deleting a flow or clearing history.

### I. `KeymapModal` (`slices/keymap/ui/components/KeymapModal.tsx`)
- **Noise & Jargon:** Title exposes filename `Atalhos de Teclado (keybindings.json)` (`line 36`); table column `Ação` (`line 78`) displays internal action keys (`item.action` in `font-mono` at `line 86`) alongside `Descrição`.
- **Friction:** `Restaurar Padrões` (`line 59`) resets immediately without confirmation; shortcuts are read-only here despite the description saying *"Mapeamento declarativo..."*.
- **Cut/Add/Move:** **REMOVE** `(keybindings.json)` from the modal title and hide or demote the raw `item.action` column; **ADD** confirmation before `Restaurar Padrões`.

### J. `SongImporterModal`, `PptxDeckModal`, `BibleDownloadModal`, `SongHistoryModal`, `LiturgyNoteModal`, `QuickTextModal`
- **`PptxDeckModal.tsx:86-93`:** `Trash2` delete button on each deck deletes immediately without confirmation; duplicates deck management already in the `Arquivos` tab (`PptxFilesPanel`). Consider **REMOVING** `PptxDeckModal` or making it purely an import/preview shortcut if `Arquivos` covers all operations.
- **`BibleDownloadModal.tsx:85, 101-110`:** Exposes `SQLite FTS5` jargon (`line 85`), has no confirmation before removing an installed Bible translation (`line 103`), and swallows install/remove errors (`lines 43-61`).
- **`SongImporterModal.tsx`:** Clean 3-tab structure (`Editor / Nova Música | Buscar na Internet | Importar Backup (.zip)`). Well-scoped.
- **`LiturgyNoteModal.tsx` & `QuickTextModal.tsx`:** Overlapping purpose—`QuickTextModal` now has *"Adicionar também ao Roteiro"* (`QuickTextModal.tsx:135-147`), while `LiturgyNoteModal` creates/edits `TEXT` items in the Roteiro. **MOVE** toward unifying them or clearly distinguishing *"Aviso Emergencial (Tela Agora)"* vs *"Bloco de Texto no Roteiro"*.
- **`SongHistoryModal.tsx`:** Clean 2-tab view (`Mais Cantadas | Linha do Tempo`). When `entries.length === 0` in `timeline` mode (`lines 125-138`), unlike `stats` mode (`lines 82-84`), there is **no `EmptyState`**, rendering a blank modal body. **ADD** `<EmptyState>` to the `timeline` tab.
