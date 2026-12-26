# Notas e Pendências do Cordis

Backlog vivo de itens ainda em aberto ou fora de escopo. Itens concluídos e suas capturas antigas foram removidos (histórico completo no Git).

- [ ] **Papel de parede dedicado (ao limpar projeção / tirar texto)** *(Pesquisa concluída em `holyrics-source/` — aguardando aprovação para planejar)*
  - No Holyrics original existe a configuração separada **Papel de Parede (`DISPLAY_WALLPAPER` + `WALLPAPER_IMAGE64`)**, com a tela auxiliar `WallpaperView.WALLPAPER_THEME`. Ao remover apresentações/textos, o monitor secundário pode exibir o papel de parede dedicado em vez de tela preta.
  - Decidir se vale planejar `theme.wallpaper` + ação "Usar slide como papel de parede" em um próximo round.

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

- [ ] **Barra superior — Blocos favoritáveis/arrastáveis** *(Fora de escopo atualmente)*
  - Transformar a área superior em blocos favoritáveis/arrastáveis (automações, Bíblia, cronômetro até 17h ou configurável, etc.).

- [ ] **Padrão obrigatório para hooks (`use*Options` / `use*Return`)** *(Fora de escopo)*
  - Definir todas as funções dentro do hook (não no objeto de retorno), padronizar interfaces `use<Nome>Options` e `use<Nome>Return` com tipagem completa e TSDoc em todas as propriedades (planejar refatorações dedicadas para hooks que passarem do limite de linhas).

- [ ] **Integração com Lumikit SHOW (DMX / Iluminação)** *(Fora de escopo por enquanto)*
  - Endpoints mapeados a partir da instalação local e testados ao vivo via WebRemote HTTP (`http://192.168.1.12:5000/`).
  - Integração direcionada para nós de ação no módulo de automação (troca de cena, blackout, CUEs) conectados ao sistema de toasts.
  - **Especificação completa:** Ver `docs/plans/lumikit-integration-and-global-toasts.md`.
