# Notas e Pendências do Cordis

## Ajustes & Investigações em Aberto

- [ ] **Bordas arredondadas na janela do Linux (AppImage)**
    - Adiado até testar transparência/sombra em um Linux AppImage real (`decorations: false` sem `transparent: true`).

tive o seguinte erro ao ligar o cronometro na tela, notificação de erro -> CLI desativada. Ative em Ferramentas → Linha de Comando (CLI).
![](cli-disabled-error.png)

nao entendi a causa do erro dado que nao sao independentes? pq a cli atrapalha essa funcao?

![](responsivity-breaking-in-actions.png)
aqui embaixo tb ta quebrando, queria um comportamento similar a em media grid actions que fica so o icone e o texto desaparece

![](slide-resolution-off.png) -> basicamente o slide ta ocuoando toda largura, ele deveria seguir o mesmo padrao visual das iamgens, audios e tal, e ele ta ficando em uma linha so, ao inves do layout igual ao dos outros, pq isso ta fazendo

outro bug que achei ja estar resolvido, do estado dos modais nao ser resetado, basicamente acontece por exemplo no modal da tela de automações, e clico no modal nested do obs de configurar, e aperto esc, e dps volto pra tela de automações, o mesmo nested modal vai estar aberto 

![](scroll-not-going-to-end.png) basicamente ele nao mostra o item até o fim qd dou scroll nesse modal das uatomações tb

arrastar um arquivo de outra tela por exemplo meu explorador de rquivos para o media grid actions nao esta funcionando, preicsamos entender o pq para corrigir

notei que a ordem dos itens nos arquivos espeficiamente ao recarregar, nao ta sendo deterministica, ta alterando entre duas ordens

- [ ] **Melhorar UX e clareza para arquivos PPTX em modo Fallback (`text_fallback`)**
    - **Sintoma / Dúvida do Usuário:**
        - Na grade de arquivos/apresentações, os cards de `.pptx` aparecem com um ícone de alerta ⚠️ no canto superior esquerdo e com a miniatura gráfica em branco/vazia (apenas o ícone de tela de apresentação no centro).
        - Ao selecionar a apresentação, surge o banner: *"Nenhum motor de renderização PPTX (PowerPoint ou LibreOffice + mutool/pdftoppm) disponível. Instale o LibreOffice Impress ou exporte como PDF para fidelidade visual completa."* com o botão "Re-renderizar".
        - Para o usuário final, a experiência fica confusa: não há tooltip explicando o ⚠️ no card principal (`PptxDeckRow`), o texto do banner é excessivamente técnico, não há link direto para download do LibreOffice, nem botão/modal de ajuda guiada ("Como resolver" / "Ajuda").
    - **Por que isso acontece (Causa Raiz Técnica):**
        - O Cordis possui um extrator nativo em memória (`pptx-extractor.ts`) que lê o XML do arquivo `.pptx` e extrai com sucesso todo o conteúdo textual e a quantidade de slides, permitindo que a liturgia e projeção de texto já funcionem de imediato.
        - Porém, para renderizar as imagens fiéis de cada lâmina (com arte gráfica original, formas, tipografia e diagramação do PowerPoint), o Cordis depende de um motor headless local: **Microsoft PowerPoint** (via COM/PowerShell `PowerPoint.Application`) ou **LibreOffice Impress** (`soffice.exe` + rasterizador de PDF).
        - Quando nenhum dos dois motores está instalado no host Windows/Linux, o app entra de forma não-bloqueante no modo `text_fallback`. Não há nada travado em segundo plano, mas as miniaturas e imagens completas dos slides ficam indisponíveis.
    - **Melhorias de UX necessárias:**
        1. **Tooltip no Card (`PptxDeckRow.tsx`):** Envolver o badge de alerta ⚠️ em um `<Tooltip>` acessível explicando de imediato o estado (ex: *"Renderizado como texto. Para visualização gráfica completa com miniaturas, instale o LibreOffice"*).
        2. **Link e Ação Guiada no Banner (`PptxFallbackBanner.tsx`):** Adicionar botão de ação com link externo direto para baixar o LibreOffice (`https://www.libreoffice.org/download/download-libreoffice/`) ou abrir modal informativo com passo a passo simples.
        3. **Comunicação Amigável:** Traduzir os termos técnicos ("motor de renderização", "mutool/pdftoppm") para uma mensagem clara, reforçando que os textos dos slides já podem ser projetados normalmente pelo tema do Cordis, mas que a instalação do LibreOffice (gratuito) habilita a fidelidade gráfica idêntica ao arquivo original.

