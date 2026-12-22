---
name: lumen-domain
description: "Dicionário de domínio, mapeamento espacial de telas e componentes, linguagem ubíqua e arquitetura do LumenLite (port isomórfico/moderno do Holyrics)."
---

# Skill: Domínio, Arquitetura e Mapeamento Espacial do LumenLite

Esta skill documenta o modelo mental, a linguagem ubíqua, a disposição espacial física/visual e a topologia de código do **LumenLite** — a plataforma moderna e de alta fidelidade para projeção litúrgica em igrejas (port evolutivo do Holyrics original).

Qualquer agente ou desenvolvedor atuando no LumenLite deve utilizar esta skill como fonte canônica de termos, layout de interface e mapeamento de componentes.

---

## 1. Visão Geral do Sistema e Filosofia de Operação

O LumenLite foi projetado especificamente para a **cabine multimídia de igreja**, onde o operador trabalha sob alta pressão e ambientes de baixa luminosidade.

### Princípios Operacionais Fundamentais:
1. **Design System "Slate Pro Studio Refined":**
   - Hierarquia de superfícies por luminosidade contínua em tons neutros (`zinc-950`, `zinc-900`, `zinc-800/80`) com eliminação de caixas redundantes.
   - Tipografia limpa sem poluição visual: estrofes minimalistas em `SongStanzaGrid` sem numeração (`00`, `01`) nem contagem de estrofes, e destaque por fundo cinza semitransparente (`bg-zinc-500/15`).
   - Semântica clara de estado: borda verde esmeralda (`border-live/60` via `Card variant="positive"`, sem ícone `<LiveIndicator />` redundante) sinaliza exclusivamente "Ao Vivo no Telão" e o destaque branco de alto contraste (`accent` `#F4F4F5` / `#FFFFFF`) sinaliza seleção/foco de Workspace e seleção múltipla (Marquee).
   - **Exclusividade de Stream Principal (`FEAT-009`, `BUG-023`):** apenas **um stream visual principal** ocupa a projeção ao mesmo tempo (Vídeo em tela cheia, Imagem, Letra, Bíblia, Slides ou Contagem Regressiva). Apenas **Áudio** reproduz em segundo plano junto com letras/slides/Bíblia (e pausa automaticamente ao projetar vídeo com som em tela cheia).
2. **Determinismo e Tolerância a Falhas:**
   - O núcleo do sistema (`@lumen/core`) opera como uma Máquina de Estados Finita (FSM) imutável e determinística.
   - **Controles de Saída (`outputControl` via `OutputControlsToolbar`):** acessíveis instantaneamente abaixo do preview 16:9 no painel direito (`Blackout`, `Ocultar Letra`, `Congelar`).
3. **Multi-Display Nativo e Desacoplado:**
   - A interface do operador não projeta diretamente na sua janela: envia estado via WebSocket para renderizadores dedicados (`/projector`, `/stage`, `/broadcast`, `/remote/operator`, `/remote/preacher`), incluindo calibração física (`offsetX/Y`, `scaleX/Y`), Tema Global e status ao vivo.

---

## 2. Mapeamento Espacial da Interface do Operador (Console Central)

A interface principal do operador (`OperatorView.tsx`) é organizada em 3 colunas redimensionáveis da esquerda para a direita: **Preparar ➔ Operar ➔ Monitorar & Controlar**.

