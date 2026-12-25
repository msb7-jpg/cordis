# UX Action Plan — Cordis (`.`)

> **Source Audit:** [`docs/audits/ux-screen-audit.md`](./ux-screen-audit.md)
> **Canonicals Checked:** [`docs/FLOWS.md`](../FLOWS.md) & [`docs/BUSINESS_RULES.md`](../BUSINESS_RULES.md)
> **Status:** Planning only — zero source code modified in Stage 02.

---

## 1. Quick Wins (No Flow / API Change)

These improvements only adjust UI copy, layout, error feedback, or local confirmation guards without altering WebSocket commands, REST contracts, or cross-screen navigation flows in `docs/FLOWS.md`.

### QW-01: [DONE] Remove Redundant Mobile Navigation & Desktop Jargon on `/remote/operator` and `/remote/preacher`
- **Target Screen & Files:**
  - `slices/remote/ui/components/OperatorRemoteControlTab.tsx`
  - `slices/remote/ui/components/OperatorRemoteSecondaryTabs.tsx`
  - `slices/remote/ui/components/PreacherRemoteView.tsx`
  - `apps/ui/src/remote/RemoteTokenGate.tsx`
- **Concrete UI Change:**
  - **REMOVE** duplicate top-right `ChevronLeft` / `ChevronRight` buttons in `OperatorRemoteControlTab.tsx:41-60` (swipe carousel, thumbnail strip, and bottom `Slide Anterior` / `Próximo Slide` footer already handle slide navigation).
  - **REMOVE** desktop shortcut `(F1)` from `Blackout (F1)` in `OperatorRemoteControlTab.tsx:82` and `(16:9)` from `Preview do Telão (16:9)` in `PreacherRemoteView.tsx:125`.
  - **REMOVE** raw enum `item.type` (`SONG`, `BIBLE`, `PPTX`, `TEXT`, `MEDIA`) in `OperatorRemoteSecondaryTabs.tsx:41`; replace with localized labels (`Música`, `Bíblia`, `Apresentação`, `Texto`, `Mídia`, `Cronômetro`).
  - **ADD** `autoComplete="off"`, `autoCapitalize="none"`, and `spellCheck={false}` to the token `<Input>` in `RemoteTokenGate.tsx:55`, plus helper copy explaining where to find the QR Code (`Ferramentas → Controle Remoto via QR Code`).
  - **ADD** boundary `disabled` states to `Slide Anterior` (`slideIndex <= 0`) and `Próximo Slide` (`slideIndex >= totalSlides - 1`) in `PreacherRemoteView.tsx:149-158`, plus a compact status badge when `outputControl.blackout` or `outputControl.clearText` is active.
- **Acceptance Criteria & Tests:**
  - Mobile `/remote/operator` shows only one set of prev/next buttons (the footer) alongside swipe/strip.
  - No raw `SONG`/`BIBLE`/`PPTX` enum strings appear in `/remote/operator` `Culto` tab.
  - Existing tests: `slices/remote/ui/__tests__/slide-stage-carousel.test.tsx`, `e2e/a11y.e2e.ts`.

### QW-02: [DONE] Stage Monitor (`/stage`) — Remove Technical Chrome & Surface `freeze` Status
- **Target Screen & Files:**
  - `slices/stage/ui/components/StageView.tsx`
  - `slices/stage/ui/components/StageHeader.tsx`
- **Concrete UI Change:**
  - **REMOVE** the `Cordis Stage Monitor` / `Sincronizado em Tempo Real (Sub-ms)` footer in `StageView.tsx:134-137`.
  - **REMOVE** raw `({mode})` from `SLIDE ATUAL ({mode})` in `StageView.tsx:120` (render `SLIDE ATUAL`).
  - **ADD** `freeze: boolean` prop to `StageHeader.tsx:13-24` and pass `freeze={outputControl.freeze}` from `StageView.tsx:83-93`, rendering `<Badge variant="warning">TELÃO CONGELADO</Badge>` when active.
- **Acceptance Criteria & Tests:**
  - `/stage` renders clean `SLIDE ATUAL` header without raw enum or promotional footer, and displays `TELÃO CONGELADO` whenever `outputControl.freeze === true`.
  - Existing tests: `e2e/a11y.e2e.ts` (verify contrast & headings on `/stage`).

### QW-03: [DONE] Surface Active Stage Indicators in `OperatorTopBar` & Unify `StageControlModal` Tabs
- **Target Screen & Files:**
  - `slices/navigation/ui/components/OperatorTopBar.tsx`
  - `slices/stage/ui/components/StageControlModal.tsx`
