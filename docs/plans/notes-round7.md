# Plano — Notes Round 7 (Importação shadcn/ui, Animações, Polimento e Domínio)

> Origem: [`docs/notes/notes.md`](../notes/notes.md) (itens em escopo, incluindo a nota nova sobre animação ao fixar itens na barra inicial).
> Dependências novas aprovadas explicitamente pelo usuário (ex.: `react-resizable-panels` e o que o CLI do shadcn precisar).
> Configuração do CLI já existente na raiz: [`components.json`](../../components.json) (`style: new-york`, `css: apps/ui/src/index.css`, `ui: @ui/components/ui`).

## Estratégia de Importação (shadcn/ui CLI)

Não recriar componentes na mão: **sempre importar via CLI do shadcn** e, depois, adaptar os arquivos gerados para os tokens semânticos (`apps/ui/src/index.css`), `@ui/components/ui/icons`, regras de ESLint (`id-length >= 3`, `max-lines`, TSDoc, `@shadcn/lint`) e APIs já usadas pelos callers.

Comandos planejados (rodar na raiz do monorepo):

```bash
bun x --bun shadcn@latest add tooltip
bun x --bun shadcn@latest add sonner
bun x --bun shadcn@latest add slider
bun x --bun shadcn@latest add separator
bun x --bun shadcn@latest add resizable
bun x --bun shadcn@latest add scroll-area
bun x --bun shadcn@latest add kbd
```

> Nota: `sonner`, `slider`, `separator` e `kbd` já possuem arquivos em `apps/ui/src/components/ui/`. Antes de sobrescrever, comparar os props consumidos pelos callers e preservar/migrar as variantes em um único diff (sem shims legados).

---

## Estratégia de Validação Visual (Imagens + Vídeo)

Para cada fase com mudança visual/animação:
1. Capturar **screenshots** (antes/depois) e **vídeos** (Playwright com `recordVideo` / screencast) dos fluxos reais afetados.
2. Inspecionar frames/imagens procurando:
   - jank ou saltos de layout (CLS / layout jumps),
   - clipping / vazamento de borda,
   - posicionamento incorreto ou corte em viewport,
   - suavidade real das animações (spring/easing/duração).
3. Rodar `make check` (`tsc`, `biome`, `eslint`, `fallow`, `bun test`) como gate obrigatório de conclusão.

---

## Fase 1 — Importação shadcn/ui + Glassmorphism + Toasts

Objetivo: trazer os componentes oficiais do shadcn/ui, criar a abstração reutilizável de Glassmorphism / Liquid Glass e validar visualmente.

1. **Abstração reutilizável de Glassmorphism / Liquid Glass**
   - Centralizar o estilo (token/utilitário em `apps/ui/src/index.css` + variante/componente em `apps/ui/src/components/ui/surface.tsx`) para uso consistente em toasts, popovers, barras e overlays.
2. **Importar e adaptar `sonner` (`bun x --bun shadcn@latest add sonner`)**
   - Posição padrão: **`top-center`**.
   - Ativar **`closeButton`**.
   - Aplicar a abstração Glassmorphism / Liquid Glass.
   - Garantir toasts de sucesso/erro nas ações do menu de contexto de imagem (`no-notificatirons-of-success.png`).
3. **Importar e adaptar `tooltip` (`bun x --bun shadcn@latest add tooltip`)**
   - Substituir `TooltipBubble` (cálculo hardcoded sem seta, `tooltip-not-right-place.png`) pelo `Tooltip` do shadcn/Radix com **seta (`TooltipArrow`)** e detecção automática de colisão (`shadcn-tooltip.png`).
4. **Importar e adaptar `slider` (`bun x --bun shadcn@latest add slider`)**
   - Adotar no player de áudio e no equalizador.
5. **Importar e adaptar `separator` (`bun x --bun shadcn@latest add separator`)**
   - Adaptar aos tokens semânticos do Cordis e atualizar callers se necessário.
6. **Importar e adaptar `kbd` (`bun x --bun shadcn@latest add kbd`)**
   - Alinhar representação visual de atalhos/teclas ao padrão shadcn e revisar os principais usos.
7. **Importar e adaptar `resizable` (`bun x --bun shadcn@latest add resizable`)**
   - Substituir `ResizableSplitPane` na tela principal usando o componente importado do shadcn (`react-resizable-panels`).
8. **Importar e adaptar `scroll-area` (`bun x --bun shadcn@latest add scroll-area`)**
   - Trocar os scrolls nativos ao longo do app pelo `ScrollArea` importado do shadcn.

**Validação visual (Fase 1):**
- Vídeo + screenshots de: tooltips nos cantos/bordas (com seta), toasts em `top-center` com botão de fechar e estilo glass, drag do slider no player de áudio, resize dos painéis principais, scroll dentro das listas/biblioteca.

---

## Fase 2 — Bugs Rápidos e Polimento de Interação

