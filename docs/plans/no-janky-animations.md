Esse problema é conhecido como **Layout Shift** (ou **Height Jump** / **Vertical Reflow**), e a sensação de "travada" durante a transição é chamada de **Jank** (causado por *layout thrashing* quando o navegador precisa recalcular a altura da tela em cada frame).

No seu vídeo, isso acontece por dois motivos combinados:

1. O modal parece estar centralizado verticalmente (ex.: `items-center` / `translateY(-50%)`).
2. Cada aba (**Palco**, **Cronômetro** e **Alertas**) tem uma altura diferente. Quando você troca de aba, a altura total do modal muda instantaneamente, fazendo o cabeçalho com as abas **pular para cima ou para baixo** para se re-centralizar.

---

### Como corrigir normalmente

A escolha depende do visual que você quer manter para o modal:

#### 1. Fixar a altura do conteúdo (mais simples e sem *jank*)

Defina uma altura mínima (`min-height`) ou altura fixa (`height`) para o container das abas baseada na aba mais alta (**Cronômetro**), com `overflow-y: auto` caso o conteúdo passe do limite em telas menores.

* **Resultado:** o modal e a barra de abas ficam **100% travados no lugar**, mesmo com o conteúdo de **Palco** tendo um espaço vazio abaixo.

#### 2. Alinhar o modal pelo topo em vez do centro

Troque o alinhamento vertical do overlay do modal de centralizado (`items-center`) para alinhado ao topo com um espaçamento fixo (ex.: `items-start pt-16` ou `mt-[10vh]`).

* **Resultado:** a parte de baixo do modal continua crescendo/diminuindo conforme a aba, mas o **cabeçalho e as abas nunca se mexem** de cima para baixo. É a solução mais comum em apps modernos e *command palettes*.

#### 3. Animar a altura com GPU / biblioteca (se quiser a transição fluida)

Se você realmente quer que o modal encolha e cresça suavemente entre as abas sem travar:

* **No React / Framer Motion:** use `layout` ou `<AnimatePresence mode="wait">` apenas no container de conteúdo, animando `opacity` e `transform` (que rodam na GPU) em vez de animar `height` diretamente no CSS.
* **Com CSS puro:** evite `transition: height` (que causa engasgos); se precisar animar, use o truque de `grid-template-rows: 0fr` → `1fr`, ou `clip-path`.


Além de resolver o *layout shift* e o *height jump*, a sensação de uma interface "premium", fluida e orgânica vem de combinar **performance de renderização** (o que o navegador realmente aguenta sem engasgar) com **física de movimento** (como o olho humano percebe naturalidade).

Estes são os princípios essenciais para aplicar no Cordis (ou em qualquer app React/Tauri):

---

### 1. Anime apenas propriedades da GPU (*Composite-only*)

O navegador passa por três etapas para desenhar a tela: **Layout** (calcula posição e tamanho) → **Paint** (pinta pixels/sombras) → **Composite** (junta as camadas).

* **Evite animar:** `height`, `width`, `top`, `left`, `margin`, `padding` e `box-shadow` (forçam *Layout* e *Paint*, causando travadas).
* **Anime sempre que possível:** `transform` (`translate`, `scale`) e `opacity`. Eles pulam direto para o *Composite* e rodam liso na GPU.
* **Dica prática:** para animar o indicador da aba ativa, use um elemento separado com `transform: translateX(...)` (ou `layoutId` no Framer Motion) em vez de mudar `border-bottom` ou `margin`.

---

### 2. Duração calibrada (nem rápido demais, nem lento)

Animações muito rápidas parecem "teletransporte" ou erro; muito lentas dão sensação de lentidão no app. Para interfaces de desktop/produtividade, os intervalos ideais costumam ser:

* **Micro-interações (hover, toggle, foco):** `100ms – 150ms`
* **Troca de abas / fade de conteúdo / tooltips:** `150ms – 250ms`
* **Modais, drawers e painéis maiores:** `200ms – 300ms` (entrar um pouco mais lento e sair um pouco mais rápido, ex.: `250ms` in / `150ms` out).

---

### 3. Curvas de aceleração (*Easing*) naturais

Nunca use `linear` para movimento de UI (parece robótico) e evite `ease-in` para elementos que entram na tela (dá a sensação de que o app "engasgou" antes de começar).

* **Entradas e trocas de aba (`ease-out`):** começa rápido e desacelera suavemente no final. Uma curva bem polida estilo Apple/Stripe é `cubic-bezier(0.22, 1, 0.36, 1)` ou `cubic-bezier(0.16, 1, 0.3, 1)`.
* **Saídas (`ease-in`):** começa devagar e acelera para sumir rápido, sem atrapalhar o próximo elemento.
* **Física de mola (*Spring*):** no Framer Motion, usar `type: "spring", stiffness: 400, damping: 30` (sem *bounce* exagerado) deixa a UI mais responsiva, especialmente quando o usuário clica rápido entre abas e interrompe a animação no meio.

---

### 4. Movimentos curtos e sutis

Grandes deslocamentos cansam a vista e aumentam o risco de parecer "piscando".

* Em trocas de abas, combine `opacity: 0 → 1` com um deslocamento mínimo, como `y: 4px → 0` (ou `x: 8px → 0` seguindo a direção do clique), em vez de jogar o elemento `20px` ou `40px` para o lado.

---

### 5. Respeite interrupções e `prefers-reduced-motion`

* **Interrompível:** se o usuário clicar na aba **Cronômetro** e 50ms depois clicar em **Alertas**, a animação atual precisa redirecionar suavemente sem "terminar primeiro" ou piscar. Transições de CSS e *springs* lidam bem com isso; animações baseadas em `@keyframes` tendem a travar ou dar *reset* seco.
* **Crossfade sem buraco:** em troca de abas, evite que a aba antiga suma completamente por alguns frames deixando o modal vazio antes da nova aparecer. Use *fade* rápido na saída ou sobreposição leve.
* **Acessibilidade:** inclua sempre suporte a `prefers-reduced-motion: reduce` para desativar deslocamentos em quem tem sensibilidade a movimento.

---

### Checklist rápido para o seu caso (Modal com Tabs)

* Mantenha o container das abas com altura fixa (`min-height`) ou alinhado ao topo (`items-start`).
* Use `transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out`.
* Adicione um leve `y: 4px` + `opacity` na entrada do conteúdo de cada aba.
* Evite usar `filter: blur(...)` ou `backdrop-filter` animado em grandes áreas, pois pesa muito no Tauri/WebView em telas de alta resolução.

