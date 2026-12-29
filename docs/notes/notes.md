# Notas e Pendências do Cordis

## Concluídos (Round 7)

outside app goals
- register app at microsoft winget pkgs, same for linux later
- create a sign path to avoid fornecedor desconhecido errors

antes de lançar a 1.0

- faz sentido ter dois gatilhos em um flow? de automacao

![alt text](video-controls-not-working.png) the video controls are not working when selectin a video, also is there really this need for the selector of video / audio? i think maybe we only allow one at main layer, either video or audio, so if i select another audio, it swaps back

- what should happen if we freeze a video in middle?

- testar extensivamente todas as partes

- testar usar IA para montar todo o roteiro de culto uma vez importadas as artes da igreja

- tem alguma outra solucao pra porta bloqueando app alem de mostrar cordis daemon ativo? como outros apps q precisam dessa msm coisa fazem ? como sla discord ou electron apps em geral

![alt text](after-closing.png) a s vezes ao fechar outra coisa na porta dele e abrir o app ja instalado ele da timeout 

![alt text](discrete-update.png) achei q ja tinhamos mudado isso, mas basicamente tirar a verbosidade do botao de atualizacao, user n precisa saber o nome da versão, apenas que tem, so se ele abrir la no diagnostico que mostra isso  

![alt text](update-errors.png) - e a versão lá esta ele mostra embaixo 0.1.0 hardcoded?
erro ao atualizar sem diagnostico doq houve ou indicativo de como procurar, me lembrou sobre se temos como ver por exemplo logs do servidor pela nossa cli e melhorar esses proprios pra garantir q coisas relevantes sao loggadas (ver esse client side loggin e server side)

- adicionar as medias ao holyrics original pra testar o import de medias, fundos e tal

![alt text](folders-not-reorganized-upon-deletion.png) basicamente dxa um lugar azio dps de deletar um folder ou arquivo ao inves de reorganizar

- maybe show the select retcangle like we have on regular windows, for images and files in general and selectable things with the mouse

- percebi nesse caso que vc adicionou o pdf direto no explorador ao inves de ser pela interface, ele nao consegue processar o conteudo corretamente, e so mostra o texto e tal sem a fidelidade original

- make more detailes messages upon deliting an item in roteiro de culto, for example saying whay is the item so the user can be more sure

- perform an profile in linux AppImage on slow hardware to see biggest applications bottleneck, maybe an option to disable animations (for that we need to make sure all aplications are decoupled components or things that can be easily deactivated and wont affect application logic)

bug when clicking to go to next verse if u have a selectred but not active item and go pass the viewport so that it scrolls down, this selected moves to the next verse instead of staying the same


## Pendente de Validação em Hardware / SO Real

- [ ] Validar **ícone de desinstalação NSIS** em build Windows real.
- [ ] Validar **fullscreen automático no 2º monitor** no runtime Tauri com monitor secundário conectado:
  - **Auto present (como no Holyrics):** O app não está ativando a apresentação automaticamente no segundo monitor ao iniciar, como faz o Holyrics.
  - **Nomes amigáveis dos monitores:** Na modal de "Configuração de Monitores & Projetor", os nomes reais/amigáveis dos monitores (EDID/modelo como Dell, LG, Epson) não estão aparecendo, exibindo apenas identificadores genéricos (`Monitor 1 (\\.\DISPLAY1)` e `Saída 2 (\\.\DISPLAY2)`).
- [ ] **Sincronização em tempo real entre CLI e UI (Roteiro / Ordem do Culto):**
  - Quando a CLI executa comandos de mutação (`liturgy add-note`, `remove`, `quick-text` com `addToLiturgy`), o daemon e a projeção ao vivo atualizam via WebSocket FSM, mas a lista da "ORDEM DO CULTO" na UI fica desatualizada devido ao cache (`staleTime: 5 min`) do TanStack Query.
  - Implementar evento WebSocket (ex.: `LITURGY_UPDATED`) para invalidar a query e recarregar a lista na UI automaticamente quando a CLI alterar o roteiro, e/ou disponibilizar opção/botão de refresh explícito na interface.
