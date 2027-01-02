# Board da Inspeção (Status das Ondas)

> Este arquivo é de escrita exclusiva do **orquestrador** (sessão que dispara e consolida os agentes). Subagentes não editam este arquivo; eles atualizam o próprio shard. Status: ⬜ pendente · 🟦 em andamento · ✅ concluído · ⚠️ parcial/bloqueado.

Última atualização: 2027-01-02 — **todos os 15 agentes (A01–A12, X01–X03) disparados em paralelo** por decisão do operador; aguardando conclusão dos shards.

## Onda 1 — Jornadas centrais

| ID | Agente | Shard | Prompt | Status | Achados (C/H/M/L) |
| --- | --- | --- | --- | --- | --- |
| A01 | Shell, TopBar, console, janelas e responsividade | [findings/A01.md](findings/A01.md) | [prompts/A01.md](prompts/A01.md) | 🟦 | – |
| A02 | Roteiro Litúrgico, notas, quick text, ReturnStack | [findings/A02.md](findings/A02.md) | [prompts/A02.md](prompts/A02.md) | 🟦 | – |
| A03 | Músicas | [findings/A03.md](findings/A03.md) | [prompts/A03.md](prompts/A03.md) | 🟦 | – |
| A04 | Bíblia | [findings/A04.md](findings/A04.md) | [prompts/A04.md](prompts/A04.md) | 🟦 | – |
| A05 | Mídia, player e lixeira | [findings/A05.md](findings/A05.md) | [prompts/A05.md](prompts/A05.md) | 🟦 | – |
| A06 | Projetor, Live Strip, Output, Stage, Broadcast | [findings/A06.md](findings/A06.md) | [prompts/A06.md](prompts/A06.md) | 🟦 | – |

## Onda 2 — Superfícies secundárias e sistema

| ID | Agente | Shard | Prompt | Status | Achados (C/H/M/L) |
| --- | --- | --- | --- | --- | --- |
| A07 | Remotes LAN e pareamento | [findings/A07.md](findings/A07.md) | [prompts/A07.md](prompts/A07.md) | 🟦 | – |
| A08 | PPTX/PDF | [findings/A08.md](findings/A08.md) | [prompts/A08.md](prompts/A08.md) | 🟦 | – |
| A09 | Automação — editor DAG | [findings/A09.md](findings/A09.md) | [prompts/A09.md](prompts/A09.md) | 🟦 | – |
| A10 | Automação — runtime e integrações | [findings/A10.md](findings/A10.md) | [prompts/A10.md](prompts/A10.md) | 🟦 | – |
| A11 | Settings, Diagnóstico, CLI, Keymap, Temas, Tour | [findings/A11.md](findings/A11.md) | [prompts/A11.md](prompts/A11.md) | 🟦 | – |
| A12 | Importação Holyrics | [findings/A12.md](findings/A12.md) | [prompts/A12.md](prompts/A12.md) | 🟦 | – |

## Onda 3 — Horizontais (rodando em paralelo; cruzamento final na consolidação)

| ID | Agente | Shard | Prompt | Status | Achados (C/H/M/L) |
| --- | --- | --- | --- | --- | --- |
| X01 | Design System, a11y e microcopy | [findings/X01.md](findings/X01.md) | [prompts/X01.md](prompts/X01.md) | 🟦 | – |
| X02 | Estado, sync, concorrência, idempotência, FSM | [findings/X02.md](findings/X02.md) | [prompts/X02.md](prompts/X02.md) | 🟦 | – |
| X03 | Erros, logs, mensagens e feedback | [findings/X03.md](findings/X03.md) | [prompts/X03.md](prompts/X03.md) | 🟦 | – |

## Consolidação

- [ ] Shards recebidos: 0/15
- [ ] Ledger JSONL gerado (`reports/findings-ledger.jsonl`)
- [ ] Consolidado (`reports/consolidated-2027-01-02.md`)
- [ ] Triagem com usuário e definição dos lotes de correção
- [ ] (Opcional) Segunda passada dos X após shards A concluídos
- [ ] Fase 4 runtime (opcional) definida a partir das `HIPÓTESE`
