# Memória de Issues Conhecidas

> Leia antes de auditar para não redescobrir o que já foi corrigido — e para saber onde procurar **regressão**. Auditorias antigas são evidência histórica, não estado atual: confira o código de hoje antes de reportar.

## 1. Auditorias e planos anteriores relevantes

| Documento | O que cobre | Como usar |
| --- | --- | --- |
| [`docs/audits/ux-screen-audit.md`](../ux-screen-audit.md) | Auditoria tela a tela do console: clareza em 5s, contexto, ruído, fricção, cortes/mudanças; padrões sistêmicos (entries duplicados, deletes sem confirmação, jargão, falhas silenciosas) | Compare se os problemas abertos ainda existem; vários recomendam REMOVE/MOVE/ADD |
| [`docs/audits/rules-semantic-bugs.md`](../rules-semantic-bugs.md) | Bugs semânticos que compilam: stale closure, URLs hardcoded, no-op em botão habilitado, fallback silencioso | Maioria marcada `[FIXED]`; são candidatos a **regressão** |
| [`docs/audits/rules-reality-map.md`](../rules-reality-map.md) | Mapa de realidade de regras/estado referenciado pela auditoria semântica | Útil para localizar código |
| [`docs/audits/component-reusability-report.md`](../component-reusability-report.md) | Duplicação de componentes e recomendações de reuso | Base para achados `DESIGN`/`CONS` de duplicação |
| [`docs/audits/test-effectiveness-audit.md`](../test-effectiveness-audit.md) | Qualidade/lacunas dos testes | Base para `TESTGAP` |
| [`docs/audits/ux-action-plan.md`](../ux-action-plan.md) | Plano de ação UX derivado da auditoria de telas | Veja o que já foi feito vs. pendente |
| [`docs/RECURRING_ISSUES.md`](../../RECURRING_ISSUES.md) | 11 categorias recorrentes + checklists (DnD, catch silencioso, overflow 1024, paridade mobile, trash, motion…) | Checklist obrigatório de todos os agentes |
| [`docs/DESIGN.md`](../../DESIGN.md) | Contrato visual e checklist pré-voo | Régua para `DESIGN`/`A11Y` |
| [`docs/FLOWS.md`](../../FLOWS.md) / [`BUSINESS_RULES.md`](../../BUSINESS_RULES.md) | Jornadas e regras `BR-*` | Régua de comportamento correto |

## 2. Críticos históricos já corrigidos (não reporte sem regressão)

Da `rules-semantic-bugs.md`, todos marcados `[FIXED]`:

1. **Stale closure no save da Automação** — `AutomationModal.tsx` sobrescrevia `flows` com valor velho e revertia o grafo após `PUT`. Procure o mesmo anti-padrão (`setState(next); await save(stateVelho)` / save construído com closure antiga) em outros modais e formulários.
2. **URLs `localhost:4040` hardcoded** em HTTP/WS/broadcast, quebrando remotos LAN. Solução: derivar de `window.location`. Procure qualquer URL/host/porta fixa remanescente.
3. **Quick Text / `TEXT` invisível no Broadcast** por `mode === 'EMPTY'` suprimir render. Procure gates de render que descartam tipos/mode.
4. **Instalador Bíblico falsificado** (clone do ACF sob qualquer ID) e versão dupla duplicando texto quando não instalada. Procure fallbacks silenciosos que trocam identidade de dados.
5. **Botão "Projetar" habilitado para tipos não suportados no remote** (no-op sem `else`). Procure ações sem branch de falha/feedback.

(Há outros achados HIGH/MEDIUM no mesmo documento — leia o arquivo inteiro se sua fatia cruza regras/estado.)

## 3. Dívida recorrente ainda aberta documentada no `RECURRING_ISSUES.md`

Confira no código atual e reporte **com ocorrências novas/ainda vivas**, citando linhas de hoje:

- **~10 sítios de `.catch(() => {})` silenciosos** em `apps/`, `slices/`, `packages/` — categoria `ERR`/`LOG`.
- **~70 `strokeWidth={1.75}` mortos em ~36 arquivos** (o adaptador trava 1.5 e descarta a prop) — `DESIGN`.
- **~33 arquivos com `addEventListener` manual** vs. apenas 3 usando `@reactuses/core` — `PERF`/higiene (só reporte se houver bug de cleanup; estilo puro é LOW).
- **Arquivos acima do limite de linhas:** `useMarqueeSelection.ts` (231), `TopBarToolSlots.tsx` (220), `useLiturgyController.ts` (219), `LiturgyRoteiroTab.tsx` (202).
- Categorias `[PARTIAL]`/`[UNDOCUMENTED]`: overflow de barras fixas em 1024px; paridade desktop↔mobile; DnD com desmontagem no meio do drag; ciclo de vida de trash/pastas/pôsteres de vídeo; tamanho de bundle.

## 4. Padrões de defeito que esta auditoria quer caçar (lentes do operador)

- Ação que **parece funcionar** (fecha modal, mostra toast positivo) mas não persistiu/não propagou.
- **Dois cliques** no mesmo botão primário gerando recurso/POST duplicado.
- Tela que **trava em loading** quando a query falha porque só trata sucesso.
- **Mensagem de erro técnica** em português misto ou que não diz o que fazer.
- **Estado de conexão** ("Reconectando...") que não informa se o telão está congelado ou se há retry.
- **Indicadores duplicados** do mesmo estado live (borda verde + badge + pulso) contra o DESIGN.
- **Controle habilitado** que não faz nada para o contexto/tipo/item atual.
- **Persistência que sobrescreve** alteração concorrente (config, grafo DAG, roteiro, keybindings).
- **Feedback destrutivo ausente** (delete imediato sem confirmação e sem lixeira).
- **Paridade:** builder de slide ou formatação de referência duplicado no remote/projetor em vez de helper/`ProjectorScreen`.

## 5. Como registrar regressão vs. nova ocorrência

- Use `Categoria` normal e no campo **Relacionado** escreva `REGRESSÃO de docs/audits/rules-semantic-bugs.md#1` (ou `RECURRING #8`).
- Se for apenas o mesmo padrão em outro arquivo, é **nova ocorrência** do padrão, não regressão do caso corrigido: relacione como `PADRÃO: stale-closure-save`.
- Não copie a contagem histórica (ex.: "70 arquivos") como achado sem recontar com `rg` no código de hoje.
