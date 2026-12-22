# Cordis — Pacote de Identidade Visual & Assets

Conceito visual inspirado em **2 Coríntios 3:18**: uma única luz recebida pelo topo e refratada simetricamente através de um prisma geométrico facetado com núcleo âmbar (*Cordis* — coração).

## Paleta Oficial

| Token | Hex | Uso Recomendado |
|---|---|---|
| **Deep Navy** | `#0F172A` | Marca, Splash Screen, Logo Mode, wallpapers e telas de projeção |
| **Abyss** | `#060B16` | Vinhetas de projeção e fundo de banner |
| **Amber Gold** | `#F59E0B` | Feixe quente, núcleo *Cordis*, acentos editoriais *(atenção: no Console do Operador, `#F59E0B` permanece reservado para avisos/reconexão conforme `docs/DESIGN.md`)* |
| **Sky Blue** | `#38BDF8` | Feixe frio, leitura bíblica, contraponto arquitetônico |
| **Silver Wire** | `#CBD5E1` | Arestas wireframe e empty states facetados |
| **Emerald Live** | `#10B981` | **Exclusivo** para indicador "No ar" no console operacional |

## Inventário Gerado

### `brand-marks/`
- `cordis-app-icon-master.jpg` — Master 1:1 alta resolução (prisma simétrico com núcleo âmbar facetado em `#0F172A`).
- `cordis-mark-hero.svg` — Marca completa com feixe superior, prisma wireframe e refração âmbar/azul.
- `cordis-icon.svg` — Ícone simplificado sem feixes, calibrado para `16×16`, `24×24` e `32×32`.
- `cordis-icon-badge.svg` — Versão badge arredondada para docks, PWA e favicon.
- `cordis-mark-mono-white.svg` — Versão monocromática branca (`#FFFFFF`).
- `cordis-mark-mono-navy.svg` — Versão monocromática azul profundo (`#0F172A`).
- `cordis-wordmark-dark.svg` / `cordis-wordmark-light.svg` — Logotipo horizontal para fundos escuros e claros.
- `cordis-wordmark-mono-white.svg` / `cordis-wordmark-mono-navy.svg` — Logotipos horizontais monocromáticos.

### `wallpapers/` & `presets/`
- `cordis-logo-screen-16x9.jpg` & `.svg` — Tela de descanso / Modo Logo 16:9.
- `wallpaper-prism-deep.jpg` & `.svg` — Fundo de louvor com planos facetados sutis nos cantos.
- `wallpaper-amber-horizon.jpg` & `wallpaper-amber-horizon-16x9.svg` — Horizonte âmbar difuso (quente, centro limpo).
- `wallpaper-cool-sanctuary-16x9.svg` — Santuário frio para leitura bíblica.
- `wallpaper-faceted-minimal-16x9.svg` — Malha facetada ultra-leve para máquinas modestas.
- `presets/preset-*.svg` — Miniaturas 16:9 para seleção rápida no modal de Tema Global.

### `splash/`, `motion/` & `og/`
- `splash/cordis-splash-concept.html` — Protótipo da splash screen Tauri com pulso sutil no núcleo.
- `motion/cordis-motion-loops.html` — Motor HTML5 Canvas leve com 4 loops lentos (*Feixes*, *Horizonte Âmbar*, *Partículas*, *Malha Cristalina*).
- `og/cordis-og-banner.svg` — Capa Open Graph `1200×630` com prévia do console para README e compartilhamentos.

## Geração Automática de `.ico`, `.icns` e PNGs (Tauri v2)

No WSL/terminal do projeto (`new-holyrics/`), você pode gerar **todos** os tamanhos de ícone desktop/mobile/web direto do master `cordis-app-icon-master.jpg`:

```bash
cd new-holyrics/apps/ui
bun x tauri icon ../../../assets/brand/brand-marks/cordis-app-icon-master.jpg
```

Para converter o SVG de Open Graph (`1200×630`) para PNG (caso tenha `rsvg-convert` ou `inkscape`):

```bash
rsvg-convert -w 1200 -h 630 assets/brand/og/cordis-og-banner.svg -o assets/brand/og/cordis-og-banner.png
```
