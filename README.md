<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/brand-marks/cordis-wordmark-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/brand/brand-marks/cordis-wordmark-light.svg" />
    <img src="assets/brand/brand-marks/cordis-wordmark-dark.svg" alt="Cordis" width="280" />
  </picture>
</p>

<p align="center">
  Projeção moderna para igrejas — roteiro de culto, automação e CLI para <strong>Windows</strong> e <strong>Linux</strong>.
</p>

<p align="center">
  <em>Acreditamos que a inteligência artificial deve tornar tecnologia boa, rápida e confiável acessível a todas as igrejas, e que bons recursos não devem ser pagos, mas compartilhados livremente para espalhar o evangelho.</em>
</p>

<p align="center">
  <a href="https://github.com/msb7-jpg/cordis/actions/workflows/release-desktop.yml"><img src="https://github.com/msb7-jpg/cordis/actions/workflows/release-desktop.yml/badge.svg" alt="Release Desktop" /></a>
  <a href="https://github.com/msb7-jpg/cordis/releases/latest"><img src="https://img.shields.io/github/v/release/msb7-jpg/cordis?label=release&color=blue" alt="Latest Release" /></a>
  <a href="https://github.com/msb7-jpg/cordis/releases/latest"><img src="https://img.shields.io/badge/platform-Windows%20x64%20%7C%20Linux%20x64-lightgrey" alt="Platform" /></a>
</p>

<p align="center">
  <a href="#downloads"><strong>Download</strong></a> ·
  <a href="#windows">Windows</a> ·
  <a href="#linux">Linux</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="docs/DEVELOPMENT.md">Desenvolvimento</a>
</p>

<p align="center">
  <img src="assets/brand/og/cordis-og-banner.svg" alt="Cordis — projeção litúrgica minimalista" width="840" />
</p>

## Downloads

Todos os instaladores disponíveis são publicados em [**GitHub Releases**](https://github.com/msb7-jpg/cordis/releases/latest).

| Plataforma | Formato | Auto-Update | Link |
|---|---|---|---|
| **Windows 10 / 11** (`x64`) | Instalador NSIS (`*-setup.exe`) | ✅ Sim | [Baixar](https://github.com/msb7-jpg/cordis/releases/latest) |
| **Linux Debian / Ubuntu** (`x64`) | Pacote `.deb` | ➖ Via pacote | [Baixar](https://github.com/msb7-jpg/cordis/releases/latest) |
| **Linux Universal** (`x64`) | AppImage | ✅ Sim | [Baixar](https://github.com/msb7-jpg/cordis/releases/latest) |

---

## Instalação

### Windows

1. Baixe `Cordis_<versão>_x64-setup.exe` em [Releases](https://github.com/msb7-jpg/cordis/releases/latest).
2. Execute o instalador (instalação para o usuário atual não exige administrador).
3. Abra o **Cordis** pelo menu Iniciar ou área de trabalho.

<details>
<summary>Detalhes opcionais (WebView2, PowerPoint, ffmpeg e dados)</summary>

- **WebView2:** instalado automaticamente pelo instalador (`downloadBootstrapper`, requer internet caso ainda não esteja presente).
- **Opcional:** Microsoft PowerPoint ou LibreOffice Impress para renderização fiel de `.pptx`, e `ffmpeg` para geração avançada de miniaturas de vídeo.
- **Dados:** `%APPDATA%\com.lumenlite.desktop` (ou `./data` criando um arquivo vazio `portable.txt` ao lado do executável).

</details>

### Linux

**`.deb` (Ubuntu, Debian, Mint, Pop!_OS):**

```bash
sudo apt install ./Cordis_*_amd64.deb
```

**`.AppImage` (Universal, com auto-update):**

```bash
chmod +x Cordis_*_amd64.AppImage
./Cordis_*_amd64.AppImage
```

<details>
<summary>Codecs recomendados, erro de FUSE e multi-monitor em Wayland</summary>

**Codecs de vídeo e conversão PPTX:**

```bash
sudo apt-get update && sudo apt-get install -y \
  gstreamer1.0-libav gstreamer1.0-plugins-good gstreamer1.0-plugins-bad gstreamer1.0-plugins-ugly \
  libreoffice-impress poppler-utils ffmpeg
```

**Erro de FUSE no AppImage:**
- Ubuntu 22.04: `sudo apt install libfuse2`
- Ubuntu 24.04+: `sudo apt install libfuse2t64`
- Sem FUSE: `./Cordis_*_amd64.AppImage --appimage-extract-and-run`

**Multi-monitor em Wayland:** se o projetor abrir no monitor errado, force X11:

```bash
GDK_BACKEND=x11 lumen-lite
# ou: GDK_BACKEND=x11 ./Cordis_*_amd64.AppImage
```

**Dados:** `~/.local/share/com.lumenlite.desktop` (ou `./data` com `portable.txt`).

</details>

---

## Atualizações Automáticas

O Cordis consulta `latest.json` em cada [GitHub Release](https://github.com/msb7-jpg/cordis/releases/latest) via Tauri v2 Updater:

- **Windows (`.exe`):** baixa e instala automaticamente após fechar o daemon.
- **Linux (`.AppImage`):** baixa, valida a assinatura (`.sig`) e substitui o executável.
- **Linux (`.deb`):** atualize manualmente com `sudo apt install ./Cordis_*_amd64.deb`.

---

## Screenshots

<p align="center">
  <img src="assets/screenshots/operator-console.png" alt="Console do Operador do Cordis" width="840" />
</p>

| Bíblia | Editor de Músicas |
|---|---|
| ![Bíblia Sagrada](assets/screenshots/bible-view.png) | ![Editor de Músicas](assets/screenshots/song-editor.png) |

| Automações & OBS Studio | Stage View (Retorno de Palco) |
|---|---|
| ![Automações e Integrações](assets/screenshots/automation-flows.png) | ![Stage View](assets/screenshots/stage-view.png) |

<p align="center">
  <img src="assets/screenshots/projector-output.png" alt="Saída do Projetor HDMI" width="840" />
</p>

---

## Mais Informações

- **[Desenvolvimento, Build e `make check`](docs/DEVELOPMENT.md)** — estrutura do monorepo, empacotamento local, dependências Linux e comparativo com o Holyrics legado.
- **[Arquitetura](docs/ARCHITECTURE.md)** · **[Regras de Negócio](docs/BUSINESS_RULES.md)** · **[Fluxos](docs/FLOWS.md)** · **[Design System](docs/DESIGN.md)**
