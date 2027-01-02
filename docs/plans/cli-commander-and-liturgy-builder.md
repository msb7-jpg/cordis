# Plano — Migração da CLI para `commander` e Correções do Construtor de Roteiro

## 1. Objetivo

Migrar a CLI do Cordis (`apps/daemon/src/cli.ts` e `apps/daemon/src/cli/*.ts`) para **`commander`** com:
- Parsing de flags escopado por subcomando e `--help` automático em cada comando/subcomando.
- Envelope de erro JSON estruturado (`{ ok: false, code, error }` no `stderr`) preservado via `exitOverride` / `configureOutput` e códigos `INVALID_ARGUMENT`, `UNKNOWN_COMMAND`, `CLI_DISABLED`, `OPERATOR_UI_CLOSED`, `DAEMON_UNREACHABLE`.
- Validação de payloads de liturgia com **Zod v4** (`HItemSchema` / `LiturgyFileSchema`) compartilhada com `@slices/hitems` e `@slices/liturgy`.
- Correção dos bugs existentes no construtor de roteiro (`liturgy clear`, `add-media`, `add-text`, `add-countdown`, `add-pptx`, `add-bible`).
- Busca de mídia por nome bruto do arquivo (`path`), `id` e `folder` (para suportar prefixos/sufixos como `_azul`) e flags completas em `media list` / `pptx list`.
- Ligação de `backgroundOverride` em `HItemSong` na projeção (UI do operador e controle remoto) com precedência: `backgroundOverride` do roteiro → `song.defaultBackground` → tema global.

## 2. Escopo

### Incluído
1. **Dependência:** `commander` em `apps/daemon/package.json`.
2. **CLI modular (`apps/daemon/src/cli/`):**
   - `client.ts`: helpers HTTP/FSM, `verifyCliReady`, `exitWithCliError`, `parseStrictNonNegativeInt`, `getCliContext(command)` (sem `printHelp()` manual).
   - `cli.ts`: instância `Command` com opções globais (`-j, --json`, `--url <daemonUrl>`), `exitOverride` / `configureOutput`, preservação de `verifyCliReady` em `--help` e registro dos grupos.
   - `projection-commands.ts`: atalhos diretos (`next`, `prev`, `goto`, `clear`, `blackout`, `clear-text`, `clear-bg`, `freeze`, `status`) + `nav` + `output`.
   - `content-commands.ts`: `song` (`search`, `play`), `bible` (`quick`, `search`, `versions`).
   - `liturgy-builder-commands.ts`: `liturgy` (`show`, `quick-text`, `add-note`, `remove`, `set-title`, `clear`, `add-song [--bg <mediaId>] [--index <n>]`, `add-bible [--version <v>] [--dual <v>] [--index <n>]`, `add-media [--index <n>]`, `add-pptx [--index <n>]`, `add-text [--category <c>] [--index <n>]`, `add-countdown [--title <t>] [--index <n>]`, `reorder`, `save`) + `pptx list [--q <termo>] [--folder <pasta>]`.
   - `system-commands.ts`: `keymap`, `media` (`list [type] [--q <termo>] [--scope <scope>] [--folder <pasta>]`, `bg <mediaId>`), `audio playlists`, `stage` (`alert`, `countdown`, `message`), `remote info`.
   - `automation-commands.ts`, `settings-commands.ts`, `logs-command.ts` migrados para subcomandos `commander`.
3. **Busca de mídia (`slices/media/daemon/media-repository.ts`):**
   - Filtro `?q=` passa a casar também com `basename(item.path)`, `item.id` e `item.folder` (case-insensitive), preservando `_` e `-`.
4. **`backgroundOverride` em `SONG`:**
   - `apps/ui/src/operator/utils/operator-projection-helpers.ts`: `buildSongPresentCommand` aceita `backgroundOverride?: string`.
   - `apps/ui/src/operator/hooks/useOperatorController.ts` e `operator-workspace-helpers.ts`: preserva o `backgroundOverride` do item do roteiro selecionado ao projetar.
   - `slices/remote/ui/utils/remote-liturgy-projector.ts`: aplica `item.backgroundOverride` com precedência sobre `song.defaultBackground`.
5. **Catálogo de prompts da UI:** atualizar `slices/navigation/ui/utils/cli-command-catalog.ts` com os comandos silenciosos de montagem de roteiro e busca de mídia/PPTX.
6. **Testes:** atualizar `apps/daemon/src/__tests__/cli.test.ts` e expandir `apps/daemon/src/__tests__/cli-integration.test.ts` cobrindo montagem completa de roteiro (`set-title`, `clear`, `add-song --bg`, `add-bible`, `add-media`, `add-pptx`, `add-text`, `add-countdown`, `reorder`, `remove`, `media list --q _azul`, `pptx list --q --folder`, `bible versions`).

### Fora de escopo
- Turnos `Manhã`/`Tarde` e múltiplos arquivos de roteiro.
- Divisores ou notas não-projetáveis de voluntários.
- Disparo automático de iluminação/automação sem configuração do usuário.
- Importação online de músicas (Vagalume) e `media import` / `pptx import` via CLI.

## 3. Verificação
- `make check` (`tsc --noEmit`, `biome format`, `eslint`, `fallow`, `bun test`) com código de saída `0`.