```
+----------------------------------------------------------------------------------------------------------+
| [TOP BAR] LumenLite | Título Editável + Menu Roteiro | Buscar Global (Spotlight) | Ferramentas + Status  |
+----------------------------------------------------------------------------------------------------------+
| [COLUNA 1 - ESQUERDA]        | [COLUNA 2 - CENTRO / WORKSPACE]   | [COLUNA 3 - DIREITA]                  |
| Abas em pílula única (6):    | Preview & Operação Ativa:         | [Superior] Monitor de Saída           |
|  Roteiro | Letras | Imagens  | - Letras minimalistas (sem 00/01) | - Header: X Monitor(es) + Abrir Telão |
|  Vídeos  | Áudio  | Arquivos | - Bíblia Sagrada (Simple / Dual)  | - Preview 16:9 proporcional ao telão  |
|------------------------------| - Slides PPTX / PDF (Miniaturas)  | - OutputControlsToolbar (Blackout /   |
| - Pastas isoladas em disco:  | - Edição inline minimalista       |   Ocultar Letra / Congelar)           |
|   images/, videos/, audios/, |                                   |---------------------------------------|
|   files/                     | Navegação por teclado / mouse:    | [Inferior] Player Unificado A/V       |
| - Seleção Marquee + lote     | Clique foca | Duplo clique/Enter  | - Áudio ambiente com waveform real +  |
| - Menu contexto rico no SO   | projeta ao vivo                   |   controle remoto de Vídeo em SCREEN  |
| - Drag & Drop para o Roteiro |                                   | [Rodapé] Botão Tema (Tema Global)     |
+----------------------------------------------------------------------------------------------------------+
| [DOCK INFERIOR] LiveSlideStrip (recolhida em EMPTY | 16:9 ao vivo | zoom -/+ | Anterior/Próximo | ESC)  |
+----------------------------------------------------------------------------------------------------------+
```

### Detalhamento das Regiões:

1. **Topo (`OperatorTopBar`):**
   - Título do evento editável inline e menu de criação/importação/exportação do roteiro.
   - Busca global centralizada (`SpotlightDialog` via `Cmd+K` / `Ctrl+K`) e botão fixo **`Bíblia (F7)`** abrindo `BibleWorkspacePanel` diretamente no Workspace central.
   - Indicador discreto de conexão com o daemon e menu `Ferramentas`:
     - Sub-itens diretos com indicadores ativos ao vivo para **Palco (Recado)**, **Cronômetros** e **Alertas Lower Third** (`StageControlModal` em 3 abas), além de PowerPoint/PDF, Controle Remoto (QR Code), Atalhos, Versões Bíblicas, Automação e Diagnóstico.

2. **Coluna 1 / Esquerda (`LiturgyScheduleColumn`):**
   - **Roteiro:** ordem litúrgica sequencial gerenciada via Drag & Drop e menu de contexto (sem botão `Adicionar` no cabeçalho — `FEAT-015`), aceitando inserção unitária ou em lote (`application/lumen-items`) e arquivos arrastados do SO.
   - **Letras:** barra única padronizada com busca de músicas/versículos bíblicos, botão ícone de `Histórico` e botão `Importar` (`FEAT-016`).
   - **Imagens / Vídeos / Áudio (`MediaGridPanel`) & Arquivos (`PptxFilesPanel`):**
     - Armazenamento isolado por categoria em disco (`assets/media/images/`, `videos/`, `audios/`, `files/` — `FEAT-008`) com migração automática de arquivos legados da raiz na inicialização.
     - Grade de mídias virtualizada com `@tanstack/react-virtual` (`FEAT-005`) e padrão recomendado H.264 YUV 4:2:0 720p @ 24–30fps.
     - Seleção múltipla por arraste (Marquee rubber-band), `Ctrl+Clique` e `Shift+Clique`, drag em lote para pastas/Roteiro e exclusão em lote (`FEAT-006`).
     - Menu de contexto rico no espaço vazio (`Nova Pasta`, `Abrir Pasta Local no Explorador do SO`, `Importar Arquivos`, `Reescanear Diretório`) e nos arquivos (`Abrir Local do Arquivo no Explorador do SO` — `FEAT-007`).

3. **Coluna Central / Workspace (`SongStanzaGrid`, `BibleVerseGrid`, `SlidePreviewCard`):**
   - Visualização limpa do item selecionado no workspace sem numeração `00`/`01` ou contagem de estrofes, botão ghost minimalista `Editar` e destaque com fundo cinza semitransparente (`FEAT-014`).
   - Suporte a projeção bíblica simples e Dual Version lado a lado, e miniaturas 16:9 de slides PPTX/PDF (sem Notas do Orador — `FEAT-018`).