- **Concrete UI Change:**
  - **ADD** compact live status pill(s) in `OperatorTopBar.tsx:147-166` (next to `Ferramentas`) whenever `hasRunningTimer || hasActivePastorMessage || hasActiveAlert` is true, clicking directly opens `StageControlModal` on the corresponding tab (`timer` / `stage` / `alerts`).
  - **ADD** a 3-tab `SegmentedControl` (`Palco | Cronômetro | Alertas`) inside `StageControlModal.tsx:33-44` (`ModalHeader` `actions` slot) using a local `activeTab` signal initialized from `initialTab`, so operators can switch between stage message, timer, and alerts without closing the modal.
- **Acceptance Criteria & Tests:**
  - Starting a timer or sending a pastor message/alert makes an indicator visible in `OperatorTopBar` without opening the `Ferramentas` menu.
  - Opening `StageControlModal` allows switching tabs inside the modal.
  - Existing tests: `e2e/operator-console.e2e.ts`, `slices/stage/daemon/__tests__/stage-engine.test.ts`.

### QW-04: [DONE] Add Destructive Confirmations & Async Error Surfacing Across Modals/Workspaces
- **Target Screen & Files:**
  - `apps/ui/src/operator/components/PptxWorkspacePanel.tsx`
  - `slices/pptx/ui/components/PptxDeckModal.tsx`
  - `slices/automation/ui/components/AutomationModal.tsx`
  - `slices/remote/ui/components/RemotePairingModal.tsx`
  - `slices/bible/ui/components/BibleDownloadModal.tsx`
  - `slices/keymap/ui/components/KeymapModal.tsx`
  - `slices/songs/ui/components/SongHistoryModal.tsx`
- **Concrete UI Change:**
  - **ADD** inline error banner/state in `PptxWorkspacePanel.tsx:67-76` (`handleRerender`) and `BibleDownloadModal.tsx:43-61` (`handleInstall` / `handleRemove`) when API requests fail.
  - **ADD** 2-click inline confirmation (or confirmation state) on destructive/disruptive actions:
    - `RemotePairingModal.tsx:115` (`Renovar Token` — disconnects active paired devices)
    - `AutomationModal.tsx:123` (`Excluir Fluxo`) and `157` (`onClear`)
    - `PptxDeckModal.tsx:86` (`Trash2` delete deck)
    - `BibleDownloadModal.tsx:103` (`Trash2` remove translation)
    - `KeymapModal.tsx:59` (`Restaurar Padrões`)
  - **ADD** `<EmptyState title="Nenhuma música registrada na linha do tempo." />` to `SongHistoryModal.tsx:125-138` when `entries.length === 0`.
- **Acceptance Criteria & Tests:**
  - Clicking `Renovar Token`, `Excluir Fluxo`, `Restaurar Padrões`, or delete icons requires explicit confirmation before mutating state.
  - Failed `rerenderPresentation` or `installVersion` surfaces a visible error message instead of failing silently.
  - Existing tests: `e2e/operator-console.e2e.ts`.

### QW-05: [DONE] De-Jargon & Polish Modals (`DiagnosticsModal`, `KeymapModal`, `BibleDownloadModal`, `MonitorConfigModal`, `SpotlightDialog`)
- **Target Screen & Files:**
  - `slices/navigation/ui/components/DiagnosticsModal.tsx`
  - `slices/keymap/ui/components/KeymapModal.tsx`
  - `slices/bible/ui/components/BibleDownloadModal.tsx`
  - `slices/navigation/ui/components/MonitorConfigModal.tsx`
  - `apps/ui/src/operator/components/SpotlightDialog.tsx`
- **Concrete UI Change:**
  - `DiagnosticsModal.tsx`: **ADD** a `Copiar Diagnóstico` button; **REMOVE** raw `state.mode` / `state.version` from primary cards or group under a subtle `Detalhes Técnicos` footer.
  - `KeymapModal.tsx`: **REMOVE** `(keybindings.json)` from title (`line 36`) and hide raw `item.action` column (`lines 78, 86`) in favor of `Descrição`, `Escopo`, `Atalho`.
  - `BibleDownloadModal.tsx:85`: Replace `versículos indexados via SQLite FTS5` with `versículos disponíveis offline`.
  - `MonitorConfigModal.tsx:98-103`: **MOVE** `onCenterOffsets` to update `draft` (consistent with `nudgeCalibration` / `resetCalibration`) so `Aplicar Configurações` is the single save trigger.
  - `SpotlightDialog.tsx:51-55`: Expand `isQuickActionsVisible` to also match `'tela'`, `'limpar'`, `'f1'`, `'f2'`, `'f4'`; **REMOVE** `Cordis Spotlight` decorative footer text (`line 115`).
