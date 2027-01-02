# Context Pack — Mapa da Aplicação para os Agentes

> Fatos verificados na árvore em 2027-01-02. Caminhos relativos à raiz do monorepo. Use como ponto de partida, não como verdade absoluta — leia o código atual antes de afirmar linha.

## 1. Produto e arquitetura

Cordis é um console de operação de culto (igreja) com múltiplas superfícies sincronizadas:

- **Operator Console** — `apps/ui` na rota `/` (Tauri desktop no empacotado, browser no dev). É a tela do operador: topbar, 3 colunas (catálogos / workspace / preview+output) e `LiveSlideStrip` inferior.
- **Projector** — `apps/ui` na rota `/projector`; saída HDMI/telão.
- **Stage / Preacher** — `slices/stage/ui` montado nas rotas `/stage` e `/preacher` (ver `apps/ui/src/operator` e `apps/ui/src/main.tsx` para o roteamento).
- **Remotes LAN** — `slices/remote/ui` em `/remote/operator` e `/remote/preacher`, com token de pareamento.
- **Broadcast** — `apps/broadcast` (React separado, Tailwind v3.4, overlay transparente para OBS), conecta via WS.
- **Daemon** — `apps/daemon` (Bun, porta `4040`): API HTTP rotas em `apps/daemon/src/api/routes/` + routers das slices em `slices/*/daemon/routes/`, WS em `apps/daemon/src/ws/ws-handler.ts`, lifecycle do FSM em `apps/daemon/src/fsm-lifecycle.ts`, estado runtime em `runtime-state.ts`, logs em `file-log-writer.ts`.
- **Core** — `packages/core`: FSM puro em `src/fsm/` (`fsm-reducer.ts`, `fsm-engine.ts`, `commands.ts`, `screen-state.ts`, `return-stack.ts`) e logger Pino em `src/logger/`.

Comunicação: UI → HTTP/Ky (`apps/ui/src/core/network/http-client.ts`) e WebSocket singleton (`core/sync/ws-client.ts`, stores via `useSyncExternalStore`). Estado do servidor via TanStack Query v5 (`core/query/query-client.ts`). O FSM do daemon é a fonte da verdade do `ScreenState`; `SYNC_STATE`/`STATE_CHANGED` fazem broadcast.

## 2. Comandos e portas

- `make dev` — daemon `:4040` + UI `:3000` (broadcast em `:5174` no dev, conforme `docs/FLOWS.md`).
- `make check` — `tsc --noEmit` + Biome + ESLint + fallow + `bun test`.
- `make test-e2e` — Playwright + daemon + axe-core (WCAG 2.1 A/AA).
- Stories: `bunx storybook tools docs list` / `... show --id <id>` (apenas componentes com stories).
- **Nesta auditoria:** nenhum dos comandos acima deve ser executado pelos agentes; use apenas leitura (`rg`, `read`, `glob`, `git log/show`).

## 3. Dados, persistência e infra

- `culto.json` (roteiro), `automation.json` (grafo/histórico), `media-playlists.json`, `data/*.json` — JSON estrito validado com Zod v4.
- `settings.json` e `keybindings.json` — JSONC (`jsonc-parser`), validados Zod.
- `cordis.db` (SQLite/FTS5: músicas, bíblia, mídia) na raiz em dev; `CORDIS_DATA_DIR` no empacotado.
- `.trash/` + `data/trash.json` — lixeira de mídia/decks/flows (`slices/trash`).
- Mídia: `assets/media/files/...`, renders PPTX em `.../.renders/<deckId>/`, thumbnails com fallback client-side.
- Logs: `createLogger(modulo)` de `@cordis/core` (Pino) no daemon/core; `core/platform/client-log.ts` no browser; `file-log-writer.ts` grava em arquivo.

## 4. Mapa das slices (UI/daemon em LOC aproximado)

| Slice | UI LOC | Daemon LOC | Domínio |
| --- | --- | --- | --- |
| `navigation` | ~10.0k (95 arqs) | ~1.2k | TopBar, janelas/monitores, live strip, projector primitives, modais de sistema, temas, settings, display |
| `automation` | ~5.8k | ~3.2k | DAG visual + runner, OBS/Lumikit, histórico |
| `media` | ~5.5k | ~2.1k | Imagens/vídeos/áudio, player, thumbnails, pastas, marquee |
| `bible` | ~4.3k | ~1.6k | Studio, lookup, downloader de traduções |
| `liturgy` | ~3.2k | ~0.8k | Roteiro, notas, quick text, controller |
| `remote` | ~2.8k | ~0.5k | Remotes mobile + pareamento |
| `pptx` | ~2.3k | ~2.6k | Conversão/render de apresentações |
| `songs` | ~2.1k | ~1.4k | Busca FTS, editor/importação, fundos |
| `stage` | ~2.0k | ~0.8k | Cronômetro, recado do pastor, alertas |
| `holyrics-import` | ~0.9k | ~2.0k | Detecção/scan/apply de importação |
| `keymap` | ~0.5k | ~0.3k | Atalhos e persistence |
| `trash` | ~0.3k | ~0.5k | Lixeira/restauração |
| `hitems` | só `contracts/` | — | Tipos compartilhados de hinos/itens |
| `apps/ui/src` | ~14.7k | — | Shell operator, core (sync/net/query/errors/dialog/tour), projector/remote gates |

