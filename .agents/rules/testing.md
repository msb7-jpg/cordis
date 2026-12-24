---
trigger: glob
globs: "**/*.test.ts, **/*.test.tsx, e2e/**"
description: "Padrões para testes unitários, integração e E2E no Cordis."
---

# Padrões de Testes

## Testes Unitários e Integração
- **Runner:** `bun test`.
- **FSM:** Teste transições de estado como funções puras determinísticas.
- **Mocking:** Isole I/O com mocks nos limites de serviço HTTP (`ky`) e repositório.

## Testes E2E (Playwright)
- **Execução:** `bun run test:e2e`.
- **Acessibilidade:** Auditoria WCAG 2.1 A/AA obrigatória em cada tela via `@axe-core/playwright`.
- **Seletores:** Priorize `getByRole`, `getByLabelText`, e atributos semânticos em vez de seletores CSS frágeis.
