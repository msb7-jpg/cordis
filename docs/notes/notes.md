# Notas e Pendências do Cordis

![](loading-button-files.png) queria padronizar isso com oq fizemos em ![](selected-items.png) para ter essa mesma aparencia e entender como conciliar os dois como em -> ![](concile-both.png)

![](general-desing-issue.png) alem disso esse design de forma geral, o botao na fila, a loading bar, podia ter melhor animação e alguma coisa dando mais a impressão, de animação alem disso, pq eu nao posso ja ver os slides processados? q medida que são analisados? por fim to sentindo uma demora grande, vamo dar uma analisada nisso, outro ponto do design geral eh que em cima de cada card ele mostra 0/12, 0/1, etc oq nao eh tao legal tb pq enfim acredito q isso seja pra incicar o item processado atualmente, oq nao faz mt sentido, gosto mais daquelas ideias do card inteiro meio que animado como em carregamento e tal, precisamos pensar nisso

![](install-libre.png) pq nao mostra instalando o windows? apenas o libre? alem disso  o texto segue muito grande pro usuario comum, ja tem mta coisa no dialog e alem disso qd ja tem uma renderização, o botao de re renderizar nao trava


- terminar de aplicar o design do dialog do theme assim como foi feito no gemini, que tem a aba de fundos e tipografia e a imagem permanece do preview na esquerda e oq muda eh apenas o lado direito, sendo a seleção de fundos em um, e as configurações da fonte em outro

melhorar tb o de aplicar configurações da legenda, por exemplo eu preciso scrollar pra aplicar e subir pra visualizar, opacidade do fundo nao da pra ver nada pq nao tem nada no fundo literalmente, entao pdoeriamos reutilizar um componente como no design acima uma vez feito

tinhamos feito uma feature de expandir a imagem nao compativel com mesma resolucao do monitor colocando fundo desfocado da mesma nas partes que sobram, mas ao apertar f3, ele ta expandindo a imagem ao inves de se manter fiel a versão padroa, pq isso acontece? 
alem disso o botao f1 do blackout nao era pra ser vermelho ao estar ativado

- expandir a command pallete para nao so abas mas ações possivels tb como sla ligar / desligar a cli
## Ajustes & Investigações em Aberto

- [ ] **Bordas arredondadas na janela do Linux (AppImage)**
    - Adiado até testar transparência/sombra em um Linux AppImage real (`decorations: false` sem `transparent: true`).

- [ ] **Novo design do modal de Tipografia do Tema da Projeção**
    - **Referência Visual:**
      ![](new-tipograpghy-modal.png)
    - **Especificação de Layout & Funcionalidades:**
      - **Header:** Ícone de tema + "Tema da Projeção", com tabs segmentadas `[Fundos] [Tipografia]` e botão de fechar `✕`.
      - **Coluna Esquerda (Prévia da Projeção 16:9):**
        - Card de preview da projeção ao vivo via `<ProjectorScreen>` com badge `16:9` e texto de amostra (*"Grandioso és Tu, meu Deus / Em todo o tempo fiel"*).
        - Guias de margem segura pontilhadas com botão toggle `[Guias de margem]`.
        - Seletor rápido de densidade de texto com botões `[2 linhas] [4 linhas] [Versículo]` para testar a renderização com diferentes volumes de texto.
      - **Coluna Direita (Controles de Tipografia):**
        - **Fonte Padrão:** Select/dropdown com fontes instaladas/padrão (`Inter (Padrão)`).
        - **Grid de 2 colunas:**
          - *Alinhamento Vertical:* Select (`Superior`, `Centralizado`, `Inferior`).
          - *Cor do Texto:* Seletor com swatch de cor e código HEX (`#FFFFFF`).
        - **Tamanho do Texto:** Slider proporcional com indicador percentual (`100%`).
        - **Margem Segura Padrão:** Slider com indicador percentual (`3%`).
        - **Peso (Negrito):** `SegmentedControl` com `[Normal] [Semi] [Bold]`.
      - **Rodapé do Modal:**
        - Botão ghost à esquerda: `"Restaurar Padrões"`.
        - Ações à direita: botão `"Fechar"` e botão de destaque/accent `"Salvar Tema Global"`.

