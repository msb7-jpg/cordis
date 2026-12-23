# Desenvolvimento e Build

Guia de referência para contribuidores e manutenção local do **Cordis**.

## Requisitos de Desenvolvimento

- **Bun** `1.3+` (gerenciador de pacotes e runtime — não use `npm`/`npx`)
- **Rust + Tauri CLI v2** (apenas para build desktop nativo)
- **Playwright** (apenas para testes E2E e auditoria WCAG)

## Comandos do `Makefile`

```bash
make dev                   # Sobe Daemon (:4040) + UI (:3000) em modo dev
make build                 # Gera build de produção Web (UI + Broadcast)
make check                 # Gate completo: tsc, biome format, eslint, fallow, bun test
make test                  # Suíte de testes unitários/integração (bun test)
make test-e2e              # Testes E2E Playwright + auditoria WCAG axe-core
make format                # Formata código com Biome
```

## Estrutura do Repositório

```text
apps/
  daemon/         # Servidor HTTP/WebSocket + SQLite WAL/FTS5 (:4040)
  ui/             # Interface React 19 + Preact Signals + shell Tauri v2 (src-tauri/)
  broadcast/      # Overlay transparente para OBS (/broadcast/)
packages/
  core/           # Núcleo FSM puro, EventBus, Logger (Pino)
slices/           # Fatias verticais (contracts/, daemon/, ui/)
holyrics-source/  # Código Java + i18n legado de referência (somente leitura)
docs/             # Arquitetura, regras de negócio, fluxos, design e planos
scripts/          # Scripts de empacotamento e geração do manifesto latest.json
.github/workflows/release-desktop.yml  # Pipeline CI/CD Windows + Linux
```

## Empacotamento Desktop Local

```bash
# Windows (.exe NSIS em dist-release/)
make prepare-win-bundle    # Compila UI, Broadcast, seeds e sidecar Windows
make win-exe               # Gera instalador NSIS (nativo no Windows ou cross-compile via cargo-xwin no Linux)

# Linux (.AppImage e .deb em dist-release/)
make prepare-linux-bundle  # Compila UI, Broadcast, seeds e sidecar Linux (0755)
make linux-bundle          # Gera .AppImage e .deb em host Linux

# Dev nativo Tauri v2
make tauri-dev             # [Linux WSLg / macOS]
make win-tauri-dev         # [Windows host via WSL]
```

### Dependências de build no Ubuntu/Debian (`make linux-bundle`)

```bash
sudo apt-get update && sudo apt-get install -y \
  libwebkit2gtk-4.1-dev \
  libappindicator3-dev \
  librsvg2-dev \
  patchelf \
  build-essential \
  curl \
  wget \
  file \
  libxdo-dev \
  libssl-dev
```

## Dados Locais e Modo Portátil

| Plataforma | Caminho padrão |
|---|---|
| **Windows** | `%APPDATA%\com.lumenlite.desktop` |
| **Linux** | `~/.local/share/com.lumenlite.desktop` |

Para usar **modo portátil**, crie um arquivo vazio chamado `portable.txt` ao lado do executável para armazenar SQLite, roteiros e mídias em `./data`.

## Requisitos de Sistema (Produção)

| Recurso | Mínimo | Recomendado (vídeo Full HD / 4K) |
|---|---|---|
| **CPU** | x86_64 Dual-Core | x86_64 Quad-Core+ |
| **RAM** | 4 GB | 8 GB+ |
| **Armazenamento** | 500 MB livres | 2 GB+ (mais espaço para mídias) |
| **Vídeo** | GPU integrada | GPU com aceleração de hardware (HDMI secundário) |
| **Rede (opcional)** | — | LAN local para controles remotos e OBS Broadcast (`:4040`) |

## Comparativo: Holyrics Original vs. Cordis

| Dimensão | Holyrics Original (Legado) | Cordis |
|---|---|---|
| **Runtime** | Java 8/21 + Wrapper PE32 (`.exe`) | **Tauri v2 (Rust) + React 19 + Bun** |
| **Plataformas** | Somente Windows | **Windows x64 & Linux x64** |
| **Boot** | ~6–12 s | **< 1.2 s** |
| **Memória** | 600 MB–1.2 GB | **< 120 MB** (texto) / **< 350 MB** (vídeo 4K) |
| **Busca** | SQL `LIKE '%texto%'` | **SQLite FTS5 + BM25 (< 2 ms)** |
| **Roteiros** | Binário proprietário `.hly` | **`culto.json` validado com Zod v4** |
| **OBS / Streaming** | Strings HTTP | **WebSockets + overlay transparente (`/broadcast/`)** |
| **Automação** | Listeners síncronos | **Motor DAG assíncrono (`@xyflow/react`) + CLI** |

## Documentação Relacionada

- [Arquitetura (`ARCHITECTURE.md`)](ARCHITECTURE.md)
- [Regras de Negócio (`BUSINESS_RULES.md`)](BUSINESS_RULES.md)
- [Fluxos (`FLOWS.md`)](FLOWS.md)
- [Padrões (`PATTERNS.md`)](PATTERNS.md)
- [Design System (`DESIGN.md`)](DESIGN.md)
- [Plano de Distribuição Windows (`plans/windows-distribution.md`)](plans/windows-distribution.md)
- [Plano de Distribuição Linux (`plans/linux-distribution.md`)](plans/linux-distribution.md)
- [Documentação do Tauri v2](https://v2.tauri.app/) · [Tauri v2 Updater](https://v2.tauri.app/plugin/updater/)