- **Acceptance Criteria & Tests:**
  - `MonitorConfigModal` `Centralizar` updates the draft offsets and saves on `Aplicar Configurações`.
  - `SpotlightDialog` shows Quick Actions when searching `f1` or `limpar`.

### QW-06: [DONE] Operator Console Polish (`LiveSlideStrip`, `OutputMonitorPanel`, `OutputControlsToolbar`, `OperatorWorkspacePanel`, `LiturgyRoteiroTab`)
- **Target Screen & Files:**
  - `slices/navigation/ui/components/LiveSlideStrip.tsx` & `LiveSlideStripHeader.tsx`
  - `slices/navigation/ui/components/OutputMonitorPanel.tsx` & `OutputControlsToolbar.tsx`
  - `apps/ui/src/operator/components/OperatorWorkspacePanel.tsx` & `PptxWorkspacePanel.tsx`
  - `slices/liturgy/ui/components/LiturgyRoteiroTab.tsx`
  - `slices/songs/ui/components/SongStanzaGrid.tsx`
- **Concrete UI Change:**
  - **MOVE** `LiveSlideStrip` zoom (`+`/`-`) controls from the 32px vertical sidebar (`LiveSlideStrip.tsx:100-124`) into `LiveSlideStripHeader.tsx` as compact `icon-xs` buttons to maximize thumbnail strip width.
  - **ADD** compact `Kbd` keycaps (`F1`, `F2`, `F4`) inside `OutputControlsToolbar.tsx:28-59` buttons.
  - **REMOVE** static `Tema global ativo` text in `OutputMonitorPanel.tsx:149-151` (replace with a compact status dot on the `Tema` button).
  - **ADD** quick-action CTAs (`Buscar Música`, `Abrir Bíblia (F7)`) to the default `EmptyState` in `OperatorWorkspacePanel.tsx:114-119`, and a `+` quick-add button to `LiturgyRoteiroTab.tsx:59-64` header (opening the same creation menu without requiring right-click).
  - **ADD** a `Fundo personalizado` indicator in `SongStanzaGrid.tsx:41` when `song.backgroundId` / background is set, and relabel `PptxWorkspacePanel.tsx:96-107` buttons when `!isLive` (`Foco Anterior` / `Próximo Foco`).
- **Acceptance Criteria & Tests:**
  - `LiveSlideStrip` has no left zoom sidebar; zoom buttons work from `LiveSlideStripHeader`.
  - `OutputControlsToolbar` displays `F1`, `F2`, `F4` keycaps; `e2e/operator-console.e2e.ts` and `e2e/a11y.e2e.ts` pass.

---

## 2. Flow / API Changes (Requires `docs/FLOWS.md` Update)

These changes alter navigation structure, cross-screen behavior, or remote capabilities and must update `docs/FLOWS.md` (and corresponding E2E/unit tests) alongside implementation per `GEMINI.md`.

### FA-01: [DONE] Enable Full Liturgy Projection from `/remote/operator` (`Culto` Tab)
- **Target Screen & Files:**
  - `slices/remote/ui/components/OperatorRemoteSecondaryTabs.tsx`
  - `slices/songs/ui/services/songs-service.ts` / `slices/bible/ui/services/bible-service.ts` (or daemon remote dispatch helper)
  - `docs/FLOWS.md` (§5.3)
- **Concrete Change:**
  - Currently `RemoteLiturgyTabPanel` (`OperatorRemoteSecondaryTabs.tsx:43-59`) disables `Projetar` for `SONG`, `BIBLE`, `PPTX`, and `MEDIA` items.
  - **ADD** client-side resolution (fetching song stanzas / Bible verses / PPTX slides by ID) or a daemon-side `PRESENT_LITURGY_ITEM` handler so `SONG`, `BIBLE`, `PPTX`, and `TEXT` items in the `Culto` tab can be projected directly from mobile `/remote/operator`.
  - **ADD** visible inline helper text if a specific item type (e.g. local `COUNTDOWN` without duration) cannot be projected directly, instead of a desktop-only `title` tooltip.
- **Acceptance Criteria & Tests:**
  - Operator on `/remote/operator` can project `SONG`, `BIBLE`, `PPTX`, and `TEXT` items from the `Culto` tab.
  - Update `docs/FLOWS.md` §5.3 and add unit/E2E coverage.

### FA-02: [DONE - Kept 6 Direct Tabs] Consolidate Left Column Tabs (`6 → 4`) & Remove Redundant `PptxDeckModal` Entry
- **Target Screen & Files:**
  - `slices/liturgy/ui/components/LiturgyColumnTabsBar.tsx`
  - `slices/liturgy/ui/components/LiturgyScheduleTabContent.tsx`
  - `slices/liturgy/ui/hooks/useLeftColumnTabs.ts`
  - `slices/navigation/ui/components/TopBarToolsMenu.tsx`
  - `slices/liturgy/ui/components/LiturgyContextMenu.tsx`
  - `docs/FLOWS.md` (§4)
