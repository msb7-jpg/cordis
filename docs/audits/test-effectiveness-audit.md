# Auditoria de Efetividade de Testes & Integração CLI

Registro vivo dos bugs reais, anti-padrões de teste e lacunas de cobertura encontrados durante a revisão da suíte do Cordis.

**Data de início:** 2026-12-25  
**Escopo inicial:** 62 arquivos de teste (59 `bun test` / 391 testes em 3,07s + 3 E2E Playwright) + revisão completa CLI ↔ Daemon.  
**Padrão adotado:** `.agents/rules/testing.md` (F.I.R.S.T., comportamento observável, matriz Happy/Sad/Edge, integração real).

---

## 1. Bugs reais descobertos (mascarados por mocks ou falta de edge cases)

| ID | Área | Problema encontrado | Status | Correção / Referência |
|---|---|---|---|---|
| **TEST-BUG-01** | CLI `bible quick` | Chamava `GET /api/bible/quick?ref=...`, inexistente (rota real é `/api/bible/lookup`). O fallback `200 'Cordis Daemon Active'` fazia a CLI quebrar no `response.json()`. | **Corrigido** | `apps/daemon/src/cli/content-commands.ts`, coberto por `cli-integration.test.ts` |
| **TEST-BUG-02** | CLI `stage alert` | Enviava `{ text, position: 'BOTTOM', ... }` e lia `{ id, text }`, mas `stage-router.ts` lê `{ label, message, style, position: 'bottom'\|'top', durationSeconds }` e retorna `{ ok, data, state }`. | **Corrigido** | `apps/daemon/src/cli/system-commands.ts`, coberto por `cli-integration.test.ts` |
| **TEST-BUG-03** | CLI `stage countdown` | Chamava `POST /api/stage/countdown` (rota real é `POST /api/stage/timer`). Com `"abc"`, enviava `300` no body mas imprimia `(NaNs)`. Sem validação de faixa `[1, 86400]`. | **Corrigido** | `apps/daemon/src/cli/system-commands.ts`, coberto por `cli-integration.test.ts` |
| **TEST-BUG-04** | CLI `stage message` | Chamava `POST /api/stage/message` com `{ text, urgent, durationSeconds }` (rota real é `POST /api/stage/pastor-message` com `{ message, level }`). | **Corrigido** | `apps/daemon/src/cli/system-commands.ts`, coberto por `cli-integration.test.ts` |
| **TEST-BUG-05** | Daemon `router.ts` | Rotas `/api/*` desconhecidas caíam no fallback `200 'Cordis Daemon Active'`, mascarando erros 404 da CLI e de clientes HTTP. | **Corrigido** | `apps/daemon/src/api/router.ts` agora retorna `404 JSON` para `/api/*` |
| **TEST-BUG-06** | Media Router | `GET /api/media/:id` não aplicava `decodeURIComponent`, ao contrário de `DELETE`, `stream` e `thumb`. IDs com espaços/caracteres escapados davam 404. | **Corrigido** | `slices/media/daemon/routes/media-router.ts`, coberto por `cli-integration.test.ts` |
| **TEST-BUG-07** | CLI `media bg` | Enviava `source: mediaResult.data.path` (caminho local de disco) em `SET_BACKGROUND` em vez da URL HTTP `/api/media/stream/:id`. | **Corrigido** | `apps/daemon/src/cli/system-commands.ts`, coberto por `cli-integration.test.ts` |
| **TEST-BUG-08** | CLI erros `--json` | `handleGotoSlide`, `song search/play`, `bible quick/search`, `liturgy *`, `stage *`, `media bg`, `automation get/node` e `cli.ts` (`parseArgs`/comando desconhecido) davam `console.error` puro ignorando `--json`. | **Corrigido** | `exitWithCliError` exportado e padronizado em `apps/daemon/src/cli/*.ts` e `cli.ts` |
| **TEST-BUG-09** | CLI parsing numérico | `parseInt` aceitava `"2abc"` como `2` e permitia negativos em `goto`, `song play` e `stage countdown`. | **Corrigido** | `parseStrictNonNegativeInt` em `apps/daemon/src/cli/client.ts` |
| **TEST-BUG-10** | CLI resposta 200 não-JSON | `requestApi` não capturava falha de `JSON.parse` em respostas 2xx, estourando stack trace em vez de código estruturado. | **Corrigido** | `INVALID_RESPONSE` em `apps/daemon/src/cli/client.ts`, coberto por `cli.test.ts` |
| **TEST-BUG-11** | FSM `fsm-reducer.ts` | `NAV_GOTO` com `NaN` gravava `NaN` em `slideIndex` (`Math.max(0, Math.min(NaN, max)) === NaN`), corrompendo navegações seguintes. `PRESENT_ITEM` não fazia clamp de `slideIndex` fora do limite. | **Corrigido** | `packages/core/src/fsm/fsm-reducer.ts`, coberto por `fsm.test.ts` |
| **TEST-BUG-12** | `obs-client.test.ts` | Teste de erro chamava `expect(client.sendRequest('SetCurrentPreviewScene', {})).rejects.toThrow()` **sem `await`** e para um `requestType` não mockado (o mock só tratava `ErrorSimulated`, que nem faz parte da união tipada). | **Corrigido** | `slices/automation/daemon/__tests__/obs-client.test.ts` agora mocka e aguarda erro real `600` em `SetCurrentPreviewScene` |
| **TEST-BUG-13** | `dag-runner.ts` (`ACTION_HTTP`) | Respostas HTTP `4xx`/`5xx` (ex.: `500`) retornam `output: { status: 500, ok: false }` mas o passo era contabilizado como `status: 'success'` (`trace.errors === 0`). | **Corrigido** | `slices/automation/daemon/dag-runner.ts` agora lança erro `HTTP <status>` para `!response.ok`, marcando step `error` e incrementando `trace.errors` |
| **TEST-BUG-14** | `CliConfigRepository` & `RemoteAuthManager` | No boot, ambos usavam `enabled: autoStart ? enabled : false`. Se o usuário ligasse o switch **"Iniciar junto com o aplicativo (Startup)"** (`autoStart: true`) sem clicar no botão Power (ou pausasse na sessão anterior), o serviço **não** iniciava ligado no próximo boot. | **Corrigido** | `enabled = autoStart` no boot em ambos + suíte `apps/daemon/src/__tests__/cli-autostart-integration.test.ts` |
| **TEST-BUG-15** | `RemoteAuthManager.saveConfig` | Persistência não atômica (`writeFileSync` direto) e `catch {}` silencioso engolindo erros de gravação/leitura. | **Corrigido** | `slices/remote/daemon/remote-auth.ts` agora grava via `.tmp` + `renameSync` e registra warnings com `createLogger` |

