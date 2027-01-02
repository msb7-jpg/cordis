# Plano: Inspeção Adversarial de Interface com Subagentes

> **Data:** 2027-01-02
> **Status:** PRONTO PARA EXECUÇÃO — Fase 0 (planejamento + memória + prompts) concluída; ondas de agentes ainda não disparadas.
> **Tipo:** Auditoria estática de código (fase de inspeção, zero alteração de código).
> **Workspace operacional:** [`docs/audits/interface-inspection/`](../audits/interface-inspection/README.md)

---

## 1. Objetivo

Inspecionar a interface do Cordis (`apps/ui`, `apps/broadcast`, `slices/*/ui` e as camadas verticais necessárias) com **múltiplos subagentes especializados**, cada um assumindo como premissa que existe pelo menos um defeito real na sua parcela. O resultado não é uma opinião genérica: é um ledger de achados **ancorados em `arquivo:linha`**, com cenário de reprodução, impacto no culto e direção de correção.

Categorias que todo agente persegue (todas as escolhidas pelo operador):

1. **Inconsistências** de comportamento, rótulos e estados entre telas, desktop e remoto.
2. **Falta de idempotência** em ações do usuário (duplo clique, retry, PUT/POST repetido, salvamento concorrente).
3. **Bugs de concorrência/corrida** (stale closure, respostas fora de ordem, WS × HTTP, optimistic update, timers/listeners).
4. **Falta de logs estruturados** e `catch` silencioso.
5. **Mensagens pouco claras** ou com jargão técnico exposto ao operador.
6. **Violações do [`docs/DESIGN.md`](../DESIGN.md)** (tokens, primitivas, densidade, overflow, motion, acessibilidade, microcopy).
7. **Perda de dados / persistência / lixeira**, **falhas de autorização no remoto/CLI** e **lacunas de teste**.

A inspiração é a auditoria [`rules-semantic-bugs.md`](../audits/rules-semantic-bugs.md): defeitos que **compilam e passam silenciosamente**, mas quebram o fluxo do operador durante um culto ao vivo.

## 2. Escopo

### Dentro do escopo (Fases 1–3)

- Leitura estática de **todas as 13 slices** e dos apps `ui` e `broadcast`.
- Perspectiva **vertical completa da jornada**: UI → hooks/queries → services → rotas daemon → repositório/FSM quando a falha cruza a fronteira.
- Conferência cruzada com `contracts/` (Zod v4), `packages/core/src/fsm/`, `apps/daemon/src/ws/` e persistência JSON/SQLite.
- Leitura de testes unitários e E2E existentes para inferir contrato pretendido e lacunas.
- Uso de `rg`, `read`, `glob`, `git log/show` — comandos **somente leitura**.

### Fora do escopo agora

- **Editar código** (a correção vem em diffs separados, priorizados após a consolidação).
- **Subir servidor, rodar Playwright/CDP ou mutar `cordis.db`/`data/`** — fica para a Fase 4 opcional (§8).
- Re-auditar o que já está marcado `[FIXED]` em auditorias anteriores sem evidência de regressão no código atual.
- Questões de build/release Tauri que não sejam observáveis no código de interface.

## 3. Memória compartilhada (arquitetura)

Subagentes nascem em sessões limpas e não compartilham contexto entre si. A "memória compartilhada" é o diretório versionado [`docs/audits/interface-inspection/`](../audits/interface-inspection/README.md), usada como quadro comum:

```
docs/audits/interface-inspection/
├── README.md            # Protocolo dos agentes (leitura obrigatória)
├── context-pack.md      # Mapa arquitetural, caminhos, comandos, invariantes
├── taxonomy.md          # Categorias, severidade, schema exato do achado
├── known-issues.md      # Auditorias anteriores, dívida conhecida, recorrências
├── board.md             # Roster e status das ondas (escrita só do orquestrador)
├── findings/            # Um arquivo por agente: A01.md … X03.md (shards)
│   └── _template.md
├── inbox/               # Recados entre agentes com nome de arquivo único
└── reports/             # Consolidado final + ledger JSONL (gerado na Fase 3)
```

**Regra de concorrência de escrita:** cada agente escreve **apenas no seu próprio shard** `findings/<ID>.md` e, se necessário, em `inbox/<DE>__PARA_<PARA>-<slug>.md` (nome único). Ninguém edita `board.md`, o ledger ou shards de outro agente. Assim 15 sessões paralelas nunca disputam o mesmo arquivo. A leitura é livre e ampla — inclusive dos shards já concluídos, o que permite aos agentes horizontais detectar padrões repetidos.

## 4. Roster de agentes e ondas

O tamanho dos shards foi balanceado por LOC e coerência de jornada (UI + daemon quando existente).

### Onda 1 — Jornadas centrais do culto (6 agentes)

