---
name: cordis-domain
description: "Dicionário de domínio, mapeamento espacial de telas e componentes, linguagem ubíqua e arquitetura do Cordis (port do Holyrics)."
---

# Domínio e Arquitetura do Cordis

Documentação canônica de modelo mental, linguagem ubíqua, disposição física/visual e topologia de código do Cordis.

---

## 1. Filosofia de Operação
1. **Exclusividade de Stream Principal:** Apenas um stream visual ocupa o telão por vez (Vídeo em tela cheia, Imagem, Letra, Bíblia, Slides ou Contagem). Áudio pode tocar em segundo plano com letras/Bíblia/slides e pausa ao projetar vídeo com som.
2. **Determinismo:** O núcleo (`@cordis/core`) é uma Máquina de Estados Finita (FSM) imutável. Controles imediatos (`Blackout`, `Ocultar Letra`, `Congelar`) operam sobre `outputControl`.
3. **Multi-Display Desacoplado:** O operador não projeta diretamente da janela de controle. O estado viaja via WebSocket para renderizadores independentes (`/projector`, `/stage`, `/broadcast`, `/remote/*`).

---

## 2. Mapeamento Espacial do Console do Operador (`OperatorView.tsx`)

Organizado em 3 colunas da esquerda para a direita: **Preparar ➔ Operar ➔ Monitorar & Controlar**.

- **Topo (`OperatorTopBar`):** Título do culto inline, menu de roteiro, busca global (`Cmd+K`), contador de monitores conectados (`ghost`), pílulas ativas de status (`Cronômetro`, `Recado`, `Alerta` em `ghost`) e menu `Ferramentas` (Bíblia, Palco, Cronômetros, Alertas, Controle Remoto, Versões Bíblicas, etc.).
- **Coluna 1 - Preparar (`LiturgyScheduleColumn`):**
  - **Roteiro:** Ordem litúrgica sequencial com Drag & Drop e menu de contexto.
  - **Letras:** Busca de músicas e versículos, histórico e importação.
  - **Mídias (`MediaGridPanel`) & Arquivos (`PptxFilesPanel`):** Pastas isoladas em disco (`images/`, `videos/`, `audios/`, `files/`), seleção Marquee, arrasto em lote.
- **Coluna 2 - Workspace Central (`SongStanzaGrid`, `BibleVerseGrid`, `SlidePreviewCard`):** Área de inspeção ativa sem projetar. Clique foca/seleciona; Duplo clique ou Enter projeta ao vivo.
- **Coluna 3 - Monitorar & Controlar (`OutputMonitorPanel`):**
  - **Monitor de Saída:** Preview 16:9 proporcional ao telão com relógio decorrido e atalho de abertura em janela externa.
  - **Controles de Saída (`OutputControlsToolbar`):** `Blackout`, `Ocultar Letra`, `Congelar`.
  - **Player Unificado A/V (`UnifiedMediaPlayerPanel`):** Waveform progressiva, controle de áudio ambiente e controle remoto de vídeo em projeção.
  - **Rodapé:** Botão `Tema` (Tema Global da projeção).
- **Dock Inferior (`LiveSlideStrip`):** Tira horizontal de miniaturas do que está ao vivo no telão.

---

## 3. Mapeamento de Componentes Canônicos

