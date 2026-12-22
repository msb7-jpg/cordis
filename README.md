<div align="center">

# LumenLite

**Projeção litúrgica de alta performance (Windows & Linux) + engenharia reversa de referência do Holyrics**

[![Release Desktop](https://github.com/msb7-jpg/holyrics-analysis/actions/workflows/release-desktop.yml/badge.svg)](https://github.com/msb7-jpg/holyrics-analysis/actions/workflows/release-desktop.yml)
[![Latest Release](https://img.shields.io/github/v/release/msb7-jpg/holyrics-analysis?label=release&color=blue)](https://github.com/msb7-jpg/holyrics-analysis/releases/latest)
[![Platform](https://img.shields.io/badge/platform-Windows%20x64%20%7C%20Linux%20x64-lightgrey)](https://github.com/msb7-jpg/holyrics-analysis/releases/latest)
[![Tauri v2](https://img.shields.io/badge/Tauri-v2-24C8DB?logo=tauri&logoColor=white)](https://v2.tauri.app/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Bun](https://img.shields.io/badge/Bun-1.3.5-fbf0df?logo=bun&logoColor=black)](https://bun.sh/)
[![SQLite WAL + FTS5](https://img.shields.io/badge/SQLite-WAL%20%2B%20FTS5-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)

[Download](#-downloads) • [Instalação Windows](#-instalação-no-windows) • [Instalação Linux](#-instalação-no-linux) • [Requisitos](#-requisitos-do-sistema) • [Atualizações](#-atualizações-automáticas) • [Desenvolvimento](#-desenvolvimento-e-build)

</div>

---

## 📦 Downloads

Todos os artefatos oficiais são gerados via GitHub Actions e publicados em [**GitHub Releases**](https://github.com/msb7-jpg/holyrics-analysis/releases/latest).

| Plataforma | Arquitetura | Formato | Auto-Update | Download |
|---|---|---|---|---|
| **Windows 10 / 11** | `x86_64` | Instalador NSIS (`*-setup.exe`) | ✅ Sim (`latest.json`) | [Última Release](https://github.com/msb7-jpg/holyrics-analysis/releases/latest) |
| **Linux (Debian / Ubuntu)** | `x86_64` | Pacote `.deb` (`*_amd64.deb`) | ➖ Via pacote | [Última Release](https://github.com/msb7-jpg/holyrics-analysis/releases/latest) |
| **Linux (Universal)** | `x86_64` | AppImage (`*_amd64.AppImage`) | ✅ Sim (`latest.json`) | [Última Release](https://github.com/msb7-jpg/holyrics-analysis/releases/latest) |

> **Zero pré-requisitos:** os usuários finais **não** precisam instalar Bun, Node.js ou Rust. O binário do daemon e a Bíblia ACF offline já vão embutidos no pacote.

---

## 🪟 Instalação no Windows

### Requisitos
- **Sistema:** Windows 10 (1809+) ou Windows 11 (`x86_64`)
- **WebView2:** instalado automaticamente pelo instalador (`downloadBootstrapper`, requer internet na instalação caso o WebView2 ainda não esteja presente)
- **Opcional (maior fidelidade visual):**
  - **Microsoft PowerPoint** ou **LibreOffice Impress** para renderização fiel de `.pptx`
  - **ffmpeg** no `PATH` ou em `<dados>/bin/ffmpeg.exe` (caso ausente, thumbnails de vídeo são geradas pelo próprio WebView2)

### Passo a passo
1. Baixe `LumenLite_<versão>_x64-setup.exe` na página de [Releases](https://github.com/msb7-jpg/holyrics-analysis/releases/latest).
2. Execute o instalador e escolha instalação **para o usuário atual** (não exige administrador) ou **para todos os usuários** (`Program Files`).
3. Abra o **LumenLite** pelo menu Iniciar ou atalho da área de trabalho.

### Onde ficam os dados?
- **Instalação padrão:** `%APPDATA%\com.lumenlite.desktop`
- **Modo portátil:** crie um arquivo vazio chamado `portable.txt` ao lado de `LumenLite.exe` para armazenar banco SQLite, roteiros e mídias em `./data`.

---

## 🐧 Instalação no Linux

### Requisitos
- **Sistema:** Linux `x86_64` com `glibc >= 2.35` (Ubuntu 22.04+, Debian 12+, Linux Mint 21+, Fedora, Arch, etc.)
- **Bibliotecas base:** `libwebkit2gtk-4.1-0`, `libgtk-3-0`, `libayatana-appindicator3-1` (instaladas automaticamente no `.deb`)
- **Recomendados (codecs de vídeo e conversão PPTX):**
  ```bash
  sudo apt-get update && sudo apt-get install -y \
    gstreamer1.0-libav \
    gstreamer1.0-plugins-good \
    gstreamer1.0-plugins-bad \
    gstreamer1.0-plugins-ugly \
    libreoffice-impress \
    poppler-utils \
    ffmpeg
  ```
  > O WebKitGTK usa **GStreamer** para reproduzir vídeos MP4/H.264 e gerar miniaturas. Sem esses plugins, vídeos de fundo podem não decodificar.

### Opção 1: Pacote `.deb` (Debian, Ubuntu, Mint, Pop!_OS)
1. Baixe `LumenLite_<versão>_amd64.deb` em [Releases](https://github.com/msb7-jpg/holyrics-analysis/releases/latest).
2. Instale usando `apt` (resolve dependências e pacotes recomendados automaticamente):
   ```bash
   sudo apt install ./LumenLite_*_amd64.deb
   ```
3. Inicie pelo menu de aplicativos ou pelo terminal (`lumen-lite`).

### Opção 2: `.AppImage` (Universal, com auto-update)
1. Baixe `LumenLite_<versão>_amd64.AppImage` em [Releases](https://github.com/msb7-jpg/holyrics-analysis/releases/latest).
2. Conceda permissão de execução e execute:
   ```bash
   chmod +x LumenLite_*_amd64.AppImage
   ./LumenLite_*_amd64.AppImage
   ```
3. **Se aparecer erro de FUSE** em Ubuntu 22.04/24.04:
   - Ubuntu 22.04: `sudo apt install libfuse2`
   - Ubuntu 24.04+: `sudo apt install libfuse2t64`
   - Alternativa sem instalar FUSE: `./LumenLite_*_amd64.AppImage --appimage-extract-and-run`

### Multi-monitor em Wayland vs X11
As janelas **Projetor** e **Stage View** usam posicionamento programático e tela cheia entre monitores. Em sessões **Wayland**, alguns compositores restringem o posicionamento entre telas. Se o projetor abrir no monitor errado, inicie forçando X11:
```bash
GDK_BACKEND=x11 lumen-lite
# ou com AppImage:
GDK_BACKEND=x11 ./LumenLite_*_amd64.AppImage
```

### Onde ficam os dados?
- **Instalação padrão:** `~/.local/share/com.lumenlite.desktop`
- **Modo portátil:** crie um arquivo vazio chamado `portable.txt` ao lado do executável para armazenar os dados em `./data`.

---

## 💻 Requisitos do Sistema

| Recurso | Mínimo | Recomendado (vídeo Full HD / 4K) |
|---|---|---|
| **CPU** | x86_64 Dual-Core | x86_64 Quad-Core+ |
| **RAM** | 4 GB | 8 GB+ |
| **Armazenamento** | 500 MB livres | 2 GB+ (mais espaço para mídias) |
| **Vídeo** | GPU integrada | GPU com aceleração de hardware (HDMI secundário) |
| **Rede (opcional)** | — | LAN local para controles remotos e OBS Broadcast (`:4040`) |

---

## 🔄 Atualizações Automáticas

O LumenLite verifica atualizações via **Tauri v2 Updater** consultando o manifesto unificado `latest.json` publicado em cada [GitHub Release](https://github.com/msb7-jpg/holyrics-analysis/releases/latest):

- **Windows (`.exe` NSIS):** baixa e instala automaticamente após encerrar o daemon.
- **Linux (`.AppImage`):** baixa, valida a assinatura criptográfica (`.sig`) e substitui o `.AppImage` em execução.
- **Linux (`.deb`):** atualizações automáticas in-app não são suportadas pelo Tauri Updater para pacotes do sistema; baixe e instale o novo `.deb` com `sudo apt install ./LumenLite_*_amd64.deb`.

---

## 🏛️ Estrutura do Repositório

- **`new-holyrics/` (LumenLite — Aplicação Principal):**
  - Arquitetura em fatias verticais (`slices/*`), núcleo determinístico puro (`packages/core`), daemon HTTP/WebSocket + SQLite WAL/FTS5 (`apps/daemon`), interface React 19 + Signals (`apps/ui`), shell Tauri v2 (`apps/ui/src-tauri`) e overlay transparente OBS (`apps/broadcast`).
- **`docs/` (Documentação Técnica e Planos):**
  - [Arquitetura (`docs/ARCHITECTURE.md`)](docs/ARCHITECTURE.md)
  - [Regras de Negócio (`docs/BUSINESS_RULES.md`)](docs/BUSINESS_RULES.md)
  - [Fluxos (`docs/FLOWS.md`)](docs/FLOWS.md)
  - [Plano de Distribuição Windows (`docs/plans/windows-distribution.md`)](docs/plans/windows-distribution.md)
  - [Plano de Distribuição Linux (`docs/plans/linux-distribution.md`)](docs/plans/linux-distribution.md)
- **`.github/workflows/release-desktop.yml`:**
  - Pipeline unificado: `checks` → `build-windows` + `build-linux` (`ubuntu-22.04`) → `release` (mescla `latest.json` e publica no GitHub Releases em tags `v*`).

---

## 🛠️ Desenvolvimento e Build

### Comandos do `Makefile` raiz

```bash
make dev                   # Sobe Daemon (:4040) + UI (:3000) em modo dev
make build                 # Gera build de produção Web (UI + Broadcast)
make check                 # Gate completo: tsc, biome format, eslint, fallow, bun test
make test                  # Suite de testes unitários/integração (bun test)
make test-e2e              # Testes E2E Playwright + auditoria WCAG axe-core
make format                # Formata código com Biome
```

### Empacotamento Desktop Local

```bash
# Windows (.exe NSIS em new-holyrics/dist-release/)
make prepare-win-bundle    # Compila UI, Broadcast, seeds e sidecar Windows
make win-exe               # Gera instalador NSIS (nativo no Windows ou cross-compile via cargo-xwin no Linux)

# Linux (.AppImage e .deb em new-holyrics/dist-release/)
make prepare-linux-bundle  # Compila UI, Broadcast, seeds e sidecar Linux (0755)
make linux-bundle          # Gera .AppImage e .deb em host Linux

# Dev nativo Tauri v2
make tauri-dev             # [Linux WSLg / macOS]
make win-tauri-dev         # [Windows host via WSL]
```

### Dependências de build no Ubuntu/Debian (para `make linux-bundle`)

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

---

## ⚖️ Comparativo: Holyrics Original vs. LumenLite

| Dimensão | Holyrics Original (Legado) | LumenLite |
|---|---|---|
| **Runtime** | Java 8/21 + Wrapper PE32 (.exe) | **Tauri v2 (Rust) + React 19 + Bun** |
| **Plataformas** | Somente Windows | **Windows x64 & Linux x64** |
| **Boot** | ~6–12 s | **< 1.2 s** |
| **Memória** | 600 MB–1.2 GB | **< 120 MB** (texto) / **< 350 MB** (vídeo 4K) |
| **Busca** | SQL `LIKE '%texto%'` | **SQLite FTS5 + BM25 (< 2 ms)** |
| **Roteiros** | Binário proprietário `.hly` | **`culto.json` validado com Zod v4** |
| **OBS / Streaming** | Strings HTTP | **WebSockets + overlay transparente (`/broadcast/`)** |
| **Automação** | Listeners síncronos | **Motor DAG assíncrono (`@xyflow/react`) + CLI** |

---

## 🔗 Links Úteis

- [Última Release (Downloads Windows & Linux)](https://github.com/msb7-jpg/holyrics-analysis/releases/latest)
- [GitHub Actions — Release Desktop](https://github.com/msb7-jpg/holyrics-analysis/actions/workflows/release-desktop.yml)
- [Documentação do Tauri v2](https://v2.tauri.app/)
- [Tauri v2 Updater](https://v2.tauri.app/plugin/updater/)
