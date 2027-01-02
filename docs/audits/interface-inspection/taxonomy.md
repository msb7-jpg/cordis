# Taxonomia de Achados e Schema

> Usada por todos os agentes. O objetivo é que o consolidado final possa agrupar, ordenar e converter achados em issues/lotes de correção sem releitura.

## 1. Categorias (use uma ou mais no campo `Categoria`)

| Código | Categoria | O que procurar |
| --- | --- | --- |
| `CONC` | Concorrência / corrida | Stale closure, resposta de busca fora de ordem, request após unmount, WS × HTTP, versão de estado, timers/listeners não limpos, execução DAG sobreposta |
| `IDEM` | Idempotência / dupla submissão | Duplo clique em salvar/projetar/deletar, retry automático duplicando PUT/POST, debounce ausente, mutation sem estado pending, evento WS processado duas vezes |
| `STATE` | Estado / cache / sync | Cache invalidado errado, optimistic update sem rollback, store dessincronizado, selected/live ID errado, persisted state inconsistente, multi-aba |
| `ERR` | Tratamento de erro | `catch {}`/`.catch(() => {})` silencioso, erro sem toast/mensagem, fallback que finge sucesso, boundary ausente, estado de erro sem retry |
| `LOG` | Observabilidade / logs | `console.log` em daemon/core, catch sem `createLogger`, log sem contexto (ID do item/rota), nível errado, erro engolido antes de logar |
| `MSG` | Microcopy / clareza | Jargão técnico ao operador (`JSONC`, `SQLite`, `FTS5`, `WebSocket`, `Zod`, nome de arquivo), botão ambiguo, erro sem próxima ação, português inconsistente, tooltip redundante |
| `DESIGN` | Contrato visual (`DESIGN.md`) | Token/cor/arbitrary value, controle nativo fora de `components/ui`, variante de domínio, ícone fora de `@ui/components/ui/icons`, `Sparkles`, `strokeWidth`, hierarquia, densidade, rail `px-5`, modal sem altura estável |
| `A11Y` | Acessibilidade / teclado | Nome acessível ausente em ícone, foco perdido, armadilha de foco em modal, ordem de tab, atalho conflitante, contraste, `aria-live`, ESC na hierarquia errada |
| `RESP` | Responsividade / overflow | Estouro em 1024/1280/390px, `min-w-0` ausente, `shrink-0` em grid `1fr`, ScrollArea sem altura, texto truncando sem tooltip, toque <44px no remoto |
| `DND` | Arrasto e soltar | HTML5 DnD × pointer, fonte desmontada no meio do drag, drop externo/interno colidindo, auto-switch de aba no momento errado, reordenação sem optimistic cache |
| `DATA` | Persistência / arquivos | Escrita não atômica em JSON, validação Zod frouxa, delete sem lixeira, reflow de pastas, URL de mídia órfã, thumbnail/poster inconsistente, migração de dado |
| `SEC` | Segurança / autorização | Token de remoto na URL/log, role escalada (PREACHER × OPERATOR), guard de CLI contornável, path traversal em import/arquivos, servidor exposto |
| `PERF` | Performance / motion | `transition-all` em texto do projetor, backdrop-filter animado, lista sem virtualização, decoder de vídeo duplicado, vazamento de object URL/listener, layout thrash, animação com `gap` |
| `CONS` | Inconsistência entre telas | Mesma ação com rótulo/comportamento diferente no desktop vs remoto vs broadcast; builders de slide duplicados; indicador duplo de live; entry points duplicados |
| `TESTGAP` | Lacuna de teste | Fluxo crítico sem E2E, handler sem unit, bug histórico sem teste de regressão correspondente |

## 2. Severidade (rubrica orientada a culto ao vivo)

- **`CRITICAL`** — Perda/corrupção de dado; ação que derruba ou congela a apresentação durante o culto; comando remoto não autorizado; fluxo principal (selecionar → projetar → output controls) quebrado sem workaround; tela branca/crash.
- **`HIGH`** — Ação importante falha ou parece ter funcionado mas não (silent no-op/divergência de estado); corrida provável em uso normal; mensagem que deixa o operador sem saber o que fazer; overflow que esconde controle primário em resolução suportada; duplo submit com efeito duplicado.
- **`MEDIUM`** — Atrito, inconsistência ou risco condicional com workaround; violação de design que degrada legibilidade; lacuna de log/diagnóstico; problema só em carga/dados grandes.
- **`LOW`** — Polish, nomenclatura, alinhamento, tooltip redundante, microcopy menor, dead code com risco irrelevante.

Em caso de dúvida entre dois níveis, registre o nível mais alto e explique a condição — o orquestrador reduz na consolidação se necessário.

## 3. Confiança / status da evidência

- **`CONFIRMADO-ESTÁTICO`**: o código atual mostra o caminho do defeito sem depender de condição externa incerta.
- **`HIPÓTESE`**: há indício forte, mas a confirmação exige runtime (corrida de WS, layout real, motion, banco com dados, Tauri). Descreva o experimento da Fase 4 que confirmaria.
- **`DESCARTADO`**: registrado apenas na seção "Suspeitas descartadas" do shard, com o guard/motivo que invalida a suspeita.

## 4. Formato exato de cada achado

Copie este bloco para o shard, substituindo os campos. Mantenha os rótulos exatos para o parser/merge:

```markdown
### [A02-01] Título curto e imperativo do defeito

- **Severidade:** HIGH
- **Categoria(s):** CONC, STATE
- **Área/jornada:** Roteiro Litúrgico / adicionar música
- **Status:** CONFIRMADO-ESTÁTICO
- **Evidência:** `slices/liturgy/ui/hooks/useLiturgyController.ts:118-142`; chamada em `.../LiturgyRoteiroTab.tsx:201`
- **Relacionado:** RECURRING #8 (DnD); auditoria `rules-semantic-bugs.md` achado #1 (stale closure no save)

**Cenário:**
1. ...
2. ...
3. ...

**Esperado:** ...

**Atual:** ...

**Causa raiz:** ...

**Impacto no culto:** ...

**Direção de correção (sem aplicar):** ...

**Teste sugerido:** unit/E2E que cobriria — ...
```

Regras do ID: `<ID-DO-AGENTE>-<NN>` com dois dígitos crescentes (`A05-01` … `X03-12`). Nunca reaproveite número; se descartar um achado, mantenha o número e mova para "Suspeitas descartadas".

## 5. O que NÃO registrar como achado

- Preferências estéticas pessoais sem base no `DESIGN.md` ou em evidência de uso.
- Problemas que o ESLint/`tsc`/`make check` já impedem mecanicamente (a não ser que a regra esteja sendo burlada — `eslint-disable`, `as any`, etc.).
- Código de pastas apenas de referência histórica (ex.: `holyrics-source/`).
- Defeitos já `[FIXED]` documentados sem evidência de que a causa reapareceu no código atual.
- Especulação sobre dependências externas sem citar o trecho do código do Cordis que a expõe.
