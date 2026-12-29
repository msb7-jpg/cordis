---
name: ui-motion-perf
description: "Profiling de FPS e animações via CDP (Chrome DevTools Protocol), diagnóstico de jank/frames pulados, comparação dev vs produção e catálogo de causas raiz de UI/motion no Cordis."
---

# Profiling de FPS e Animações (`ui-motion-perf`)

Playbook prático para investigar animações travadas, jank, remount flicker, saltos de layout e cliques lentos no Cordis **com dados reais antes de alterar código**.

---

## 1. Quando usar

- Uma animação parece com FPS baixo, "pulando frames" ou com leve travada no início.
- Troca entre abas/modais remonta textos ou elementos que não mudaram de posição.
- Cliques rápidos em listas/menus parecem lentos ou perdem estado.
- Ícones/botões giram antes da hora, param de repente ou causam repintura.

---

## 2. Regras de Ouro do Diagnóstico (Meça antes de corrigir)

1. **Nunca culpe `backdrop-filter` ou a animação no chute.** Rode o benchmark CDP primeiro e compare:
   - `LayoutDurationMs` / `RecalcStyleMs` (CSS/layout)
   - `ScriptDuration` (`ScriptMs` — JavaScript/React)
   - Sequência real de deltas de `requestAnimationFrame` (`seq`, `avgMs`, `maxMs`, `over22`)
2. **Sempre use clique nativo in-page (`el.click()`)** ao medir `rAF` no Playwright. O `locator.click()` do Playwright inclui checks de actionability que contaminam os primeiros frames.
3. **Sempre teste em build de produção (`vite build` + `vite preview`) antes de simplificar uma animação.**
   - No modo dev, `jsxDEV`, `logComponentRender` e `validateProperty` frequentemente geram picos falsos de **60–120ms** no frame 1 que desaparecem completamente em produção (`16.7ms`, `60 FPS`, `0` frames > 22ms).
4. **Use o `Profiler` de CPU do CDP (`Profiler.start`/`stop`)** para descobrir quais componentes do app estão re-renderizando durante um clique (caminhe os pais das amostras filtrando `localhost` e ignorando `node_modules`).
5. **Isolamento A/B:** desative uma variável por vez (`backdropFilter = 'none'`, `layoutId`, `width` animado) e compare os mesmos números.

---

## 3. Script mínimo de Profiling CDP (`rAF` + métricas)

```js
const client = await page.context().newCDPSession(page);
await client.send('Performance.enable');

const before = (await client.send('Performance.getMetrics')).metrics;
const stats = await page.evaluate(async () => {
  const deltas = [];
  let last = performance.now();
  let running = true;
  const loop = now => {
    deltas.push(now - last);
    last = now;
    if (running) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  await new Promise(resolve => requestAnimationFrame(resolve));
  document.querySelector('[data-target]')?.click();
  await new Promise(resolve => setTimeout(resolve, 420));
  running = false;
  const samples = deltas.slice(1);
  return {
    frames: samples.length,
    avgMs: +(samples.reduce((sum, val) => sum + val, 0) / samples.length).toFixed(1),
    maxMs: +Math.max(...samples).toFixed(1),
    over22: samples.filter(val => val > 22).length,
    seq: samples.slice(0, 12).map(val => +val.toFixed(0)),
  };
});
const after = (await client.send('Performance.getMetrics')).metrics;
```

**Critério de aprovação em produção (`vite preview`):**
- `avgMs` ~ `16.7ms` (60 FPS)
- `maxMs` < `22ms`
- `over22: 0`

### Comparação obrigatória Dev vs Produção

```bash
bun --cwd apps/ui run build
(cd apps/ui && bun x vite preview --port 4173 --strictPort >/tmp/cordis-preview.log 2>&1) &
PREVIEW_PID=$!
for i in $(seq 1 25); do curl -sf http://localhost:4173/ >/dev/null && break; sleep 0.2; done
# rodar o script CDP apontando para http://localhost:4173/
kill $PREVIEW_PID 2>/dev/null || true
```

*(Evite `pkill -f "vite preview..."`, pois ele pode matar o próprio shell do comando.)*

---

## 4. Catálogo de Causas Raiz Conhecidas no Cordis