- [ ] **Ordenação não-determinística na lista de arquivos (`PptxFilesPanel`) ao recarregar**
    - **Sintoma:** Ao recarregar a tela ou reiniciar o app, a listagem dos arquivos/apresentações na aba de Arquivos não mantém uma ordem estável e determinística, alternando entre duas ordenações distintas a cada refresh.
    - **Causa Provável & Investigação:**
      - No daemon (`pptx-disk-scanner.ts`), a descoberta de arquivos em disco utiliza `readdirSync` recursivo sem ordenação prévia antes de registrar os decks.
      - No repositório (`pptx-repository.ts`), a listagem depende da ordem de inserção do array em memória / disco `pptx-decks.json`.
      - No hook de frontend (`usePptxFilesController.ts`), a ordenação secundária ou agrupamento de pastas pode estar sem critério de desempate explícito.
    - **Correção Necessária:**
      - Padronizar ordenação alfabética determinística com `localeCompare` natural (insensível a maiúsculas/minúsculas e acentos) por nome de arquivo/título no backend e garantir estabilidade de chave na UI.

- [ ] **Resiliência e mensagem amigável para erro EBUSY ao re-renderizar PPTX (`prepareDeckRenderDir`)**
    - **Sintoma:** Ao clicar em "Re-renderizar" enquanto o processo em segundo plano ou o PowerPoint COM ainda está com arquivos abertos na pasta `.renders/<deckId>`, o app exibe uma faixa vermelha com erro cru de sistema:
      `EBUSY: resource busy or locked, rm 'C:\Users\...\assets\media\files\.renders\pptx_...'`
    - **Causa Técnica:**
      - Em `pptx-router.ts`, a chamada `prepareDeckRenderDir` executava `rmSync` antes de entrar na fila serializada `enqueuePptxRenderTask`. Se um sync de disco já estivesse ativamente gravando PNGs para aquele deck, ocorria colisão direta.
      - No Windows, apagar um diretório onde processos externos (PowerPoint, antivírus, search indexer) possuem handles abertos falha com `EBUSY`.
    - **Correção Necessária:**
      - Executar `prepareDeckRenderDir` exclusivamente de dentro da fila `enqueuePptxRenderTask`.
      - Usar `rmSync` com retry (`maxRetries: 5`, `retryDelay: 100`) e fallback gracioso de limpeza de arquivos se o diretório raiz estiver bloqueado temporariamente.
      - Sanitizar erros de I/O no endpoint `/api/pptx/rerender` para retornar mensagens amigáveis em português em vez do stack trace cru do Node/Bun.

- [ ] **Feedback em tempo real e re-renderização em lote para apresentações PPTX/PDF**
    - **Sintoma / Problema de UX:**
        - Ao clicar no botão "Re-renderizar" (ou ao disparar um rescan após instalar o PowerPoint/LibreOffice), a interface não exibe nenhum feedback em tempo real sobre o progresso: não mostra quantos arquivos estão na fila, qual slide está sendo processado, nem coloca os cards correspondentes na grade em um estado visual de loading/processamento.
        - O botão de re-renderizar no banner age apenas sobre o arquivo selecionado no momento, dando a impressão de que o sistema "não re-renderizou todos os arquivos de uma vez só", deixando o operador confuso sobre se os outros 40+ arquivos estão sendo processados em segundo plano ou se precisam ser acionados manualmente um a um.
    - **Diagnóstico Arquitetural:**
        - O daemon processa arquivos na fila serializada `enqueuePptxRenderTask` com concorrência = 1 (para evitar que múltiplas instâncias do PowerPoint/LibreOffice colidam e travem a CPU do sistema).
        - No entanto, a UI não recebe eventos em tempo real do progresso da fila: o sync roda silenciosamente no daemon e o frontend só atualiza se invalidar a query do TanStack Query ou recarregar a página.
        - Não existe ação na UI de "Re-renderizar Todos os Pendentes" nem barra de progresso global.
    - **Melhorias Necessárias:**
        1. **Estado de Loading nos Cards (`PptxDeckRow.tsx`):** Exibir spinner / skeleton e badge de processamento nos cards cujos slides estão sendo rasterizados no momento.
        2. **Feedback de Progresso em Tempo Real:** Emitir eventos via WebSocket do daemon (`PPTX_RENDER_PROGRESS` com `{ deckId, currentSlide, totalSlides, queueRemaining }`) ou barra de progresso no topo da aba de Arquivos (ex: *"Renderizando apresentação 3 de 44..."*).
        3. **Ação de Re-renderização em Lote:** Adicionar botão na toolbar de Arquivos para "Re-renderizar Pendentes" / "Reprocessar Tudo", permitindo reprocessar todo o acervo com feedback transparente.

