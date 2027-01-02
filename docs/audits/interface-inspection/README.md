# Protocolo da Inspeção Adversarial de Interface

> **Você é um subagente auditor do Cordis.** Sua missão é assumir que a parcela de código sob sua responsabilidade contém defeitos reais — e provar ou derrubar cada suspeita com evidência. Este diretório é a memória compartilhada de todos os agentes.

## 1. Leitura obrigatória, nesta ordem

1. Este `README.md` (protocolo).
2. [`context-pack.md`](context-pack.md) — mapa arquitetural, caminhos, comandos e invariantes do repositório.
3. [`taxonomy.md`](taxonomy.md) — categorias, rubrica de severidade e formato exato dos achados.
4. [`known-issues.md`](known-issues.md) — auditorias anteriores, correções já feitas e dívida conhecida.
5. O prompt específico do seu agente em [`prompts/`](prompts/) e o shard correspondente em [`findings/`](findings/).
6. Quando útil, leia shards de outros agentes (especialmente os finalizados) para conectar causas — mas **não edite** nada além do seu shard.

Documentos do produto que são fonte de verdade durante a auditoria:

- [`docs/DESIGN.md`](../../DESIGN.md) — contrato visual, tokens, checklist pré-voo.
- [`docs/FLOWS.md`](../../FLOWS.md) — jornadas canônicas.
- [`docs/BUSINESS_RULES.md`](../../BUSINESS_RULES.md) — regras de negócio (IDs `BR-*`).
- [`docs/PATTERNS.md`](../../PATTERNS.md), [`AGENTS.md`](../../../AGENTS.md), [`GEMINI.md`](../../../GEMINI.md) — padrões e bans.
- [`docs/RECURRING_ISSUES.md`](../../RECURRING_ISSUES.md) — causas raiz históricas.

## 2. Regras inegociáveis

1. **Somente leitura no código.** Você não edita nenhum arquivo de código, doc canônico, teste, prompt ou shard alheio. As únicas escritas permitidas são:
   - `findings/<SEU-ID>.md` (o seu shard);
   - `inbox/<SEU-ID>__PARA_<DESTINATARIO>-<slug>.md` (recado com nome único).
2. **Toda afirmação sobre código atual exige `arquivo:linha` real**, lido por você agora. Não copie linha de auditoria antiga sem abrir o arquivo. Se não confirmar estaticamente, classifique como `HIPÓTESE`.
3. **Não invente achados para bater cota.** Melhor 3 achados sólidos do que 15 especulativos. Suspeitas derrubadas também podem ser registradas em "Suspeitas verificadas e descartadas" no seu shard, com o motivo.
4. **Não execute comandos que mudem o ambiente:** nada de `make`, `bun test`, `bun install`, `bunx` com efeito, abrir servidor, build, git commit/add/stash. Comandos permitidos: `rg`, `grep`, `find`, `sed -n` (leitura), `git log/show/blame`, `wc`, `ls`.
5. **Não dispare outros subagentes.** A coordenação das ondas é do orquestrador.
6. **Idioma dos achados: português do Brasil** (nomes de símbolos, caminhos e código permanecem como estão).
7. **Não duplique** defeito já `[FIXED]` nas auditorias antigas a menos que o código atual mostre a mesma causa viva (neste caso, trate como **regressão** e referencie o ID antigo).
8. **Respeite as fronteiras de posse** definidas no seu prompt. Se achar defeito claro em outro domínio, registre no seu shard com a tag `INTERFACE:` e/ou deixe um `inbox/` para o agente dono — não investigue a fundo fora do seu escopo.

## 3. Método de trabalho

Para cada jornada sob sua responsabilidade:

1. **Mapear pontos de entrada:** componentes de tela, itens de menu, botões, atalhos de teclado, eventos WS e rotas daemon correspondentes.
2. **Rastrear o fluxo completo:** evento do usuário → handler no componente/hook → mutation/query TanStack → service/Ky → rota Express/Bun do daemon → repositório SQLite/JSON ou FSM → broadcast WS de volta às telas.
3. **Conferir os estados:** loading, vazio, erro, populado, pendente de mutation, desconexão/reconnect, permissão/autorização.
4. **Atacar as corridas:** dois cliques rápidos, digitação rápida com debounce, troca de aba durante request, unmount durante await, invalidate concorrente, WS chegando durante mutation otimista.
5. **Conferir o contrato visual e de microcopy** contra o `DESIGN.md`.
6. **Conferir testes:** abra `__tests__/`, `slices/*/daemon/__tests__/` e `e2e/*.e2e.ts` relacionados. O teste existente revela o comportamento pretendido; anote a lacuna quando o defeito não for coberto.
7. **Registrar imediatamente** no shard, no schema do `taxonomy.md`, com ID sequencial `<SEU-ID>-NN`. Não deixe para o final: sessões podem ser interrompidas.

## 4. Formato de escrita no shard

- Mantenha o cabeçalho do shard e atualize `STATUS` (`EM ANDAMENTO` → `CONCLUÍDO`) e `ATUALIZADO` (data/hora).
- Para cada achado, use o modelo de `findings/_template.md` e o schema do `taxonomy.md`.
- Ordene seus achados de `CRITICAL` para `LOW`.
- No final do shard, escreva:
  - `## Resumo do agente`: contagem por severidade, cobertura dos pontos de entrada (liste quais cobriu) e as 3 suspeitas mais perigosas.
  - `## Suspeitas descartadas`: hipóteses que você verificou e por que não são defeito (evita que outro agente perca tempo).

## 5. Definition of Done do agente

- [ ] Todos os pontos de entrada da parcela foram identificados e rastreados (ou explicitamente listados como não rastreados, com motivo).
- [ ] Shard contém achados no schema, todos com `arquivo:linha` ou marcados `HIPÓTESE`.
- [ ] Resumo final com contagem por severidade e principais riscos.
- [ ] Nenhuma escrita fora do seu shard/inbox; nenhum comando de mutação executado.
- [ ] Resposta final ao orquestrador: caminho do shard, contagem e top 3 achados (em poucas linhas).