| Sintoma | Causa Raiz | Solução Canônica |
|---|---|---|
| Slide/card cresce e sobe em `0ms` enquanto cor/sombra animam devagar | No Tailwind v4, `translate-*` e `scale-*` compilam para propriedades CSS individuais (`translate`, `scale`), **não** `transform`. | Liste `translate,scale` explicitamente na transição (ex.: `transition-[transform,translate,scale,opacity,border-color,box-shadow]`). |
| Travada/piscada ao trocar entre duas abas com o mesmo layout (ex.: `Púlpito` ↔ `Operador` no QR Code) | `<PresencePanel contentKey={tabId}>` desmonta e remonta o DOM inteiro mesmo com textos/botões na mesma posição. | Use `contentKey` pelo **modo estrutural de layout** (ex.: `isScreensTab ? 'screens' : 'qr'`) e anime só o elemento interno que muda com `BlurReveal`. |
| Itens "pulam" ou colapsam bruscamente no fim da saída (ex.: fila de alertas, atalhos fixados) | `gap-*` no flex container pai entre irmãos animados permanece ativo até o unmount e então salta para `0`. | Remova `gap-*` do pai e coloque o espaçamento (`pt-*`, `pb-*`, `pl-*`) **dentro** do filho animado. |
| Cliques rápidos em listas/menus parecem lentos ou perdem cliques | Falta de atualização otimista; ou `useSettingsQuery()` inteiro sem `select` re-renderizando `OperatorView` e modais fechados **2× por clique** (`onMutate` + `onSuccess`). | Use `useSettingsSelect(selector)` com `notifyOnChangeProps: ['data']`, update otimista síncrono antes do `await`, e evite `setQueryData` redundante no `onSuccess` quando o payload é idêntico. |
| Popover/menu salta para o lado ao adicionar/remover itens | Botão gatilho (`+`) posicionado **depois** da lista dinâmica. | Fixe o gatilho na **esquerda** para que o popover permaneça em `deltaX: 0.00px` e os ícones expandam para a direita. |
| Sombra animada pesa durante glides de `ReorderList` | `yOffset.on('change', ...)` disparando `animate(boxShadow)` em CPU mesmo fora de arraste. | Aplique `shadow-xl` via classe CSS apenas quando `isDragging` for `true`. |
| Ícone de recarga gira antes de confirmar no modal ou para bruscamente | `spinCount` incrementado no `onClick` ou uso de CSS `animate-spin` que volta a `0°` ao desligar. | Use `RefreshButton` + `useSmoothSpin`: `spinOnClick={false}` + `isLoading` em ações protegidas por confirmação; desaceleração suave até o próximo múltiplo de `360°`. |
| Card/menu com vidro pesado ao animar filhos | Falta de isolamento de camada compositora no painel com `.glass-menu`. | Use `will-change-transform` e `contain: layout paint` no `PopoverMenu` e `will-change-transform` nas linhas animadas. |
| Card "pisca", clareia ou parece ir "para frente e para trás" ao alternar `default ↔ positive` (mesmo em 60 FPS) | Com `background-color` no `transition-[...]`, o Tailwind v4 interpola em `oklab` entre fundo opaco escuro (`bg-surface`, `α=1`, `L=0.19`) e tint translúcido claro (`bg-live/[0.04]`, `α=0.04`, `L=0.70`), causando pico intermediário de transparência/luminosidade no meio da curva. | Mantenha `background-color` **fora** do `transition-[...]` de `cardVariants` (`transition-[transform,translate,scale,opacity,border-color,box-shadow]`) — ou garanta mesma opacidade nos dois estados — e nunca injete `<LiveIndicator>` antes do título (move o texto lateralmente). |
| Zoom FLIP do `<Lightbox>` pula direto para `scale(1)` sem crescer a partir do card de origem | `restDelta: 0.5` no spring (`mediaModalSpring`) é maior que a variação total de `scale` (ex.: `0.898 → 1.0`, delta `0.102`), fazendo o `motion/react` encerrar `scale` no frame 0. | Não use `restDelta >= 0.1` em springs compartilhados com `scale` — use os defaults do spring (`restDelta: 0.001`) para animar `scale` e `x`/`y` em sincronia a partir do retângulo de origem exato. |
| Ao clicar em outro item (ex.: `Leitura (Cópia) → Contagem`), o destaque salta **para trás** no 1º duplicado antes de ir para o alvo | Um único `lastProjectedItemId` é sobrescrito sincronamente no `onClick` enquanto a requisição HTTP ainda está em voo; o estado anterior deixa de casar com `preferredItemId` e cai no fallback (1ª ocorrência da lista) por 1 frame. | Indexe a preferência **por chave natural** (`preferredByKey[resolveItemNaturalKey(item)] = item.id`), mantendo a seleção do modo anterior intacta até o novo estado chegar via WebSocket. |

---

## 5. Checklist Rápido de Qualidade

- [ ] Animar apenas `transform`, `translate`, `scale`, `opacity` e `filter` (pontual em elementos compactos como `BlurReveal`).
- [ ] Evitar `transition-all` em texto projetado ao vivo (`ForegroundTextDisplay`).
- [ ] Nunca aninhar `<CollapsibleRegion>` dentro de `<AnimatedHeight>` (um único dono da animação de altura).
- [ ] Verificar FPS no build de produção (`vite preview`) antes de remover ou degradar animações.