---

## 2. Anti-padrões de teste encontrados & status

### Corrigidos nesta rodada (Fase 1)
- **Ausência de teste de integração real CLI ↔ Daemon:** criado `apps/daemon/src/__tests__/cli-integration.test.ts` com `Bun.serve({ port: 0 })`, `createApiRouter`, `createWebSocketHandler`, clientes WS reais (`operator`/`projector`), tempdir isolado e matriz Happy/Sad/Edge.
- **Portas fixas eliminadas:** `cli.test.ts` (`4991`), `dag-runner.test.ts` (`4567`) e `obs-client.test.ts` (`4499`) migrados para `port: 0`.
- **Temp files fixos migrados para `mkdtempSync`:** `router.test.ts`, `dag-runner.test.ts`, `liturgy-router.test.ts`, `cli-config-repository.test.ts`.
- **Estado compartilhado entre testes limpo:** `operatorCount` e `cliConfigRepo` resetados em `router.test.ts`; `httpRequestsReceived` zerado em `dag-runner.test.ts`.
- **Loops `while` sem limite eliminados:** `obs-client.test.ts` agora usa `waitForConnected` com timeout explícito e `try/finally` com `client.dispose()`.
- **Assertions fracas fortalecidas:** `dag-runner.test.ts` (verifica `errors === 1` e `status === 'error'` + adicionados HTTP `500`, regex inválida e ciclo); `liturgy-router.test.ts` (verifica título não vazio, `403` sem nonce, `400` texto vazio).
- **Acoplamento interno React removido:** `song-search-list.test.tsx` deixou de invocar `SongSearchList({...})` e inspecionar `element.props.children[0]`.
- **E2E menos frágil:** `operator-console.e2e.ts` removeu `waitForTimeout(150)` e `if (secondThumb.count() > 0)`.

### Corrigidos na Fase 2
- **Auto-start real CLI ↔ Controle Remoto:** criado `apps/daemon/src/__tests__/cli-autostart-integration.test.ts` testando boot desligado (`autoStart: false, enabled: true`), boot ligado (`autoStart: true, enabled: false`), bloqueio imediato ao desligar ao vivo via `PUT /api/cli/config` e `PUT /api/remote/config`, e confirmação de que `cordis` falha com `CLI_DISABLED` quando desligado.
- **Todos os 6 temp files fixos restantes migrados para `mkdtempSync`:** `keymap-repository.test.ts`, `liturgy-repository.test.ts`, `media-repository.test.ts`, `display-repository.test.ts`, `pptx-extractor.test.ts`, `pptx-renderer.test.ts` (zero temp files fixos restantes no repo).
- **Código morto removido:** `AUTOMATION_SUBCOMMANDS` duplicado removido de `apps/daemon/src/cli/system-commands.ts`.
- **Assertions `.toBeDefined()` endurecidas** em `liturgy-repository.test.ts` e `media-repository.test.ts`.

### Backlog pendente (próximas rodadas)
- **Assertions `.toBeDefined()` fracas restantes (revisar):**
  - `apps/ui/src/core/network/__tests__/http-client.test.ts`
  - `slices/bible/daemon/__tests__/bible-repository.test.ts`
- **`apps/daemon/src/cli/automation-commands.ts`:** está acima do limite ideal de 300 linhas (335 linhas antes do ajuste).
- **Testes de UI (12 arquivos `.test.tsx` apenas com `renderToString`):**
  - Avaliar se vale aprovar dependência de teste interativo (ex.: `happy-dom` + `@testing-library/react`) ou ampliar a cobertura E2E Playwright para interações críticas (clique/duplo clique/teclado/Signals).
- **`e2e/automation.e2e.ts`:** ainda ramifica entre `entryCount > 0` e estado vazio porque o servidor de dev reutiliza estado persistido; ideal isolar o estado de teste ou disparar um fluxo antes de abrir a aba Histórico.
- **`slices/liturgy/ui/__tests__/liturgy-phase5.test.tsx`:** sobrescreve `globalThis.window` (restaura no `afterAll`); ideal injetar dimensões de viewport via parâmetro ou helper.
- **E2E CLI ↔ UI no browser:** adicionar spec Playwright que abre a janela do operador, executa comando CLI (`bun apps/daemon/src/cli.ts ...`) e confirma a atualização visual em tempo real via WebSocket.
- **Gap pré-existente em `docs/BUSINESS_RULES.md:41`:** `ForegroundLayerSchema` ainda não é validado em runtime no `fsm-router.ts` nem no `ws-handler.ts`.