- [ ] **Comportamento do ESC para parar apresentação (Paridade com Holyrics):**
  - Não está sendo possível reproduzir o mesmo comportamento do Holyrics ao pressionar `ESC` para interromper/parar a apresentação ativa quando o app/janela está em foco.
  - Necessária investigação aprofundada para mapear exatamente como o Holyrics original trata o `ESC` (se limpa a saída, fecha overlays, desseleciona o item atual ou se comporta diferente dependendo de qual elemento/janela detém o foco), garantindo que essa parte fique estritamente pareada com o Holyrics.
- [ ] **Redundância e conflito de configuração de fonte (Exibição vs. Tema):**
  - Em "Configuração de Monitores & Projetor" (Exibição) existe a opção de configurar a "Fonte de Saída" (ex.: Inter), enquanto nas configurações de "Tema" também é possível configurar a tipografia/fonte.
  - Não fica claro qual configuração prevalece (ou se uma sobrescreve a outra) e ter o mesmo controle em dois lugares gera atrito e confusão; é preciso unificar ou definir uma hierarquia clara de precedência (ex.: tema define o padrão e exibição atua apenas como override global, ou remover a seleção de fonte da tela de monitores).
- [ ] **Notificações em excesso na Calibração do Projetor:**
  - Clicar nos botões direcionais de ajuste fino (setas / centralizar `0,0`) ou arrastar os sliders de deslocamento/zoom na modal de Monitores dispara uma notificação ("Configuração de monitor aplicada.") a cada clique, gerando empilhamento de toasts poluindo a tela.
  - Ajustar para não disparar toast a cada micro-ajuste, ou aplicar debounce/notificar apenas ao clicar em "Aplicar Configurações".
- [ ] **Design dos Sliders de Calibração (barras verticais / marcadores vintage):**
  - Avaliar substituir ou estilizar o slider liso atual por um modelo com marcadores/barras verticais ao longo do trilho (estilo réguas de volume ou equalizadores clássicos), facilitando a percepção de escala e pontos de referência para o usuário saber onde clicar.
- [ ] **Vazamento de diálogos e atalhos nativos do Microsoft Edge (WebView2/Tauri):**
  - O atalho `Ctrl + Shift + R` (e potencialmente outros aceleradores nativos) está abrindo o diálogo nativo do Microsoft Edge.
  - Realizar varredura completa nos atalhos do WebView2/runtime para bloquear atalhos e diálogos nativos do navegador (`Ctrl+Shift+R`, `Ctrl+P`, `F7`, menus de contexto nativos, etc.), garantindo que nenhuma interface nativa de browser vaze no aplicativo empacotado.
- [ ] **Substituição da barra de rolagem nativa no carrossel inferior de slides:**
  - O carrossel inferior de slides ao vivo (`LiveSlideStrip`) está usando barra horizontal nativa (`overflow-x-auto` em `div` comum).
  - Substituir pela primitiva customizada `ScrollArea` com `orientation="horizontal"` de [`apps/ui/src/components/ui/scroll-area.tsx`](../../apps/ui/src/components/ui/scroll-area.tsx), mantendo o padrão visual e de acessibilidade do design system.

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

## Indicadores de Slide Congelado (Snowflake) — Mapeamento

- [ ] **Roteiro items (`LiturgyItemCard`)** — mark the specific `SONG`, `BIBLE`, `MEDIA`, `PPTX`, or `TEXT` row that holds the frozen frame.
- [ ] **Song Workspace stanzas (`SongWorkspaceView`)** — mark the frozen stanza row in the center lyrics list (especially helpful when scrolling/previewing another stanza).
- [ ] **Bible Workspace verses (`BibleWorkspaceView`)** — mark the frozen verse row in the scripture reading view.
- [ ] **Media Grid cards (`MediaGridCard`)** — mark a fullscreen `IMAGE` or `VIDEO` card when that media item is the frozen output.
- [ ] **PPTX / Slide Decks (`PptxFilesPanel` / deck workspace)** — mark the frozen presentation card or individual slide thumbnail.
- [ ] **Remote `Culto` & `Bíblia` tabs** — mirror the same frozen indicator on mobile lists when browsing away from `Saída`.