- [ ] **Player de Vídeo: perda de sincronia de progresso (00:00 / 00:00), congelamento de controles e play/pause inoperante**
    - **Sintoma:**
        - O controle de andamento e scrubber do vídeo no painel lateral direito frequentemente congela ou zera em `00:00 / 00:00`, mesmo com o vídeo tocando ou projetado.
        - Os botões de play e pause param de responder, impedindo que o operador pause, retome ou controle o vídeo.
        - Acontece com frequência após parar um vídeo e selecionar outro, ou quando há ações concorrentes na FSM (ex: blackout, clear, troca de tela).
    - **Investigação Arquitetural e de Estado:**
        - Mapear o ciclo de vida e ações externas que afetam o player: FSM pura (`packages/core/src/fsm`), WebSockets broadcast (`ws-handler.ts`), store de reprodução (`mediaPlaybackStore`) e persistência REST (`/api/media/player-state`).
        - Investigar estados remanescentes/órfãos: ao trocar de vídeo, o elemento `<video>` ou listeners de `timeupdate` / `loadedmetadata` entram em race condition com a nova URL, deixando o store dessincronizado do DOM.
        - Definir teardown estrito e determinístico no player ao descarregar ou transicionar entre mídias ativas.

- [ ] **Overflow de texto no card do Workspace inferior e avaliação da gaveta/painel de Vídeo**
    - **Sintoma 1 (Overflow Visual):**
        - No card de miniatura dentro da gaveta inferior (`WorkspacePanel`), títulos longos de arquivos de vídeo (ex: *"The Creation of the World The Beginning of Everything 4K Bible Movie..."*) vazam o container e são renderizados em texto branco diretamente sobre a arte da miniatura, colidindo com textos da própria imagem e gerando poluição visual severa.
        - Necessário aplicar truncamento rígido (`truncate` / `line-clamp`), camada de contraste (`glass-card` / gradiente inferior) e limitar a altura do texto.
    - **Sintoma 2 / Discussão de UX (Necessidade da gaveta inferior para Vídeos):**
        - Atualmente, ao projetar um vídeo, o app abre a gaveta inferior simulando uma apresentação de slides com apenas um card ("Slide 1"), exibindo controles de lâmina como `< Anterior`, `Próximo >`, `1 / ❄️`, etc.
        - Como vídeo é uma mídia contínua e não possui lâminas sequenciais, essa gaveta ocupa espaço vertical considerável sem utilidade direta de navegação.
        - **Ponderação de Design:** Avaliar se o vídeo deve abrir essa gaveta de slides ou se os controles necessários (congelar tela `❄️`, blackout, sem fundo, sair `ESC`) devem ficar concentrados no player lateral ou em uma barra de status compacta sem a grade de "Slide 1".



---

## Manuais / Testes / Infra Externa

- [ ] Registrar app no **Microsoft Winget** (e Linux posteriormente).
- [ ] Configurar **assinatura de código (code signing)** para evitar alertas de "fornecedor desconhecido".
- [ ] Testar extensivamente todas as partes do app antes da 1.0.
- [ ] Adicionar mídias no Holyrics original para validar importação de mídias e fundos.
- [ ] Validar **auto-present no 2º monitor** no build/artifact final (`useAutoPresentSecondary`).
- [ ] Testar uso de **IA (CLI)** para montar o roteiro de culto completo após importar as artes da igreja.
- [ ] Executar **profile no Linux AppImage** em hardware lento para mapear gargalos.

---

## Adiado / Fora de Escopo

- [ ] **Divisão inteligente de músicas em slides e repetições (`1x`, `2x`)** _(Spec escrita — aguardando exemplos práticos)_
    - Ver [`docs/plans/song-auto-split.md`](../plans/song-auto-split.md).
    - Compartilhar 3–5 letras reais com quebras problemáticas e confirmar onde exibir indicadores `1x`/`2x` e sintaxe de manter linhas juntas.

- [ ] **Aplicar Chrome Modern Web Guidance**
    - Avaliar guias nativos/Baseline aplicáveis sem quebrar `AGENTS.md`/`DESIGN.md`.

- [ ] **Padrão obrigatório para hooks (`use*Options` / `use*Return`)**
    - Definir todas as funções dentro do hook (não no objeto de retorno), padronizar interfaces `use<Nome>Options` e `use<Nome>Return` com tipagem completa e TSDoc.