1. **Ícone na desinstalação Windows / NSIS** (`uninstall-no-icon.png`)
   - Configurar `uninstallerIcon` / `MUI_UNICON` em `apps/ui/src-tauri/tauri.conf.json` (e/ou `installer-hooks.nsh`).
2. **Vazamento inferior no `FolderCard`** (`leake-below-preview-card.png`)
   - Em `apps/ui/src/components/ui/folder-card.tsx`, impedir que as miniaturas inclinadas (`rotate-5`, `h-17`, `top-2.5`) vazem abaixo da borda inferior do card `h-20`, mantendo o leque visível para cima no hover.
3. **Bug de swap consecutivo no Roteiro de Culto**
   - Investigar e corrigir a causa raiz do comportamento em que, ao fazer dois swaps em seguida, o segundo reverte e depois avança.
4. **Feedback tátil nos botões Blackout / Ocultar / Congelar**
   - Melhorar a animação de clique/pressão (escala, elevação/sombra, borda) para dar sensação real de botão pressionado.
5. **Strip de slides: borda do primeiro item + animação estilo Dock macOS** (`touching-border.png`, `not-quite-there-slide-animation.png`)
   - Adicionar respiro/padding para o primeiro slide não encostar na borda ao ativar.
   - Ajustar a curva e duração da expansão inspirada no Dock do macOS (um pouco mais lenta e fluida).

**Validação visual (Fase 2):**
- Vídeo + screenshots de: hover no `FolderCard`, dois swaps consecutivos no Roteiro de Culto, cliques em Blackout/Ocultar/Congelar, navegação no strip de slides (primeiro slide + transição para slides vizinhos).

---

## Fase 3 — Animações, Consistência Visual e Fila de Alertas

1. **Animação de troca entre abas (`Roteiro` / `Letras` / `Imagens` / `Vídeos` / `Áudio` / `Arquivos`)** (`no-smooth-animation.png`)
   - Investigar a causa raiz da regressão de fluidez e restaurar uma transição suave entre os tipos.
2. **Organização, estilo e animação da barra de itens fixados (Pinned)** (`style-not-consistent.png`)
   - Remover os cards com cores diferentes ao redor dos elementos fixados.
   - Unificar a organização/posição entre o menu e o Roteiro de Culto (hoje em lados opostos).
   - **Melhorar a animação ao fixar/adicionar um novo item** na barra da tela inicial para ficar suave e satisfatória (sem saltos bruscos de layout).
3. **Fila de alertas empilhada (stack no hover)** (`alertas-in-queue.png`)
   - Pesquisar no registry do shadcn se há componente compatível ou compor sobre o padrão de pilha (`sonner`/stack).
   - Substituir o indicador estático `+2 NA FILA` por visualização empilhada que expande ao passar o mouse.

**Validação visual (Fase 3):**
- Vídeo + screenshots de: troca rápida entre as 6 abas, adicionar/remover/reordenar itens fixados na barra inicial, disparo de 3+ alertas e hover na pilha de alertas.

---

## Fase 4 — Funcionalidades de Domínio (Pesquisa Holyrics + Arquitetura)

1. **Papel de parede dedicado vs Fundo de Louvor**
   - Basear no mapeamento de `holyrics-source/` (`DISPLAY_WALLPAPER` + `WALLPAPER_IMAGE64`).
   - Implementar `theme.wallpaper`, botão dedicado de plano de fundo e ação de botão direito em imagem ("Definir como fundo atual").
   - Corrigir a confusão atual onde definir uma imagem como fundo sobrescreve o fundo global de todas as músicas.
2. **Fullscreen automático em monitores secundários ao projetar**
   - Mapear exatamente o comportamento do Holyrics em `holyrics-source/`, comparar com a gestão atual das janelas `projector`/`stage` no Cordis e alinhar o comportamento.
3. **Telão Remoto para OBS (Servidor Web)**
   - Na aba de Controle Remoto, expor URL acessível na rede local (além de `localhost`).
   - Adicionar a opção **Telão Remoto** junto de Púlpito (Pastor) e Operador Remoto para uso em cenas do OBS.

**Validação visual (Fase 4):**
- Vídeo + screenshots do fluxo de definir papel de parede, limpar projeção, abrir Telão Remoto via rede local e testar alternância de estados.

---

## Fora de escopo / Adiado (conforme `docs/notes/notes.md`)

- Transições configuráveis entre slides (`docs/plans/slide-transitions.md`)
- Divisão inteligente de músicas em slides e repetições `1x`/`2x` (`docs/plans/song-auto-split.md`)
- Chrome Modern Web Guidance
- Vazamento de áudio e som dividido
- Preview de áudio (retorno no fone)
- Padrão obrigatório para hooks (`use*Options` / `use*Return`)
- Integração com Lumikit SHOW (DMX / Iluminação)
