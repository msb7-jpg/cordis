# Plano — Sistema de Animações Encapsuladas (`motion/react`)

> Spec arquitetural para introduzir animações e transições no Cordis usando o pacote oficial **`motion`** (`motion/react`), com zero classes de animação espalhadas pelos slices.

## 1. Objetivos & Princípios
- **Biblioteca não-deprecated:** usar exclusivamente `motion` (`motion/react`) — nunca `framer-motion`.
- **Encapsulamento total:** toda lógica de animação (`m`, `AnimatePresence`, `LazyMotion`, `MotionConfig`, `layoutId`, curvas e springs) reside exclusivamente em `apps/ui/src/components/ui/**`. Slices e views consomem apenas componentes e primitivas agnósticas de domínio.
- **Personalidade Slate Pro Studio:** resposta rápida, firme e calma para cabines A/V escuras:
  - Durações curtas: `110ms` (micro), `160ms` (fast), `220ms` (base), `320ms` (ambient/crossfade).
  - Easing canônico: `[0.22, 1, 0.36, 1]`.
  - Spring tátil e amortecido: `{ type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }`.
  - Propriedades GPU-composited (`transform`, `opacity`), evitando `transition-all` (especialmente no telão `/projector`, protegido por teste).
- **Acessibilidade e Performance:**
  - `<MotionConfig reducedMotion="user">` na raiz de `apps/ui` e `apps/broadcast`.
  - `<LazyMotion features={domMax}>` para suportar `AnimatePresence`, `layoutId` e `height: auto`.
  - Compatibilidade com `@preact/signals-react`: signals gerenciam apenas estado lógico; valores contínuos ficam dentro do `motion`.
  - Testes unitários em `happy-dom` usam `setSkipAnimations(true)` (exportado por `MotionProvider.tsx`), envolvem a árvore com `<MotionProvider>` e expõem `getComputedStyle` no `happy-dom-harness.ts` para manter desmontagens síncronas determinísticas (com `restoreGlobals` protegido em `finally` aninhado).

## 2. Fases de Entrega

### Fase 1 — Fundação & Primitivas Core (Tier 1)
- `apps/ui/src/components/ui/motion/tokens.ts`: durações, curvas, springs e presets tipados.
- `apps/ui/src/components/ui/motion/MotionProvider.tsx`: wrapper raiz com `MotionConfig` + `LazyMotion`.
- `apps/ui/src/components/ui/motion/presence-primitives.tsx`:
  - `PresencePanel`: crossfade + micro-offset direcional (`y`/`x`/`none`) para troca de abas e conteúdo keyed (`mode="enter-only"` recomendado para abas e painéis interativos rápidos, evitando o vazio do `mode="wait"`).
  - `CollapsibleRegion`: expansão/colapso suave de altura + opacidade.
  - `OverlayPresence` / `RetainedOverlay`: entrada/saída de overlays e banners com slide direcional (`top` | `bottom` | `center` | `none`); `RetainedOverlay` delega retenção do snapshot ao próprio `AnimatePresence` (sem `useRef` durante render).
- Atualizar `apps/ui/src/main.tsx` e `apps/broadcast/src/main.tsx` para envolver com `<MotionProvider>`.
- Integrar motion diretamente nas primitivas existentes:
  - `Modal` (`AnimatePresence`, backdrop fade, dialog scale/fade; `align="top"` com slide vertical para Spotlight).
  - `SegmentedControl` / `SegmentedControlItem` (indicador deslizante com `layoutId` encapsulado via Context + `useId()`).
  - `Switch` (thumb com spring físico).
  - `TooltipBubble` + `TooltipLayer` (fade + micro-offset direcional).
  - `PopoverMenu` + `ContextMenu` (reveal sutil `opacity` + `scale` e suporte opcional `isOpen` para saída animada; atualizar callers da TopBar para saída suave).

### Fase 2 — Fluxos do Operador & Mídia (Tier 2)
- `LiturgyScheduleTabContent`: `PresencePanel` na troca entre as 6 abas (`Roteiro | Letras | Imagens | Vídeos | Áudio | Arquivos`).
- `OperatorWorkspacePanel`: `PresencePanel` ao alternar entre `PPTX`, `TEXT`, `BIBLE`, `SONG` e estado vazio.
- `LiveSlideStrip` & `LiveSlideThumbCard`: `CollapsibleRegion` na faixa de miniaturas ao minimizar/recolher e transição limpa no card ativo.
- `PlayerEqualizerDrawer`: `CollapsibleRegion` no equalizador de 3 bandas.
- `PreviewAmbientGlow`: crossfade puro em `opacity` (sem `transition-all`).

### Fase 3 — Palco, Lower Third & Telão (Tier 3)
- `LowerThirdOverlay` (`/projector` e `/broadcast`): `OverlayPresence` com slide vertical conforme `alert.position` (`top` | `bottom`).
- `StageView` (`/stage`): `CollapsibleRegion` / `OverlayPresence` no banner `pastorMessage` e `PresencePanel` (crossfade puro) no slide atual/próximo.
- `ProjectorScreen` & `ForegroundTextDisplay` (`/projector`): crossfade curto apenas em `opacity` (zero `transition-all`) ao trocar texto/slide e ao alternar blackout/clearText.

### Fase 4 — Estabilidade de Altura dos Modais, Guardas Mecânicas & Docs
- `Modal` (`apps/ui/src/components/ui/modal.tsx`): variante `height="fixed-md"` (`h-[min(36rem,85vh)]`) somada a `fixed-lg` (`h-[80vh]`) e `fixed-xl` (`h-[90vh]`).
- Alturas fixadas e transições `mode="enter-only"` nos modais com abas/listas assíncronas: `StageControlModal` (`fixed-md`), `TrashModal` (`fixed-md`), `RemotePairingModal` (`fixed-lg` + `Skeleton` no carregamento), `SongHistoryModal` (`fixed-lg`), `BibleDownloadModal` (`fixed-lg` + `CollapsibleRegion` em erros), `CliAccessModal` (`fixed-lg`), `MonitorConfigModal` (`fixed-lg`), `ProjectionThemeModal` (`fixed-lg`), `MediaPreviewModal` (`fixed-lg`), `SongImporterModal` (`fixed-xl`).
- `StageTabPanel` e `AlertsTabPanel`: seletores migrados para `SegmentedControl` (pill `layoutId`) e banners ativos envolvidos em `CollapsibleRegion`. `TimerModeInput` reserva a linha de `hint` (`\u00A0`) para evitar salto vertical.
- `eslint.config.js`: adicionar `framer-motion`, `motion` e `motion/react` em `no-restricted-imports` para UI modules fora de `apps/ui/src/components/ui/**`.
- `AGENTS.md` e `docs/DESIGN.md`: documentar o contrato completo de Motion, `mode="enter-only"`, `SegmentedControl`, estabilidade de altura de modais e regras de teste.
- Rodar `make check` (`tsc`, `biome`, `eslint`, `fallow`, `bun test`) e `make build` (`@cordis/ui` + `@cordis/broadcast`).
