# Notas e Pendências do Cordis

## Concluídos (Round 7)

outside app goals
- register app at microsoft winget pkgs, same for linux later
- create a sign path to avoid fornecedor desconhecido errors

- adicionar animacoes equivalentes nas versões mobile da aplicação do operador remoto

- ao dar um resize no froozen card ele fica recalculando varias vezes os pseudopontos ao inves de so expandir usando os padroes iniciais

- em algumas cores o gelo nao fica tao visivel, da pra adaptar de acordo c o fundo? ou so colocamos algum mais potente? precisamos dar essa inspecionada de acordo com o fundo fazendo testes

- ao carregar as configs pela primeira vez nao to tendo certeza que ela ta carregando os comentarios salvos, alem disso o espaço nao esta funcionando, parece q tava ativando side effect do que tava atrás do slide, pra pular pro proximo qd space foi pressionado


![alt text](glow-wrong-color.png) - qd frozen effect ta ativo, o glow da preveiw que aparece eh o do card que esta atualmente, e nao do congelado

testar mais variacoes de intensidade e cores de gelo em diferentes cores e mostrar o print comparativo, por exemplo vermelho, azul, amarelo, verde, etc
![alt text](ice-not-well-visible.png) como aqui que os cristais nao sao tao visiveis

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

## Indicadores de Slide Congelado (Snowflake) — Mapeamento

- [ ] **Roteiro items (`LiturgyItemCard`)** — mark the specific `SONG`, `BIBLE`, `MEDIA`, `PPTX`, or `TEXT` row that holds the frozen frame.
- [ ] **Song Workspace stanzas (`SongWorkspaceView`)** — mark the frozen stanza row in the center lyrics list (especially helpful when scrolling/previewing another stanza).
- [ ] **Bible Workspace verses (`BibleWorkspaceView`)** — mark the frozen verse row in the scripture reading view.
- [ ] **Media Grid cards (`MediaGridCard`)** — mark a fullscreen `IMAGE` or `VIDEO` card when that media item is the frozen output.
- [ ] **PPTX / Slide Decks (`PptxFilesPanel` / deck workspace)** — mark the frozen presentation card or individual slide thumbnail.
- [ ] **Remote `Culto` & `Bíblia` tabs** — mirror the same frozen indicator on mobile lists when browsing away from `Saída`.