- **Concrete Change:**
  - **MOVE** `Imagens`, `Vídeos`, and `Áudio` under a single `Mídias` tab in `LiturgyColumnTabsBar.tsx` with a compact filter pill (`Imagens | Vídeos | Áudio`) inside `MediaGridPanel`, reducing top-level tabs from 6 to 4 (`Roteiro | Letras | Mídias | Arquivos`).
  - **REMOVE** `onAddMediaTab` / `onAddFileTab` tab-switching items from `LiturgyContextMenu` (`LiturgyScheduleColumn.tsx:133-138`) and remove duplicate `Apresentações (PPTX / PDF)` from `TopBarToolsMenu.tsx:108-112` (routing PPTX management through the `Arquivos` tab).
- **Acceptance Criteria & Tests:**
  - Left column renders 4 tabs (`Roteiro | Letras | Mídias | Arquivos`); `Mídias` switches cleanly between `Imagens`, `Vídeos`, and `Áudio`.
  - Update `docs/FLOWS.md` §4.1–4.2 and `e2e/operator-console.e2e.ts`.

### FA-03: [DONE - Removed `clearBg` from Mobile, Added Duration Selector] Align `OperatorRemoteControlTab` Output Controls with Desktop & `Alertas` Live Status
- **Target Screen & Files:**
  - `slices/remote/ui/components/OperatorRemoteControlTab.tsx`
  - `slices/remote/ui/components/OperatorRemoteSecondaryTabs.tsx`
  - `slices/navigation/ui/components/OutputControlsToolbar.tsx`
  - `docs/FLOWS.md` (§1.3, §5.3)
- **Concrete Change:**
  - Decide whether `Limpar Fundo` (`clearBg`) belongs in both desktop `OutputControlsToolbar` and mobile `OperatorRemoteControlTab`, or should be removed from mobile.
  - **ADD** live `stageState.activeAlert` status banner + duration selector (`10s | 15s | 30s | Manual`) to the `Alertas` tab in `OperatorRemoteSecondaryTabs.tsx:114-126`.
- **Acceptance Criteria & Tests:**
  - Desktop and mobile operator consoles expose consistent output controls (`OutputControlMask`).

---

## 3. Conflicts with `docs/BUSINESS_RULES.md` & Open Decisions

1. **Spotlight `"Projetar"` vs. Workspace Isolation (`BR-OPS-01`):**
   - `docs/BUSINESS_RULES.md` §2 (`BR-OPS-01`) explicitly marks an `[AUDIT GAP]`: `SpotlightDialog` labels say `"Projetar"`, but selecting a result only loads it into the Workspace (`useSpotlightController.ts:80-101`).
   - **Decision Required:** Should `SpotlightDialog` keep `BR-OPS-01` workspace-first behavior (and change its label/hint to `"Abrir no Workspace"`), or project immediately on `Enter`?
2. **`Limpar Fundo` (`clearBg`) Parity (`BR-FSM-05`):**
   - `BR-FSM-05` supports `clearBg` in `ProjectorScreen.tsx`, and mobile `OperatorRemoteControlTab.tsx:95-102` exposes `Limpar Fundo`, whereas desktop `OutputControlsToolbar.tsx` intentionally keeps only 3 buttons (`Blackout`, `Ocultar Letra`, `Congelar`).
   - **Decision Required:** Keep desktop `OutputControlsToolbar` at 3 buttons and remove `Limpar Fundo` from mobile, or add `Limpar Fundo` to desktop?
3. **Unifying `QuickTextModal` vs. `LiturgyNoteModal` (`BR-LIT-01`):**
   - `BR-LIT-01` defines both flows (`QuickTextModal` with `addToLiturgy` flag vs. `LiturgyNoteModal` for `TEXT` items).
   - **Decision Required:** Keep both entry points with clearer copy (*"Aviso Rápido no Telão"* vs. *"Anotação no Roteiro"*), or merge into a single modal with *"Projetar Agora"* / *"Salvar no Roteiro"* actions?
4. **Left Column `6 → 4` Tab Consolidation (`FA-02`):**
   - Consolidating `Imagens | Vídeos | Áudio` into `Mídias` adds 1 click to switch media type in exchange for cleaner 4-tab hierarchy and `Roteiro` prominence.
   - **Decision Required:** Confirm if operators prefer 4 tabs (`Roteiro | Letras | Mídias | Arquivos`) or keeping 6 direct tabs (`Imagens`, `Vídeos`, `Áudio` 1 click away).