| ID | Parcela | Caminhos principais |
| --- | --- | --- |
| `A01` | Shell, TopBar, console 3 colunas, janelas, responsividade | `apps/ui/src/App.tsx`, `operator/OperatorView.tsx`, `operator/components/OperatorConsoleColumns.tsx`, `Operator*Modals.tsx`, `OperatorWorkspacePanel.tsx`, `slices/navigation/ui/components/topbar/**`, hooks de janela/monitor/autofit/updater, `display-router.ts` |
| `A02` | Roteiro Litúrgico, notas, texto rápido, ReturnStack | `slices/liturgy/**`, `packages/core/src/fsm/return-stack.ts` |
| `A03` | Músicas: busca, estantes, editor/importador, fundos de louvor | `slices/songs/**` |
| `A04` | Bíblia: studio, lookup, versões/dual, downloader, referências | `slices/bible/**` |
| `A05` | Mídia, player/equalizer, thumbnails, pastas, arrasto, lixeira | `slices/media/**`, `slices/trash/**` |
| `A06` | Projetor, Live Strip, Controles de Saída, Stage e Broadcast | `apps/ui/src/projector/**`, `slices/navigation/ui/components/{projector,live-strip}/**`, `slices/stage/**`, `apps/broadcast/**` |

### Onda 2 — Superfícies secundárias e sistema (6 agentes)

| ID | Parcela | Caminhos principais |
| --- | --- | --- |
| `A07` | Remotes LAN, pareamento, token gate, autorização | `slices/remote/**`, `apps/ui/src/remote/**` |
| `A08` | PPTX/PDF: conversão, slides, fallback, rerender | `slices/pptx/**`, `operator/components/Pptx*.tsx` |
| `A09` | Automação — editor DAG: canvas, nós, inspetores, persistência | `slices/automation/ui/components/{canvas,nodes,inspectors}/**`, hooks do modal/canvas, `automation-repository.ts`, handlers de grafo no `automation-router.ts` |
| `A10` | Automação — runtime: runner, condições, HTTP, OBS/Lumikit, histórico | `slices/automation/daemon/**` (exceto repositório do grafo), `components/{history,integrations}/**`, playback/toasts |
| `A11` | Configurações/topbar slots, Diagnóstico, CLI, Keymap, Temas, Tour | `system-modals/**`, `theme-studio/**`, `slices/keymap/**`, `core/tour/**`, settings/cli routers e queries, `cli-access-guard.ts` |
| `A12` | Importação do Holyrics (detect/scan/apply) | `slices/holyrics-import/**` |

### Onda 3 — Horizontais (3 agentes, leem os shards das ondas 1–2)

| ID | Lente | Caminhos principais |
| --- | --- | --- |
| `X01` | Design System, tokens, primitivas, a11y, microcopy visual | `apps/ui/src/components/ui/**`, `index.css`, `lib/utils.ts` + varredura em todos os `slices/*/ui` |
| `X02` | Estado, sync, rede, concorrência, idempotência, FSM | `core/{sync,query,network}/**`, `packages/core/src/fsm/{fsm-reducer,fsm-engine,commands,screen-state}.ts`, `apps/daemon/src/ws/**`, `fsm-lifecycle.ts`, `fsm-router.ts` |
| `X03` | Erros, logs, mensagens, feedback, confirmações, 4 estados | `core/errors/**`, `core/dialog/**`, `core/platform/client-log.ts`, `useAsyncAction.ts`, `useOperatorToastBridge.ts`, `packages/core/src/logger/**`, `file-log-writer.ts` + varredura de `catch`/`toast`/`throw`/rotas |

Os prompts prontos para colar em cada subagente ficam em [`prompts/`](../audits/interface-inspection/prompts/), um arquivo por ID.

## 5. Protocolo de execução

### Fase 0 — Preparação (concluída neste plano)

1. Mapear estrutura, docs de verdade e auditorias anteriores.
2. Criar contexto, taxonomia, quadro, template e shards.
3. Escrever os 15 prompts.

### Fase 1 — Onda 1 (6 agentes em paralelo)

1. O orquestrador (esta sessão ou outra) dispara cada prompt de `prompts/A0x.md` com a tool `subagent` (`agent: "general"` — o `explore` é só busca e não audita).
2. Recomendação prática: disparar em **dois grupos de 3** se a máquina estiver lenta; os agentes são independentes e o resultado final chega pelo retorno de cada um.
3. Cada agente:
   - lê `README.md` → `context-pack.md` → `taxonomy.md` → `known-issues.md`;
   - percorre a parcela rastreando **ação do usuário → handler/hook → query/mutation → rota daemon → FSM/repositório**;
   - grava os achados no seu shard no schema do `taxonomy.md`;
   - termina com um resumo (contagem por severidade + top 3 suspeitas).

### Fase 2 — Onda 2 (6 agentes)