4. **Coluna Direita (`OutputMonitorPanel`):**
   - **Header simplificado (`FEAT-010`):** botão discreto exibindo a contagem real de monitores detectados (`1 Monitor` / `2 Monitores`), que abre o `MonitorConfigModal` (seleção de monitor, resolução, fonte, escala e calibração física `offsetX/Y`, `scaleX/Y` sincronizada via WebSocket).
   - **Preview 16:9 fiel (`ProjectorScreen`):** espelha a saída HDMI incluindo tema global, calibração e contagem regressiva ao vivo (`CountdownOverlayDisplay` + alvo `HH:mm`).
   - **Controles de Saída (`OutputControlsToolbar` — `FEAT-011`, `FEAT-017`):** posicionados à esquerda abaixo do preview (`Blackout`, `Ocultar Letra`, `Congelar`).
   - **Player Unificado de Áudio & Vídeo (`UnifiedMediaPlayerPanel` — `FEAT-009`, `FEAT-012`, `BUG-023`):** barra interativa com forma de onda progressiva (`WaveformProgressBar`), busca temporal, mute/volume/loop e equalizador 3 bandas, alternando entre trilha de áudio ambiente e controle remoto do vídeo em projeção `MEDIA`.
   - **Rodapé (`FEAT-013`):** botão `Tema` abrindo `ProjectionThemeModal` para definir fundo padrão global, fundo específico para Bíblia e tipografia padrão.

5. **Telas Secundárias (`/projector`, `/stage`, `/broadcast`, `/remote/*`):**
   - **Projetor (`/projector` - `ProjectorView`):** saída em tela cheia sem bordas, com aplicação de Tema Global, calibração física e transição de vídeo/cronômetro ao vivo.
   - **Palco (`/stage` - `StageView`):** exibe slide atual, próximo slide em destaque, relógio, cronômetro sincronizado (inclusive tempo negativo quando estourado) e recado ao púlpito (sem Notas do Orador).
   - **Controles Remotos (`/remote/operator` e `/remote/preacher`):** ambas as interfaces móveis compartilham o mesmo padrão visual com preview 16:9 ao vivo, carrossel horizontal de slides, busca bíblica e controles táteis de avanço/recuo (`FEAT-018`).

---

## 3. Mapeamento de Arquivos e Componentes React / Slices

| Região Espacial | Componente Principal | Caminho Canônico do Arquivo | Fatia / Slice |
|---|---|---|---|
| **Topo** | `OperatorTopBar` | `new-holyrics/slices/navigation/ui/components/OperatorTopBar.tsx` | `navigation` |
| **Topo (Busca)** | `SpotlightDialog` | `new-holyrics/apps/ui/src/operator/components/SpotlightDialog.tsx` | `operator / core` |
| **Coluna 1 (Roteiro/Navegador)** | `LiturgyScheduleColumn` | `new-holyrics/slices/liturgy/ui/components/LiturgyScheduleColumn.tsx` | `liturgy` |
| **Coluna 1 (Mídias)** | `MediaGridPanel` | `new-holyrics/slices/media/ui/components/MediaGridPanel.tsx` | `media` |
| **Coluna 1 (Arquivos PPTX/PDF)** | `PptxFilesPanel` | `new-holyrics/slices/pptx/ui/components/PptxFilesPanel.tsx` | `pptx` |
| **Coluna Central (Músicas)** | `SongStanzaGrid` | `new-holyrics/slices/songs/ui/components/SongStanzaGrid.tsx` | `songs` |
| **Coluna Central (Bíblia)** | `BibleVerseGrid` | `new-holyrics/slices/bible/ui/components/BibleVerseGrid.tsx` | `bible` |
| **Coluna Direita (Monitor)** | `OutputMonitorPanel` | `new-holyrics/slices/navigation/ui/components/OutputMonitorPanel.tsx` | `navigation` |
| **Coluna Direita (Controles)** | `OutputControlsToolbar` | `new-holyrics/slices/navigation/ui/components/OutputControlsToolbar.tsx` | `navigation` |
| **Coluna Direita (Player A/V)** | `UnifiedMediaPlayerPanel` | `new-holyrics/slices/media/ui/components/UnifiedMediaPlayerPanel.tsx` | `media` |
| **Rodapé (Faixa Ao Vivo)** | `LiveSlideStrip` | `new-holyrics/slices/navigation/ui/components/LiveSlideStrip.tsx` | `navigation` |
| **Janela do Telão** | `ProjectorView` / `ProjectorScreen` | `new-holyrics/slices/navigation/ui/components/ProjectorScreen.tsx` | `navigation` |
| **Janela de Palco (Stage)** | `StageView` | `new-holyrics/slices/stage/ui/components/StageView.tsx` | `stage` |
| **Console Orquestrador** | `OperatorView` | `new-holyrics/apps/ui/src/operator/OperatorView.tsx` | `apps/ui` |