| Região / Função | Componente Principal | Caminho Canônico |
|---|---|---|
| Topo | `OperatorTopBar` | `slices/navigation/ui/components/topbar/OperatorTopBar.tsx` |
| Busca Global | `SpotlightDialog` | `apps/ui/src/operator/components/SpotlightDialog.tsx` |
| Coluna 1 (Roteiro) | `LiturgyScheduleColumn` | `slices/liturgy/ui/components/schedule/LiturgyScheduleColumn.tsx` |
| Coluna 1 (Mídias) | `MediaGridPanel` | `slices/media/ui/components/grid/MediaGridPanel.tsx` |
| Coluna 1 (PPTX/PDF) | `PptxFilesPanel` | `slices/pptx/ui/components/files/PptxFilesPanel.tsx` |
| Workspace (Músicas) | `SongStanzaGrid` | `slices/songs/ui/components/editor/SongStanzaGrid.tsx` |
| Workspace (Bíblia) | `BibleVerseGrid` | `slices/bible/ui/components/navigator/BibleVerseGrid.tsx` |
| Workspace (Bíblia Studio F7) | `BibleStudioModal` | `slices/bible/ui/components/studio/BibleStudioModal.tsx` |
| Coluna 3 (Painel Monitor) | `OutputMonitorPanel` | `slices/navigation/ui/components/live-strip/OutputMonitorPanel.tsx` |
| Coluna 3 (Controles) | `OutputControlsToolbar` | `slices/navigation/ui/components/live-strip/OutputControlsToolbar.tsx` |
| Coluna 3 (Player A/V) | `UnifiedMediaPlayerPanel` | `slices/media/ui/components/player/UnifiedMediaPlayerPanel.tsx` |
| Dock Inferior | `LiveSlideStrip` | `slices/navigation/ui/components/live-strip/LiveSlideStrip.tsx` |
| Telão HDMI | `ProjectorScreen` | `slices/navigation/ui/components/projector/ProjectorScreen.tsx` |
| Tela de Retorno Palco | `StageView` | `slices/stage/ui/components/shell/StageView.tsx` |
| Console Orquestrador | `OperatorView` | `apps/ui/src/operator/OperatorView.tsx` |

---

## 4. Dicionário de Linguagem Ubíqua

| Termo do Domínio | Significado na Cabine | Conceito Técnico no Cordis |
|---|---|---|
| **Workspace (Preparo)** | Operador inspeciona estrofes, versículos ou slides antes de projetar. | Estado local do controller (`workspaceItem`, `workspaceFocusedIndex`). Não altera o telão. |
| **Live (Ao Vivo)** | Conteúdo projetado no telão e retorno de palco no instante atual. | Estado emitido pela FSM (`ScreenState.mode`, `foreground`, `background`). |
| **Fundo de Louvor** | Vídeo em loop contínuo ou imagem estática atrás de letras/Bíblia/cronômetro. | `ScreenState.worshipBackground` e `ScreenState.background`. |
| **Mídia em Tela Cheia** | Vídeo ou imagem exibidos em 100% do telão sem sobreposição de texto. | Modo `MEDIA` com controle via `MEDIA_PLAYBACK_COMMAND`. |
| **Tema Global** | Fundo padrão global, fundo da Bíblia e tipografia padrão da projeção. | `GlobalThemeConfig` em `theme-settings.json`. |
| **Controles de Saída** | Interrupção imediata do telão (`Blackout`, `Ocultar Letra`, `Congelar`). | Comandos `TOGGLE_OUTPUT_CONTROL` operando `ScreenState.outputControl`. |
| **Roteiro Litúrgico** | Sequência programada de atos, músicas, leituras e mídias do culto. | Validado por `liturgy-schema.ts` em `LiturgyRepository`. |

---

## 5. Modos da FSM (`MasterMode` & `OutputControlMask`)

- **`MasterMode`:**
  1. `EMPTY`: Nenhuma mídia/texto; exibe fundo ativo (`worshipBackground` ou Tema Global).
  2. `SONG`: Letras de músicas divididas em capa e estrofes.
  3. `BIBLE`: Versículos bíblicos simples ou Tela Dividida Dual Version.
  4. `PPTX`: Apresentações `.pptx` e `.pdf` renderizadas em lâminas.
  5. `MEDIA`: Imagem ou vídeo em tela cheia sem sobreposição.
  6. `COUNTDOWN`: Contagem regressiva animada ao vivo sobre o fundo ativo.
- **`OutputControlMask`:**
  - `blackout`: Tela preta total sobre qualquer modo ativo.
  - `clearText`: Oculta o texto mantendo o fundo ativo.
  - `clearBg`: Oculta temporariamente o background mantendo o texto.
  - `freeze`: Congela o frame visual atual exibido no telão.
