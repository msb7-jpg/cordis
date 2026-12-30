# Notas e Pendências do Cordis

## Concluídos (Round 7)

(manual)
- register app at microsoft winget pkgs, same for linux later
- create a sign path to avoid fornecedor desconhecido errors

---> antes de lançar a 1.0

- faz sentido ter dois gatilhos em um flow? de automacao

![alt text](video-controls-not-working.png) the video controls are not working when selectin a video, also is there really this need for the selector of video / audio? i think maybe we only allow one at main layer, either video or audio, so if i select another audio, it swaps back

- what should happen if we freeze a video in middle?

- (manual) testar extensivamente todas as partes

- testar usar IA para montar todo o roteiro de culto uma vez importadas as artes da igreja

- tem alguma outra solucao pra porta bloqueando app alem de mostrar cordis daemon ativo? como outros apps q precisam dessa msm coisa fazem ? como sla discord ou electron apps em geral

![alt text](after-closing.png) a s vezes ao fechar outra coisa na porta dele e abrir o app ja instalado ele da timeout 

![alt text](discrete-update.png) achei q ja tinhamos mudado isso, mas basicamente tirar a verbosidade do botao de atualizacao, user n precisa saber o nome da versão, apenas que tem, so se ele abrir la no diagnostico que mostra isso  

![alt text](update-errors.png) - e a versão lá esta ele mostra embaixo 0.1.0 hardcoded?
erro ao atualizar sem diagnostico doq houve ou indicativo de como procurar, me lembrou sobre se temos como ver por exemplo logs do servidor pela nossa cli e melhorar esses proprios pra garantir q coisas relevantes sao loggadas (ver esse client side loggin e server side)

- (manual) adicionar as medias ao holyrics original pra testar o import de medias, fundos e tal

![alt text](folders-not-reorganized-upon-deletion.png) basicamente dxa um lugar azio dps de deletar um folder ou arquivo ao inves de reorganizar

- maybe show the select retcangle like we have on regular windows, for images and files in general and selectable things with the mouse

- percebi nesse caso que vc adiciona o pdf direto no explorador ao inves de ser pela interface, ele nao consegue processar o conteudo corretamente, e so mostra o texto e tal sem a fidelidade original

- make more detailes messages upon deliting an item in roteiro de culto, for example saying whay is the item so the user can be more sure

- perform an profile in linux AppImage on slow hardware to see biggest applications bottleneck, maybe an option to disable animations (for that we need to make sure all aplications are decoupled components or things that can be easily deactivated and wont affect application logic)

bug when clicking to go to next verse if u have a selectred but not active item and go pass the viewport so that it scrolls down, this selected moves to the next verse instead of staying the same

- janela no linux nao ta com bordas arredondadas (no app image, sera q o msm pode ta acontecendo com outros?)

- start planning the animated backgrounds studio, where basically we will embbed webgl gsl code into our app and have this window where we have multiple options of backgrounds with full control over the animations, and can export directly into a .webm inside our backgrounds folder, see a few options at

/home/miguelsb/workspace/cordis/chromatic_flame_projection_studio.html
docs/notes/integrating_modular_glsl_shaders_in_react_vite.md
cordis_motor_webgl_de_fundos_volum_tricos.html
https://www.keplerbrowser.com/tools/shader-background-generator
https://stockio.com/blog/webgl-shader-tutorial-animated-gradient-background

vamos notar q nosso codigo webgl gsls deve ser limpo, nomes claros, padrao de sem raw expressions nested, tudo sao variaveis e a gnt ve a interacao entre as variaveis, funcoes com boas descricoes e nomes, no godfiles ou god functions entende? reutilizar oq for conveniente, e um modulo especifico pra isso no nosso app tb
plugin do vite ta autorizado

- mesma coisa para as transicoes de slide, pensei talez em opcoes como transicoes pra pptx e outros, e transicoes pra musicas que obviamente devem ser separadas do resto, veja 
frozen_slide_projection_card_1.tsx and pls not that not all transitions may make sense for this church projection app, so only the suitable ones

- auto present on seconday ainda nao ta funcionando, precisamos btw de alguma forma de inspecionar e debuggar uma versão final ja dos artifacts do cordis pra encontrar os problemas relacionados

- **Auto present (como no Holyrics):** O app não está ativando a apresentação automaticamente no segundo monitor ao iniciar, como faz o Holyrics.