Subpastas importantes da `navigation/ui/components`: `topbar/` (~1.0k), `live-strip/` (~1.2k), `projector/` (~1.2k), `system-modals/` (~1.2k), `theme-studio/` (~0.7k).

Automação UI: `canvas/` 847, `inspectors/` 1065, `integrations/` 624, `nodes/` 510, `history/` 402 LOC.

## 5. Padrões mecânicos que um defeito costuma violar

- Componentes usam **Preact Signals** (`useSignal`/`useComputed`); `useState`/`useMemo`/`useEffect`/`useRef`/`useCallback` são banidos em componentes (efeitos/refs só em `**/hooks/*.ts` e `**/store/*.ts`).
- Arquivos: orquestradores ≤120 linhas; módulos UI ≤200; daemon/core/contracts ≤300. Componentes de slice exportam só componente + props; no máx. 12 props; sem prop drilling >2 níveis.
- Sem `export *`, `as any`, `@ts-ignore`, `eslint-disable`, comparação de string não tipada, `console.log` em daemon/core.
- UI: apenas primitivos de `apps/ui/src/components/ui/`; sem controles nativos, div clicável ou chrome de superfície fora de `components/ui`. Ícones só de `@ui/components/ui/icons`; `Sparkles` banido; `strokeWidth` travado em 1.5 no adaptador.
- Motion só via primitivos encapsulados de `components/ui/motion`; `motion/react` fora de `components/ui` é proibido; nunca `transition-all` em `ForegroundTextDisplay`.
- Mensagens visíveis em português simples, sem jargão de implementação (lista em `docs/DESIGN.md` §1).
- Toda ação assíncrona tem 4 estados; ação primária de loading usa `StatefulButton`.
- Escrita de documento: JSON estrito/Zod; JSONC só settings/keybindings.

## 6. Jornadas canônicas (resumo; texto completo em `docs/FLOWS.md`)

1. Startup/sync → selecionar no catálogo (workspace) → **Projetar** (`PRESENT_ITEM`/`JUMP_TO_SLIDE`) → FSM incrementa `version` → broadcast → projector/stage/broadcast/remotes.
2. Output controls F1–F4: Blackout, Ocultar Letra, Papel de Parede, Congelar; ESC fecha overlay antes de limpar tela.
3. LiveSlideStrip: só em modos com slides (fora de `EMPTY`/`MEDIA`/`COUNTDOWN`); clique em thumb = `NAV_GOTO`; ESC Sair = `CLEAR_SCREEN`.
4. Músicas: busca FTS debounced → `SongStanzaGrid` limpa → projeto; importer com modos create/edit.
5. Bíblia: `BibleStudioModal` (Ctrl+B), referências/ambiguidade, range X–Y, versão dupla, navegação de versículo atravessa capítulo.
6. Roteiro: drag de catálogo → Roteiro com switch de aba **depois** do drop; `PUT /api/liturgy`; ReturnStack de interrupções.
7. Mídia: clique simples seleciona, duplo projeta; áudio via `mediaPlaybackStore` + Web Audio; delete passa pela TrashRepository.
8. PPTX: conversão serial com fallback `text_fallback`; progresso WS; rerender.
9. Remotes: token role-scoped (`OPERATOR`/`PREACHER`), gate com timeout de 4s; carrossel 16:9 com `ProjectorScreen isPreview`; paridade de builders.
10. Automação: grafo DAG salvo em `automation.json`, runner em eventos do FSM, histórico de traces, toasts `OPERATOR_TOAST`.
11. Holyrics import: detect → scan → review 3 estados → apply.
12. CLI: toggle em `cli-config.json` (default off), mutações exigem UI do operador conectada; guard em `apps/daemon/src/api/cli-access-guard.ts`.

## 7. Cobertura de testes existente

- E2E (`e2e/`): `operator-console`, `media-trash`, `automation`, `remote-parity-and-motion`, `cli-live-sync`, `a11y`, + `helpers.ts`.
- Unit/integração colocalizados: contracts e daemons têm `__tests__/` em quase todas as slices; automação tem `dag-runner`, `obs-client`, `lumikit-client`; navigation tem `tauri-acl`, settings/display/cli-config/text-sanitizer; core tem FSM/events.
- Antes de chamar algo de "sem teste", abra a pasta `__tests__/` do domínio e o `e2e/` correspondente.

## 8. Atalhos de busca úteis

- Superfícies de erro: `rg "catch \{|\\.catch\\(" apps slices packages`
- Logs proibidos: `rg "console\\.(log|error|warn)" apps/daemon packages/core`
- Jargão na UI: `rg -n "JSONC|SQLite|FTS5|WebSocket|Zod|localhost:4040|settings\\.json" slices/*/ui apps/ui/src --glob '*.tsx'`
- Controles nativos: `rg "<(button|input|select|textarea|table)\\b" slices apps/ui/src --glob '*.tsx'`
- Ícones: `rg "from 'lucide-react'|@material-symbols" slices apps --glob '*.tsx'`
- `strokeWidth`: `rg "strokeWidth" slices apps/ui/src --glob '*.tsx'`
- Uso de efeitos proibidos em componentes: `rg "useEffect|useState|useMemo" slices/*/ui/components --glob '*.tsx'`
- Pontos de mutação: `rg "useMutation|mutateAsync|mutate\\(" slices apps/ui/src --glob '*.ts*'`
