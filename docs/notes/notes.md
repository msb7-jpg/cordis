# Notas e Pendências do Cordis

- [ ] **Papel de parede dedicado (ao limpar projeção / tirar texto)** *(Pesquisa concluída em `holyrics-source/` — aguardando aprovação para planejar)*
  - No Holyrics original existe a configuração separada **Papel de Parede (`DISPLAY_WALLPAPER` + `WALLPAPER_IMAGE64`)**, com a tela auxiliar `WallpaperView.WALLPAPER_THEME`. Ao remover apresentações/textos, o monitor secundário pode exibir o papel de parede dedicado em vez de tela preta.
  - planejar `theme.wallpaper` + ação "Usar slide como papel de parede" em um próximo round. precisamos adicionar um novo botao de plano de fundo como no holyrics, alem disso qria ter isso facil com imagens tambem, eu clico c botoa direito em alg imagem e posso definir ela como fundo atual

- queria planejar uma funcionalidade similar ao que tem no holyrics do servidor web usado para cenas no obs, atualmente ja temos a opcao de abrir o telao em outra aba mas so esta em localhost, vamos naquela aba do controle remoto taçlvez colocar outra de abrir a tela remotamente com as mesmas opções de interface, talvez tp, temos pulpito (pastor), operador remoto ai poderia er tb algo como telão remoto, ou algo assim sabe

![alt text](uninstall-no-icon.png) nao tem os icones tb na hora de desinstalar o app

![alt text](leake-below-preview-card.png) leve vazamento na parte debaixo do card ao dar um tilt nas imagens, mas nao qria q vazasse para baixo

Okay, here basically the issue is that the card is not with the correct tooth because if you look at the image of the Chat CN toottip you can see that it has kind of this arrow pointer that point to the text where the hover is going to. In mind it doesn't happen. And actually the two tip in some cases is often dislocated as we don't have the automatic position calculation for the tooltip depending on where you open it. So I sent you the picture and the link is also attached of the tooltip.
![alt text](tooltip-not-right-place.png)
![alt text](shadcn-tooltip.png)

https://ui.shadcn.com/docs/components/radix/tooltip

bunx --bun shadcn@latest add tooltip

notification should also follow our glassmorphism /liquid glass style Also, isn't there any way for us to create kind of like a abstraction or something that encapsulates these glassmorphism slash liquid glass style so that we can reuse it easily. also i prefer it at center top again

tb gosto do toaster do shadcn, poderiamos testar 

https://ui.shadcn.com/docs/components/base/toast
https://ui.shadcn.com/docs/components/radix/sonner
poderiamos usar p melhorar o estilo
Also we have no current close button to the toaster.

- os botoes de blackout / ocultar / congelar nao tao parecendo realmente botoes, nao sinto a sensacao de clicar pela animacao e tal, apenas sei pela cor que fica mais claro

https://ui.shadcn.com/docs/components/radix/slider
esse tb pode ser nosso novo slider no player de audio
bunx --bun shadcn@latest add slider

https://ui.shadcn.com/docs/components/radix/separator
mesma coisa para separator
bunx --bun shadcn@latest add separator


mesma coisa para  https://ui.shadcn.com/docs/components/radix/resizable
nosso resizable na tela principal

trocar td nossos scrolls por ao longo do app
https://ui.shadcn.com/docs/components/radix/scroll-area

![alt text](style-not-consistent.png) Here I don't think that we need these different colors cards around the pignad elements and also on the cult roteiro de culto. It's at the right and here on this screen. It's at the left which doesn't make a lot of sense, so we should think into another organization that could better arrange these elements. Really?
Also, the animation when we add another item to the pin is not very smooth and it's not very satisfactory. We should also think how to improve that.

mesma coisa nos locais que precisamos melhorar a representação das teclas com https://ui.shadcn.com/docs/components/radix/kbd

![alt text](alertas-in-queue.png) Basically it doesn't show us the alerts in the query. I think that we could show something similar toaster where when we hover the mouse it kind of displays the elements above and they look kind of stacked. I think we could search on Chat CN to see if we can find any compatible components. For what we want, if you get what I mean.

I'm also noticing that every time that I swap on the roteiro di culto two items in a row, let's say I swap one, then I swap two, it kind of swaps back a reverse and then goes foward. And this should not happen. And let's investigate why only in the second.

Also the slide active animation still not quite there to me. Especially because it seems too quick and I would like to get some inspiration from the doc animation from macOS. From the weight expanse but a little bit slower.
![alt text](touching-border.png) Also you can see from the image that the first slide is touching the border when active. Also not the best thing that should happen.
![alt text](not-quite-there-slide-animation.png)

![alt text](no-notificatirons-of-success.png)
Basically, these actions they don't give me any clue that they worked. I have the defined as background, but there's no notification, so how am I supposed to know that it worked?
Also what's not great is that this is defining the image as the main background for any lyrics, any song that I select. And this is not the behavior of whole lyrics. And I'm not sure that we should have these kinds of behavior in our application. That we should think better on how Holyrix does this, how we should do it.

Finally, in some previous changes that we did to the menu actions like letras, roteiro, images, videos, audio, archivos, we probably changed how the animation was behaving because now it looks different. Doesn't look as smooth the transition from one type to the other and I would like to take a look at the root cause and fix it.
![alt text](no-smooth-animation.png)

Finally on whole lyrics each time that I start to present something, it automatically puts it into full screen. On the other monitors. I want to map exactly what is this behavior on holy lyrics how we are doing on our application and how we.

![alt text](intial-song-slide.png) nao deveria ser possivel essa interação nem esse disparo do tooltio ao passar o mouse em cima do titulo q cantora, apenas o botao de editar

alem disso to achando a interface mt poluida de tooltips, vamos revisar e ver realmente os essenciais, precisamos de algum criterio mais solido q diz se vale a pena manter em algum lugar x ou não, sabe? 

botao ta tremendo um pouco ao clicar, os botoes principais, vamos olhar para o shadcn e ver se nao tem nd pra usar
bunx --bun shadcn@latest add button


pensei tb em telas como automação e tal ou que esperamos alguma ação ser executada, de termos 
https://ui.aceternity.com/components/stateful-button
bunx --bun shadcn@latest add @aceternity/stateful-button


novamente estamos tendo um janky animation e skipping frames e o remount dos modais em letras, imagens e videos ao trocar de aba oq tira a suavidade e da travamento oq foi uma regressão, vamos ajustar e garantir que nao volte a ocorrer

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
