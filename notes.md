preciso introduzir a parte inferior dos slides tanto pra letra quanto para apresentacoes pptx etc, similar ao holyrics

![alt text](slides-inferiores-holyrics.png)

- a aba esquerda não esta mostrando um estado de loading bom ao clicar nas abas, ele so mostra como vazio e dps mostra os arquivos

- slide segue nao mostrando corretamente as imagens, estamos usando alguma biblioteca, modulo etc? oq acontece eh que ele nao ta preservando a formatação do slide, ou seja fonte, espaçamento, fundo, nosso objetivo nao eh extrair o texto nem tentar adaptar, e sim mostrar fielmente a apresentação


- preciso proibir o uso de componentes nativos como button, input, textarea etc e priorizar os do shadcn, alem disso queria planejar a introdução do shadcn lint, como detalhado em 
Read https://github.com/shadcn-ui/lint/blob/main/SETUP.md
and set up @shadcn/lint in this project.
precisamos garantir que o agente não vai seguir atalhos como adicionar uma div e colocar o estilo, e sim ele vai procurar se tem alguma variavel que satisfaz oq ele precisa, caso contrario cria uma variavel nova, e nao devem ser variaveis especificas do dominio como sla variant="operator-btn", e sim size="small", variant="outlined", nessa vibe, mesma coisa para padding e tal, e devemos garantir que ao fazermos isso nao vamos estar perdendo estilização, devemos manter os estilos atuais fieis, mas aproveitando a oportunidade podemos aprimorar a tela do @AutomationModal, ela nao ta padronizada com a estilização do resto da aplicação.  o objetivo com estas mudança vai ser dar uma limpada nas telas e evitar componentes cheios de classes e tal, entende? mesma coisa se pudermos sla criar componentes de Container, ao inves de divs lotadas e coisas do tipo

sigo incomodado que nao parece ter uma distincao dos arquivos de imagens no dispositivo, exemplo as imagens salvas no lado esquerdo sao as mesmas do tema por exemplo, ao inves de separar imagens (midias usadas no culto) de imagens (fundo de musicas) e imagens background para leitura, e tal, deveriamos procurar como o holyrics lida com a mesma abordagem, olhando no historico do git qd ainda tinhamos o repositorio antigo do holyrics

![alt text](images-vindo-do-mesmo-folder.png)

![alt text](image-tab-mesma-dos-outros.png)

as animacoes nao parecem tao suaves , queria pegar inspiração sla do power automation ou do n8n, no node automation por exemplo que ele mostra as animacoes suaves e um d elay de propositov mostrando cada no executando com sucesso pro cara q ta olhando conseguir acompanhar, alem disso nao tem nenhum tipo de autocomplte nem explicacao tipo modo de slide eh raw string ao inves de mostrar os tipos da nossa aplicação sabe, mesma cosia para os outros


cade a opcao de adicionar versiculos no roteiro de culto?  e cade a opcao de ir pra biblia visivel na tela principal, alem disso no operator do telefone nao ta legal a projecao nem a busca dos versiculos, talvez criar uma interface padronizada pra isso? que se adapte aos dois

oq a anotacao de culto faz? ao clicar ele so adicona

to percebendo um certo flickering que acontece ao mudar para um novo slide e o texto muda de posicao quebrando uma linha dependendo do tamanho ao recalcular o tamanho total do slide, pensei tb no slide mostrar um pouco do proximoi slide como um carrossel e permitir a rolagem pro lado para passar o slide tambem, alem dos botoes e da preview embaixo

adicionar no app as coisas que baixei da lagoa, de imagen, videos e tal