### Modais e Ferramentas Auxiliares:
- `MonitorConfigModal`: `new-holyrics/slices/navigation/ui/components/MonitorConfigModal.tsx` (Seleção de monitores, resolução, fonte, escala e calibração física `offsetX/Y`, `scaleX/Y`)
- `ProjectionThemeModal`: `new-holyrics/slices/navigation/ui/components/ProjectionThemeModal.tsx` (Tema Global padrão, fundo bíblico e tipografia padrão)
- `StageControlModal`: `new-holyrics/slices/stage/ui/components/StageControlModal.tsx` (3 abas: `Palco`, `Cronômetros`, `Alertas`)
- `SlidePreviewCard`: `new-holyrics/slices/navigation/ui/components/SlidePreviewCard.tsx` (Card canônico 16:9 sem notas do orador)
- `DiagnosticsModal`: `new-holyrics/slices/navigation/ui/components/DiagnosticsModal.tsx`
- `SongImporterModal`: `new-holyrics/slices/songs/ui/components/SongImporterModal.tsx`
- `SongHistoryModal`: `new-holyrics/slices/songs/ui/components/SongHistoryModal.tsx`
- `BibleStudioModal`: `new-holyrics/slices/bible/ui/components/BibleStudioModal.tsx` (Diálogo amplo Slate Pro Studio aberto via `F7`: busca inteligente com desambiguação `Jó`/`João`, Busca Rápida 3 passos `Ctrl+B`, navegador 3 cliques e seleção contígua `X–Y` para o Roteiro)
- `BibleDownloadModal`: `new-holyrics/slices/bible/ui/components/BibleDownloadModal.tsx`
- `AutomationModal`: `new-holyrics/slices/automation/ui/components/AutomationModal.tsx`
- `KeymapModal`: `new-holyrics/slices/keymap/ui/components/KeymapModal.tsx`
- `RemotePairingModal`: `new-holyrics/slices/remote/ui/components/RemotePairingModal.tsx`

---

## 4. Dicionário de Linguagem Ubíqua

Termos oficiais que devem ser respeitados rigorosamente em todo o código, documentação e interfaces:

