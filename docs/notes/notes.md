# Notas e Pendências do Cordis

## Concluídos (Round 7)

- [x] **Papel de parede dedicado (F3)** (`theme.wallpaper`, camada dedicada sem armadilha de fundo global, botão no menu de contexto de imagem **"Definir como Papel de Parede"** e atalho `F3`).
- [x] **Telas remotas sem token (OBS / Rede Local)** (aba renomeada de `Telão (OBS)` para **Telas**, links de **Telão Remoto**, **Legendas ao Vivo** e **Retorno de Palco** sem token, botão copiar somente ícone, e modal independente **Estilo das Legendas ao Vivo** com preview flat e sync em tempo real).
- [x] **Ícone na desinstalação Windows / NSIS** (`!define MUI_UNICON "icons\icon.ico"` em `apps/ui/src-tauri/nsis/installer-hooks.nsh` — pendente apenas validação final em build Windows).
- [x] **Vazamento inferior no `FolderCard`** (`overflow` corrigido em `apps/ui/src/components/ui/folder-card.tsx`).
- [x] **Tooltip shadcn/Radix com seta e colisão automática + Glassmorphism (S1 Smoke Glass)** (`apps/ui/src/components/ui/tooltip.tsx` + `.glass-liquid` / `.glass-liquid-arrow`).
- [x] **Sonner / Toaster em `top-center` com botão fechar e vidro S1 Smoke Glass** (`apps/ui/src/components/ui/sonner.tsx` + toasts de sucesso nas ações de imagem).
- [x] **Feedback tátil nos botões Blackout / Ocultar / Papel de Parede / Congelar** (variante `pressed` e ajuste do clique dos botões primários sem tremor).
- [x] **Slider, Separator, Kbd (`KbdGroup`), Resizable (`react-resizable-panels`) e ScrollArea fino** importados/adaptados do shadcn e aplicados no player, equalizador, barra superior, painéis e listas roláveis.
- [x] **Barra de itens fixados (Pinned)** unificada (sem cards coloridos distintos) com handle de arraste à direita.
- [x] **Fila de alertas empilhada** com barra de progresso inferior (sem contador numérico) e expansão suave (`ActiveAlertQueueStack.tsx`).
- [x] **Bug de swap consecutivo no Roteiro de Culto** corrigido via atualização otimista síncrona em `onMutate`.
- [x] **Strip de slides** com respiro lateral/superior e transição mais fluida (`duration-500`).
- [x] **Animação de troca entre abas (`Roteiro` / `Letras` / `Imagens` / `Vídeos` / `Áudio` / `Arquivos`)** corrigida (removidos wrappers `<PresencePanel>` redundantes que causavam remount).
- [x] **Fullscreen automático em monitores secundários** (`show()` → `setPosition()` → `setFullscreen(true)` → `setFocus()` em `useMultiMonitor.ts` — pendente apenas validação física em 2º monitor no Tauri).
- [x] **Cabeçalho de música limpo + poda de tooltips** (título/artista não interativo, apenas **Editar**; critérios de tooltip documentados em `docs/DESIGN.md`).
- [x] **`StatefulButton`** adicionado e aplicado nas ações assíncronas (`AutomationCanvasToolbar`, `ProjectionThemeModal`, `BroadcastStyleModal`, etc.).


![alt text](qr-code-anmation.png) qria melhorar essa transição entre as abas do operador, a gnt ta sofrendo do janky qd muda entre as duas telas do qrcode pq ele fica remontando o componente oq da uma leve travada pq o dom remonta o texto nos lugares mesmo estando nas mesmas posicoes, e qria uma animação talvez da imagem do qrcode estar ambaçada e ficar normal dps pra nao ficar essa transição estranha, mas algo q nao demore tanto tb pra nao tirar a rapidez do usuario

queria alguns icones statefuls que nem temos os botoes, por exemplo os botoes de recarregar ao apertar poderiam começar a girar indicando que ele começou a recarregar, e o mesmo para outros locais da aplicação que podem se beneficiar 

outside app goals
- register app at microsoft winget pkgs, same for linux later
- create a sign path to avoid fornecedor desconhecido errors


## Pendente de Validação em Hardware / SO Real

- [ ] Validar **ícone de desinstalação NSIS** em build Windows real.
- [ ] Validar **fullscreen automático no 2º monitor** no runtime Tauri com monitor secundário conectado.

---

## Fora de escopo / Adiado

- [ ] **Transições configuráveis entre slides** *(Spec escrita — implementação pendente)*
  - **Especificação:** Ver [`docs/plans/slide-transitions.md`](../plans/slide-transitions.md).
  - Decidir mapeamento de transições importadas do Holyrics e comportamento ao trocar entre tipos diferentes de item (`SONG` ↔ `BIBLE`).

- [ ] **Divisão inteligente de músicas em slides e repetições (`1x`, `2x`)** *(Spec escrita — aguardando exemplos práticos)*
  - **Especificação:** Ver [`docs/plans/song-auto-split.md`](../plans/song-auto-split.md).
  - Compartilhar 3–5 letras reais com quebras problemáticas e confirmar onde exibir indicadores `1x`/`2x` e sintaxe de manter linhas juntas.

- [ ] **Aplicar Chrome Modern Web Guidance** *(Fora deste round por enquanto)*
  - Avaliar guias nativos/Baseline aplicáveis sem quebrar `AGENTS.md`/`DESIGN.md`.

- [ ] **Vazamento de áudio e som dividido** *(Fora de escopo)*
  - Pensar se há como evitar vazamento de áudios externos (ex.: WhatsApp) no telão por regras simples.
  - Investigar como permitir som dividido para o operador ouvir algo no fone/PC sem configurações complexas de áudio no sistema operacional, garantindo compatibilidade entre Windows e Linux.

- [ ] **Preview de áudio (retorno no fone)** *(Fora de escopo por enquanto)*
  - O Holyrics usa apenas um player integrado, sem cue separado no fone.
  - Decidir: manter seleção por clique + botão Play apenas, ou adicionar saída separada para fone (`setSinkId`).

- [ ] **Padrão obrigatório para hooks (`use*Options` / `use*Return`)** *(Fora de escopo)*
  - Definir todas as funções dentro do hook (não no objeto de retorno), padronizar interfaces `use<Nome>Options` e `use<Nome>Return` com tipagem completa e TSDoc em todas as propriedades (planejar refatorações dedicadas para hooks que passarem do limite de linhas).

- [ ] **Integração com Lumikit SHOW (DMX / Iluminação)** *(Fora de escopo por enquanto)*
  - Endpoints mapeados a partir da instalação local e testados ao vivo via WebRemote HTTP (`http://192.168.1.12:5000/`).
  - Integração direcionada para nós de ação no módulo de automação (troca de cena, blackout, CUEs) conectados ao sistema de toasts.
  - **Especificação completa:** Ver `docs/plans/lumikit-integration-and-global-toasts.md`.
