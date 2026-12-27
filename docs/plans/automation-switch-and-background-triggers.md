# Plano — Nó `SWITCH`, Condições de Fundo e Testes de Integração de Automação

> Origem: alinhamento de arquitetura desacoplada para automações de iluminação/cenas (ex.: Lumikit via `ACTION_HTTP POST` genérico sem acoplamento ao protocolo do fabricante).

## 1. Objetivo

Permitir fluxos limpos e desacoplados como:

```text
ON_ITEM_SELECT / ON_BACKGROUND_CHANGE
  → SWITCH (backgroundName)
      ├─ contains "azul"    → POST http://<host>/cena/12
      ├─ contains "dourado" → POST http://<host>/cena/15
      ├─ contains "vermelho"→ POST http://<host>/cena/18
      └─ default            → POST http://<host>/cena/padrao
```

Sem precisar encadear uma teia de nós `CONDITION` (`true`/`false`), e mantendo autocomplete híbrido para campos finitos e dinâmicos.

---

## 2. Novos Campos, Gatilho e `showWallpaper`

### 2.1 Campos de condição (`dag-condition-evaluator.ts` + `automation-field-catalog.ts`)
- `backgroundName` *(texto livre + sugestões opcionais)*: nome/título legível do arquivo de mídia de fundo quando `state.background.source` for `/api/media/stream/<id>`, com fallback para o próprio `source` (ex.: `#0F172A` ou URL externa).
- `backgroundSource` *(texto livre)*: valor bruto de `state.background.source`.
- `backgroundType` *(select finito)*: `image` | `video` | `color`.
- `title` *(texto livre + sugestões opcionais)*: `state.foreground.title` isolado (sem misturar referência e letra, diferente de `tag`).
- `outputControl`: adicionar `showWallpaper` nas opções válidas (paridade com `F3`).

### 2.2 Novo gatilho
- `ON_BACKGROUND_CHANGE`: disparado quando `state.background.type` ou `state.background.source` muda em relação a `previousState`, mesmo sem trocar de música/item.

### 2.3 Ação interna FSM (`ACTION_FSM`)
- Adicionar `showWallpaper` em `outputControlTarget` para permitir ligar/desligar o papel de parede dedicado por automação.

---

## 3. Nó `SWITCH` (Contrato, Runner e UI)

### 3.1 Schema Zod (`automation-contracts.ts`)
- Novo `kind`: `'SWITCH'`.
- Novo `switchConfig`:
  - `field`: string (mesmos campos de `CONDITION_FIELD_CATALOG`)
  - `cases`: array ordenado de `{ id: string; label?: string; operator: ConditionOperator; value: string }`
- Aresta (`AutomationEdge`):
  - Adicionar `switchCaseId?: string` (ID de um item em `cases` ou `'default'`).

### 3.2 Semântica de execução (`dag-runner.ts`)
- Avalia `cases` **em ordem** (*first-match-wins*).
- O primeiro caso verdadeiro define `matchedCaseId = case.id`; se nenhum casar, `matchedCaseId = 'default'`.
- Segue apenas arestas cuja `switchCaseId === matchedCaseId` (ou `conditionOutcome === 'always'`).
- Registra no `ExecutionTraceStep` qual caso casou (`output: { matchedCaseId, actualValue, expectedValue }`) para inspeção no histórico visual.

### 3.3 Autocomplete híbrido (UI)
- **Campo (`field`):** dropdown tipado a partir de `CONDITION_FIELD_CATALOG`.
- **Valor (`value`) em campos finitos (`mode`, `outputControl`, `backgroundType`):** dropdown com opções exatas.
- **Valor (`value`) em campos dinâmicos (`backgroundName`, `title`, `content`, `tag`):** input de texto livre com sugestões opcionais (não obrigatórias):
  - Sugestões estáticas do catálogo (`CAPA`, `Aleluia`, `Salmos`).
  - Sugestões leves do acervo local (ex.: nomes dos fundos cadastrados em mídia quando `field === 'backgroundName'`).

---

## 4. Estratégia de Testes de Integração

Além de testes unitários (`dag-condition-evaluator.test.ts` e `automation-contracts.test.ts`), criar suíte dedicada em `slices/automation/daemon/__tests__/automation-integration.test.ts` usando **servidor HTTP local efêmero (`Bun.serve({ port: 0 })`)** e roteador/runner reais:

1. **Fluxo completo por cor do fundo (`ON_ITEM_SELECT` → `SWITCH` → `ACTION_HTTP POST`):**
   - Resolve `backgroundName` de um fundo `/api/media/stream/<id>` para `fundo-azul-worship.mp4`.
   - Dispara `POST` real para o servidor efêmero e valida **método**, **URL**, **headers** e **body JSON** recebidos.
   - Confirma o registro no `getHistory()` com `matchedCaseId`, `status: 'success'` e `durationMs >= 0`.
2. **Roteamento múltiplo & `default` (first-match-wins):**
   - Grafo com 4 casos (`azul`, `dourado`, `vermelho`, `default`).
   - Testa match na 1ª regra, match em regra intermediária, sobreposição (garante apenas o primeiro ramo) e fallback para `default` quando nenhuma regra casa.
3. **Gatilho `ON_BACKGROUND_CHANGE`:**
   - Trocar apenas o fundo mantendo o mesmo slide/música dispara o fluxo.
   - Atualizar slide mantendo o mesmo fundo **não** dispara `ON_BACKGROUND_CHANGE`.
4. **Webhook de entrada ponta a ponta (`POST /api/automation/webhook/<id>`):**
   - Requisição HTTP real passando por `automation-router.ts` → `DagRunner` → `ACTION_HTTP` (mock server) + `NOTIFY_OPERATOR` + `ACTION_FSM`.
   - Valida resposta HTTP, rejeição de webhook inexistente/desativado e payload salvo no trace.
5. **Resiliência e falhas reais de rede:**
   - Resposta HTTP `500` do destino: registrada como `status: 'error'` no trace sem abortar ramos irmãos.
   - Timeout real (`timeoutMs: 80` contra rota que dorme `300ms`): falha controlada por `AbortController` e registrada no histórico.
6. **Fallback de nome de mídia:**
   - Quando o ID de `/api/media/stream/<id>` não existir no repositório de mídia, `backgroundName` faz fallback seguro para o próprio `source` sem lançar erro.

---

## 5. Fora de escopo neste plano

- Templates/variáveis dinâmicas (`{{backgroundName}}`, `{{title}}`) dentro de `ACTION_HTTP`.
- Integração acoplada/nativa com Lumikit SHOW (ver [`lumikit-integration-and-global-toasts.md`](lumikit-integration-and-global-toasts.md)).