| Termo do Domínio | O que Significa na Cabine | Conceito Técnico no LumenLite |
|---|---|---|
| **Workspace (Área de Preparo)** | Onde o operador busca, inspeciona e seleciona estrofes, versículos ou slides antes de projetar ao público. | Estado local do controlador (`workspaceItem`, `workspaceFocusedIndex`). Não altera o telão HDMI. |
| **Live (Ao Vivo)** | O conteúdo que está sendo exibido fisicamente no telão e no retorno de palco no exato instante. | Estado emitido pela FSM (`ScreenState.mode`, `ScreenState.foreground`, `ScreenState.background`). |
| **Exclusividade de Stream Principal** | Regra em que apenas uma fonte visual principal ocupa o telão por vez; somente o Áudio pode tocar em segundo plano junto a letras/Bíblia/slides. | Vídeos com áudio em `mode === 'MEDIA'` pausam trilhas de áudio ambiente; retornar de `MEDIA` restaura `worshipBackground`. |
| **Fundo de Louvor (Worship Background)** | Vídeo em loop contínuo (H.264) ou imagem estática exibida atrás de letras, Bíblia e cronômetro. | `ScreenState.worshipBackground` e `ScreenState.background` (`type: 'color' \| 'image' \| 'video'`). |
| **Mídia em Tela Cheia** | Vídeo com áudio ou imagem exibidos em 100% do telão sem texto sobreposto. | Modo `MEDIA` com controle remoto sincronizado via WebSocket (`MEDIA_PLAYBACK_COMMAND` / `MEDIA_PLAYBACK_STATUS`). |
| **Tema Global da Projeção** | Fundo padrão global (biblioteca isolada `backgrounds/worship/`), fundo específico da Bíblia (`backgrounds/bible/`) e tipografia padrão. | `GlobalThemeConfig` persistido em `theme-settings.json` (`ProjectionThemeModal`). |
| **Controles de Saída** | Ações imediatas de interrupção visual do telão (`Blackout`, `Ocultar Letra`, `Congelar`). | Comandos `TOGGLE_OUTPUT_CONTROL` / `SET_OUTPUT_CONTROL` / `CLEAR_OUTPUT_CONTROL` operando `ScreenState.outputControl` (`OutputControlsToolbar.tsx`). Termo legado "Pânico" foi abolido. |
| **Roteiro Litúrgico** | A sequência programada de atos, músicas, leituras e mídias da celebração. | Estrutura validada por `liturgy-schema.ts` em `LiturgyRepository`. |

---

## 5. Modos da Máquina de Estados Finita (`MasterMode`)

O estado visual da projeção é governado por `MasterMode` e `OutputControlMask` em `@lumen/core`:

- **Modos principais (`MasterMode`):**
  1. `EMPTY`: Nenhuma mídia/texto principal em exibição; exibe apenas o fundo configurado (`worshipBackground` ou Tema Global).
  2. `SONG`: Letras de músicas divididas em capa e estrofes.
  3. `BIBLE`: Versículos bíblicos simples ou em Tela Dividida Dual Version.
  4. `PPTX`: Apresentações `.pptx` e `.pdf` renderizadas em lâminas.
  5. `MEDIA`: Imagem ou vídeo exibido em tela cheia sem sobreposição de texto.
  6. `COUNTDOWN`: Contagem regressiva animada ao vivo (duração fixa ou até horário-alvo `HH:mm`) sobre o fundo ativo.
- **Máscaras de Controle de Saída (`OutputControlMask`):**
  - `blackout`: Tela preta total sobre qualquer modo ativo.
  - `clearText`: Oculta o texto mantendo o fundo de louvor ativo.
  - `clearBg`: Oculta temporariamente o background mantendo o texto.
  - `freeze`: Congela o frame visual atual exibido no telão.

---

## 6. Protocolo Obrigatório de Auto-Atualização

> **REGRA MANDATÓRIA DE ENGENHARIA:**
> Qualquer agente autônomo ou desenvolvedor que realizar:
> 1. Criação, renomeação ou remoção de componentes de alto nível (telas, modais, painéis de coluna);
> 2. Alteração de rotas (`apps/daemon/src/api/routes/*` ou rotas de UI);
> 3. Modificação nos estados da FSM (`MasterMode`, `ScreenState`, `ActionCommand`);
> 4. Criação de novas fatias verticais (`slices/*`);
>
> **DEVE OBRIGATORIAMENTE:**
> - Atualizar este arquivo (`.agents/skills/lumen-domain/SKILL.md`) mantendo a terminologia e arquitetura sincronizadas com o código.
