# Spec Delta

## Purpose

Padroniza o layout de grade de duas colunas entre bibliotecas de mídias e apresentações PPTX/PDF por meio de uma abstração compartilhada, e define o recolhimento responsivo da barra de controles de saída ao vivo (`F1`–`F4`) para ícone apenas em painéis estreitos.

## ADDED Requirements

### Requirement: Shared two-column grid across media and presentation libraries
Images, videos, audio items, and PPTX/PDF decks in the library panel MUST render using a shared two-column grid abstraction so their card proportions, column count, and gap remain visually identical at every sidebar width.

#### Scenario: Narrow sidebar with PPTX decks
- **WHEN** the library sidebar width drops below `280px` while viewing the `Arquivos` tab
- **THEN** PPTX/PDF cards remain in a two-column grid matching the exact layout of images, videos, and audio tabs instead of collapsing to one full-width column

#### Scenario: Loading and empty skeleton parity
- **WHEN** media or PPTX library items render loading skeletons
- **THEN** the skeleton grid uses the same shared two-column grid abstraction as populated rows

### Requirement: Live output toolbar collapses labels to icons before wrapping
The live output controls toolbar (`Blackout`, `Ocultar Letra`, `Papel de Parede`, `Congelar`) MUST stay on a single horizontal row in narrow operator panels by hiding text labels and keyboard shortcut badges below its container width breakpoint while retaining accessible names and tooltips.

#### Scenario: Narrow panel displays output controls
- **WHEN** the container hosting the output controls toolbar is too narrow for all four labeled buttons
- **THEN** buttons collapse to icon-only representation on a single row with `aria-label` and tooltip text preserved, without wrapping `Congelar` onto a second line

#### Scenario: Wide panel displays output controls
- **WHEN** the container hosting the output controls toolbar has sufficient width
- **THEN** buttons display icon, label text, and `<Kbd>` shortcut badge