Mesmo protocolo para `A07`–`A12`. Podem ser disparados junto com a cauda da onda 1 se o orquestrador quiser; não há dependência de arquivo, apenas atenção à leitura de `known-issues.md`.

### Fase 3 — Onda 3 e consolidação

1. Disparar `X01`–`X03` **depois** de pelo menos a maior parte dos shards A estarem prontos: eles leem os shards para encontrar padrões transversais e evitar repetir achado local como se fosse novo.
2. O orquestrador:
   - lê todos os `findings/*.md` e `inbox/*.md`;
   - deduplica por causa raiz (mantém todas as evidências `arquivo:linha` como ocorrências);
   - gera `reports/consolidated-2027-01-02.md` e `reports/findings-ledger.jsonl`;
   - cruza com `docs/audits/*` e `RECURRING_ISSUES.md`;
   - ordena por severidade × frequência × risco ao culto;
   - propõe lotes de correção (cada lote vira um plano/diff separado, com teste e E2E quando mudar comportamento — regras do `GEMINI.md`).

### Fase 4 (opcional, fora deste plano de execução) — Validação runtime

Dos achados marcados `CONFIRMADO-ESTÁTICO` ou `HIPÓTESE`, derivar cenários Playwright/CDP em `e2e/` (ou roteiros manuais no browser via skill `browser`/`ui-motion-perf`) com `make dev` e banco de dados de teste. A runtime confirma corridas, overflow em `1024px`, motion e paridade mobile que leitura de código não prova.

## 6. Qualidade dos achados (resumo do schema)

Cada achado precisa de:

- **ID único** `<AGENTE>-NN` (ex.: `A02-03`) e título curto.
- **Severidade** `CRITICAL | HIGH | MEDIUM | LOW` conforme rubrica da `taxonomy.md`.
- **Categoria(s)** da taxonomia e **área/jornada**.
- **Evidência** `arquivo:linha` (ou intervalo) com trecho simbólico; toda afirmação sobre código atual precisa de linha real lida.
- **Status**: `CONFIRMADO-ESTÁTICO` (o código mostra o defeito) ou `HIPÓTESE` (depende de runtime/estado).
- **Cenário** passo a passo, **esperado vs. atual**, **causa raiz**, **impacto no culto**, **direção de correção** (sem aplicar).
- **Relacionados**: IDs de outros agentes, auditorias antigas e itens do `RECURRING_ISSUES.md`.

Não há cota de achados: inventar problema para preencher número é falha do agente. O critério é cobertura dos pontos de entrada e dos handlers, com evidência.

## 7. Definition of Done da inspeção

- [ ] Cada agente das 3 ondas concluiu seu shard com cabeçalho de status `CONCLUÍDO` e resumo.
- [ ] Todos os pontos de entrada listados no `context-pack.md` da parcela foram rastreados (não necessariamente toda linha de arquivo).
- [ ] Cada `CRITICAL`/`HIGH` tem `arquivo:linha` verificado no código atual e cenário de reprodução.
- [ ] Nenhum agente editou código-fonte, docs canônicos ou shard alheio.
- [ ] Consolidado final deduplicado, com ledger JSONL e tabela de priorização.
- [ ] Para cada defeito confirmado, o consolidado sugere também o teste que o teria pegado (unit/E2E).
- [ ] Padrões recorrentes novos são candidatos a entrar no `RECURRING_ISSUES.md`; correções futuras respeitam `GEMINI.md`, `AGENTS.md` e `docs/PATTERNS.md`.

## 8. Riscos e limitações

- **Falsos positivos estáticos:** code paths podem ser protegidos por guard em outro arquivo; o schema obriga registrar o guard encontrado ou marcar `HIPÓTESE`.
- **Código grande demais para um agente:** `navigation` (~10k LOC de UI) foi fatiado em A01/A06/A11 por subpastas; `automation` (~9k LOC vertical) foi fatiado em A09/A10 por UI de edição vs. runtime.
- **Conhecimento prévio enviesado:** as auditorias antigas ajudam a não repetir, mas podem estar desatualizadas; o `known-issues.md` manda validar contra o código de hoje.
- **Subagentes não executam o app:** corridas reais de WS, motion e layout ficam como hipótese para a Fase 4.
- **Custo/tempo:** 15 agentes lendo milhares de arquivos; a execução em ondas e os prompts com escopo fechado controlam isso. O orquestrador pode reduzir para a onda 1 + X02 em uma primeira rodada se quiser um piloto.

## 9. Como executar (atalho para o operador)

Numa sessão com a tool `subagent`, dizer algo como:

> "Leia `docs/plans/interface-adversarial-inspection.md` e dispare a onda 1 usando os prompts de `docs/audits/interface-inspection/prompts/`."

Ou colar manualmente o conteúdo de cada `prompts/A0x.md` em uma sessão geral. Os shards ficam prontos para o merge.