- [ ] **Atalho `Ctrl + A` para seleção total na grade de Arquivos e Mídias**
    - **Sintoma:** Ao navegar na aba de Arquivos (`PptxFilesPanel`) ou Mídias (`MediaGridPanel`), pressionar `Ctrl + A` (ou `Cmd + A`) não seleciona todos os itens da pasta/grade atual, obrigando o usuário a selecionar item por item manualmente.
    - **Correção:** Implementar manipulador de teclado escopado no painel da biblioteca que, ao detectar `(e.ctrlKey || e.metaKey) && e.key === 'a'`, adicione todos os IDs filtrados/visíveis ao `selectedIds` do controller, prevenindo a seleção de texto padrão do navegador.

- [ ] **Bloqueio de atalho nativo `Ctrl + J` (vazamento da tela de Downloads do WebView2)**
    - **Sintoma:** No Windows (Tauri/WebView2), pressionar `Ctrl + J` dispara o atalho interno do Chromium que abre o gerenciador de downloads do navegador sobre a interface do Cordis, quebrando a imersão de app desktop.
    - **Correção:** Interceptar `Ctrl + J` / `Cmd + J` no listener global de keydown (`event.preventDefault()`) e assegurar que aceleradores nativos desnecessários do Chromium/WebView2 estejam bloqueados.

- [ ] **Melhorar contraste e clareza do indicador visual de itens selecionados nos cards (`PptxDeckRow` / `MediaGridCard`)**
    - **Sintoma:** O usuário não consegue distinguir com facilidade quais itens estão selecionados na grade. O feedback visual atual (variação leve de tom na superfície do card) é sutil demais e passa despercebido.
    - **Melhorias Necessárias:**
        - Adicionar um anel de destaque visível e contrastante no estado selecionado (`ring-2 ring-accent border-accent`).
        - Incluir um indicador explícito de seleção (ex: checkbox ou checkmark preenchido no canto superior direito do card quando ativo).
        - Exibir contador de seleção em destaque na barra de ferramentas da biblioteca (ex: *"X itens selecionados"*) com botão para limpar seleção.



- [ ] **Ocultar botão `Inspecionar` (DevTools) quando indisponível (`DiagnosticsModal.tsx`)**
    - **Sintoma:** No modal "Diagnóstico & Sobre o Cordis", o botão `>_ Inspecionar` aparece visível porém desabilitado em builds de produção, exibindo o tooltip *"DevTools indisponível nesta build de produção"*.
    - **Correção:** Se o DevTools não estiver disponível no ambiente/build atual (`!isDevtoolsAvailable`), ocultar o botão completamente (`return null`) para não exibir controles mortos que não têm utilidade para o usuário final.

- [ ] **Diretriz de prevenção de erros de ACL no Tauri (`Command ... not allowed by ACL`)**
    - **Causa Raiz dos Erros de ACL:** No Tauri v2, todo comando Rust invocado via `invoke(...)` precisa estar explicitamente declarado no `AppManifest` (`build.rs`) e permitido no arquivo de permissões (`capabilities/default.json`). Se faltar em um deles, o WebView rejeita a chamada com `Command <nome> not allowed by ACL`.
    - **Status do erro `open_logs_folder`:** O comando já foi incluído no commit `b6ef47c` junto com o teste automatizado de paridade `slices/navigation/ui/__tests__/tauri-acl.test.ts`. O erro ocorreu na máquina do usuário porque o instalador local é a versão `v0.5.0-beta.12` (gerada um commit antes do fix entrar).
    - **Prevenção Contínua:**
      - O teste `tauri-acl.test.ts` roda no CI e impede merges com comandos sem permissão.
      - Ao adicionar novos comandos desktop ou plugins do Tauri, conferir sempre se a permissão `allow-<command>` foi adicionada a `capabilities/default.json`.
      - Empacotar na próxima release (`v0.5.0-beta.13`) para atualizar o binário do Windows com o fix de ACL.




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
