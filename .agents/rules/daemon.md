---
trigger: glob
globs: "apps/daemon/**, packages/core/**, slices/*/daemon/**"
description: "Padrões arquiteturais e invariantes para daemon e core (FSM pura, Pino, SQLite, Zod v4)."
---

# Padrões de Daemon e Core

## Core & FSM
- **FSM Pura:** `packages/core/src/fsm/` é um redutor puro `(ScreenState, ActionCommand) => ScreenState` sem efeitos colaterais, I/O ou estado mutável.
- **Isolamento de Camada:** `packages/core` nunca importa `slices/*` ou `apps/*`.

## Daemon & Repositórios
- **Logging Estruturado:** Proibido `console.log`. Use sempre `createLogger(moduleName)` de `@cordis/core` (Pino).
- **Persistência:** SQLite (`better-sqlite3` / `bun:sqlite`) ou JSON estrito validado com Zod v4. Proibido YAML.
- **Tratamento de Erros:** Proibido `catch {}` vazio. Logue erros com contexto estruturado e propague falhas.
- **Tamanho Máximo:** <= 300 linhas por módulo, <= 120 linhas para orquestradores (`apps/daemon/src/index.ts`, `router.ts`).
