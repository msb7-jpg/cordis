### 1. Profundidade por Camadas (sem bordas "caixotão")

* **Elevação por tonalidade:** Substitua bordas sólidas e grossas por uma escala sutil de pretos/cinzas (ex.: fundo base `#09090b`, painéis laterais `#0c0c0e`, cards/superfícies elevadas `#131316`).
* **Bordas *hairline*:** Use bordas quase imperceptíveis (`border-white/[0.06]` ou `border-zinc-800/50`) apenas para dar acabamento, nunca para prender o layout.
* **Vidro fosco (*glassmorphism*):** Aplique `backdrop-blur-xl bg-zinc-950/75` em elementos flutuantes como a barra superior e o deck inferior de slides.

### 2. Ambient Glow (Aura reativa ao fundo)

* **Luz difusa, não raios duros:** Espelhe a cor predominante, o gradiente ou a imagem do slide atual em uma camada atrás do preview e do card ativo com `blur-2xl` (no preview) / `blur-lg` (no thumbnail), `scale-105` e opacidade baixa (`opacity-25` a `opacity-35`).
* **Transição orgânica:** Use `transition-all duration-700 ease-out` para que a iluminação mude suavemente quando você alterna de slide ou de fundo.
* **Fallback para fundo preto:** Quando o slide estiver em fundo preto puro, aplique uma aura sutil fria (`rgba(255,255,255,0.08)`) ou a cor de destaque do estado ativo (`rgba(16,185,129,0.22)`), para o efeito não "apagar".

### 3. Estados Ativos mais Refinados (menos cor chapada)

* **Troque o verde sólido por luz contida:** Em vez de borda verde forte nos cards selecionados (como a **Capa** e o slide ativo), use borda translúcida (`border-emerald-500/40`), fundo levemente tingido (`bg-emerald-500/[0.04]`) e sombra difusa (`shadow-[0_0_25px_-5px_rgba(16,185,129,0.15)]`).
* **Foco no deck inferior:** Dê um leve zoom (`scale-[1.02]`) no slide ao vivo e reduza a opacidade dos slides inativos (`opacity-60 hover:opacity-100`) para guiar o olhar instantaneamente.

### 4. Preview com cara de "Monitor de Estúdio"

* **Presença física:** Trate o preview do telão (coluna direita) como uma tela flutuando dentro do app, usando `rounded-xl`, `ring-1 ring-white/15` e uma sombra profunda (`shadow-2xl shadow-black/60`).
* **Proporção fiel:** Mantenha o bloco em **16:9** bem definido para refletir exatamente o que está no telão.

### 5. Tipografia, Respiro e Micro-detalhes Pro

* **Letras mais arejadas:** No painel central, aumente o `line-height` (`leading-relaxed` ou `leading-7`) e o espaçamento entre estrofes. Use alto contraste (`text-zinc-100`) na estrofe ativa e um tom mais suave (`text-zinc-400/500`) nas demais.
* **Atalhos estilo Raycast/Figma:** Padronize badges de teclado (`F1`, `F2`, `F4`, `ESC`) como `<kbd>` minimalistas: `bg-white/[0.05] border border-white/[0.08] font-mono text-[10px]`.

### 6. Equilíbrio do Espaço na Coluna Direita

* **Evite vazios soltos:** Ancore o **Player de Áudio** na base (logo acima do botão **Tema**) para dar mais respiro ao preview no topo, ou ocupe o espaço intermediário com um indicador discreto de status do telão (ex.: `"Ao vivo • 1920x1080"` com ponto verde pulsante).
* **Empty states elegantes:** Quando nenhuma faixa estiver carregada no player, substitua a barra cinza desabilitada por uma *waveform* apagadinha ou uma área de dropzone discreta.

---

**Ordem recomendada para implementar (do maior impacto visual para o mais fino):**

1. **Camadas de fundo + bordas *hairline*** (muda a cara do app inteiro na hora).
2. **Ambient Glow no preview + fallback escuro** (traz a assinatura visual do Cordis).
3. **Ajuste da coluna direita + `<kbd>` de atalhos** (elimina o aspecto utilitário e dá acabamento de software pro).
4. **Zoom/opacidade no deck inferior + respiro nas letras** (refinamento de UX para uso real ao vivo).

