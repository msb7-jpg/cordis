# Notas e Pendências do Cordis

Backlog vivo de bugs, decisões de produto, investigações e ideias de UX ainda em aberto. Itens concluídos e suas capturas antigas foram removidos deste arquivo (histórico completo no Git).

**Legenda de status:**
- **Bug** — comportamento quebrado ou inconsistência clara para corrigir
- **Refatoração / Testes** — débito técnico ou cobertura de teste pendente
- **Precisa de decisão** — depende de alinhamento ou escolha de produto
- **Precisa de design** — precisa de rascunho, alternativa visual ou MVP antes de implementar
- **Precisa investigar** — causa ou viabilidade técnica ainda não confirmada
- **Precisa verificar** — possível correção já enviada, aguardando reteste
- **Adiado** — fora de escopo por enquanto

---

## Ajustes de UI e UX

- [ ] **Mobile Remote (Bíblia) — Aumentar alvos de toque** *(Fase 4)*
  - Nomes dos livros e barra de pesquisa estão pequenos para uso em celular e tablet.
  - **Onde olhar:** `slices/remote/ui/components/OperatorRemoteBibleTab.tsx`.

- [ ] **Ícone do app instalado — Borda mais arredondada** *(Fase 6)*
  - Deixar os cantos do ícone principal e derivados mais arredondados no instalador (requer regenerar binários `.png`/`.ico`/`.icns` em `apps/ui/src-tauri/icons/`).

---

## Precisa verificar

- [ ] **Importar do Holyrics — Erro ao decodificar JSON**
  - ![Erro "Unexpected token 'C', Cordis Daemon Active is not valid JSON"](import-holyrics-error.png)
  - O commit `0193c7f` corrigiu o envelope JSON e o handling de `multipart/form-data`, a rota está montada em `apps/daemon/src/api/router.ts`, e `581fad1` adicionou testes de rota HTTP para `detect` e `scan` (multipart `.zip`).
  - **Próximo passo:** retestar ao vivo com o daemon reiniciado na build atual. Se passar, remover este item e a imagem.

---

## Precisa de design

- [ ] **Preacher Remote — Unificar preview e slides, imagens reais e cronômetro ghost** *(Fase 4 — proposta em `mobile-remotes-proposal.html`)*
  - ![Preview duplicado no controle do pregador](preacher-preview-duplicated.png)
  - Unificar preview do telão e faixa de slides em um único carrossel visual mostrando sempre as imagens/fundos reais dos slides (nunca só texto).
  - Cronômetro em formato ghost e oculto quando parado (remover exibição fantasma de `30:00`).

- [ ] **Operator Remote Control — Unificar slides, ícone de Alertas e botões na base** *(Fase 4 — proposta em `mobile-remotes-proposal.html`)*
  - ![Controle remoto do operador](operator-remote-control.png)
  - Unificar preview e faixa de slides com imagens reais.
  - Corrigir ícone de `Alertas` esmagado nas abas superiores (`shrink-0` + pilha vertical).
  - Reorganizar `Blackout`, `Ocultar letra` e `Congelar` em botões arredondados (ícone em cima + texto abaixo) na zona inferior do polegar.

- [ ] **Cabeçalho da música — Remover travessão entre título e artista** *(Fase 5)*
  - ![Cabeçalho de música e artista](lyrics-and-singer.png)
  - Melhorar a hierarquia de `Na Eternidade — Bruna Karla` em `SongStanzaGrid.tsx` (ex.: título em uma linha e artista menor na linha de baixo estilo Spotify, ou ícone sutil antes do artista).

- [ ] **Melhorias visuais conversadas com o Gemini (delta restante)** *(Fase 5)*
  - Referência: `docs/plans/gemini-ui-design-improvements.md` (adaptando princípios aos tokens `@theme` existentes).
  - Pendentes: **Ambient Glow** atrás do preview 16:9, moldura de "monitor de estúdio", verde ativo mais sutil em `card.tsx`, foco/opacidade em `LiveSlideThumbCard`, `backdrop-blur` sutil nas barras flutuantes e empty state do player de áudio.

---

## Precisa de decisão

- [ ] **Linguagem ubíqua do sistema (passada final)** *(Fase 6)*
  - Decisão fechada: manter **`Blackout`**; substituir **`Lower Third`** por **`Alertas na Tela`** / **`Alertas`** / **`Alerta Rápido`**; ajustar `Reset` → `Restaurar`, `Timer` → `Cronômetro` *(feito)*, `Preview` → `Prévia` e remover `fallback` / `(Freeze)` *(parcialmente feito)*.

---

## Fora de escopo / Adiado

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