---

## Fora de escopo / Adiado

- [ ] **Transições configuráveis entre slides e studio de fundos animagos com webgl + gsl** *(Spec escrita — implementação pendente)*
  - **Especificação:** Ver [`docs/plans/slide-transitions.md`](../plans/slide-transitions.md).
  - Decidir mapeamento de transições importadas do Holyrics e comportamento ao trocar entre tipos diferentes de item (`SONG` ↔ `BIBLE`).

- [ ] **Divisão inteligente de músicas em slides e repetições (`1x`, `2x`)** *(Spec escrita — aguardando exemplos práticos)*
  - **Especificação:** Ver [`docs/plans/song-auto-split.md`](../plans/song-auto-split.md).
  - Compartilhar 3–5 letras reais com quebras problemáticas e confirmar onde exibir indicadores `1x`/`2x` e sintaxe de manter linhas juntas.

- [ ] **Aplicar Chrome Modern Web Guidance** *(Fora deste round por enquanto)*
  - Avaliar guias nativos/Baseline aplicáveis sem quebrar `AGENTS.md`/`DESIGN.md`.

- [ ] **Padrão obrigatório para hooks (`use*Options` / `use*Return`)** *(Fora de escopo)*
  - Definir todas as funções dentro do hook (não no objeto de retorno), padronizar interfaces `use<Nome>Options` e `use<Nome>Return` com tipagem completa e TSDoc em todas as propriedades (planejar refatorações dedicadas para hooks que passarem do limite de linhas).

## Indicadores de Slide Congelado (Snowflake) — Mapeamento

- [ ] **Roteiro items (`LiturgyItemCard`)** — mark the specific `SONG`, `BIBLE`, `MEDIA`, `PPTX`, or `TEXT` row that holds the frozen frame.
- [ ] **Song Workspace stanzas (`SongWorkspaceView`)** — mark the frozen stanza row in the center lyrics list (especially helpful when scrolling/previewing another stanza).
- [ ] **Bible Workspace verses (`BibleWorkspaceView`)** — mark the frozen verse row in the scripture reading view.
- [ ] **Media Grid cards (`MediaGridCard`)** — mark a fullscreen `IMAGE` or `VIDEO` card when that media item is the frozen output.
- [ ] **PPTX / Slide Decks (`PptxFilesPanel` / deck workspace)** — mark the frozen presentation card or individual slide thumbnail.
- [ ] **Remote `Culto` & `Bíblia` tabs** — mirror the same frozen indicator on mobile lists when browsing away from `Saída`.

---

## Próximos ajustes & Investigações (pós `v0.5.0-beta.8`)

- [ ] **Redesign da aba `Transições` em `Tema da Projeção` (mesmo padrão do Estúdio de Fundos):**
  - Reorganizar em 2 colunas com mais ênfase na prévia: palco esquerdo amplo (`tone="canvas"`, proporção `16:9` real com `useProjectorPreview` + fundo/tema ativo) e painel direito sólido (`tone="base" border="left"`) com os controles de **Letras, Bíblia & Texto**, **PPTX, PDF & Imagens** e botão **Testar transição**.
  - Garantir enquadramento responsivo sem corte em telas menores (`1280×720`).

- [ ] **Investigação: melhor exploração, visualização e seleção de fundos nas músicas:**
  - Hoje há muitos fundos disponíveis e o seletor atual dificulta visualizar, comparar e escolher rapidamente.
  - Investigar alternativas: modal/gaveta dedicada ou grade visual `16:9` ampla (`MediaThumbCard`), busca/filtros (por tipo imagem/vídeo, pasta ou cor/origem), miniaturas rápidas em cache, prévia ao passar o mouse ou com letra real sobreposta (`ForegroundTextDisplay`) antes de aplicar na música.

- [ ] **Bug: fundo `.webm` não aparece na faixa inferior de slides (`LiveSlideStrip`):**
  - Testado com um fundo `.webm` exportado do Estúdio de Fundos (`Coluna Esmeralda & Ciano`): ele aparece corretamente no card de preview ao vivo no canto superior direito, mas os cards da faixa inferior (`LiveSlideStrip`) ficam sem a miniatura do fundo (provavelmente falta poster/thumbnail gerado para `.webm` ou URL do poster não resolvida na faixa).
