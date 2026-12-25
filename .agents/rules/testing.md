---
trigger: glob
globs: "**/*.test.ts, **/*.test.tsx, e2e/**"
description: "Padrões F.I.R.S.T., comportamento observável e matriz Happy/Sad/Edge para testes no Cordis."
---

# Padrões de Testes

## 1. Princípios F.I.R.S.T.
- **Fast (Rápido):** Testes `bun test` devem permanecer em poucos segundos; prefira `:memory:` SQLite, `Bun.sleep` mínimo e evite `setTimeout` fixos.
- **Independent (Independente):** Zero dependência de ordem de execução. Sempre resete estado mutável em `beforeEach` e feche sockets/timers/servidores em `afterEach`/`afterAll` (com `try/finally` dentro do teste).
- **Repeatable (Repetível):** Nunca use portas fixas (`Bun.serve({ port: 0 })` sempre) nem caminhos fixos no repositório (use `mkdtempSync(join(tmpdir(), 'cordis-...'))` + `rmSync` em `afterEach`/`afterAll`).
- **Self-validating (Autoverificável):** Asserts explícitos sobre estado/contrato real; proibido depender de inspeção manual de logs ou `if (count > 0)` que pula asserções silenciosamente.
- **Sem falsos positivos:** Nunca mascare erro com mock otimista. Em testes de erro (ex.: HTTP inalcançável ou 500), valide o flag/status de erro no resultado — não apenas o comprimento da lista.

## 2. Comportamento Observável & Zero Acoplamento Interno
- **Proibido chamar componente React como função** (`Component({...})`) para vasculhar `element.props.children[0].props.onClick()`.
- Para testar interações reais de componente em `bun test` (clique, duplo clique, teclado, efeitos DOM), use `renderInHappyDom` (`@ui/core/testing/happy-dom-harness`) com `happy-dom` isolado (incluindo stub de `ResizeObserver`) — nunca registre `happy-dom` globalmente no `bunfig.toml` para não poluir testes SSR/daemon.
- **Limitação conhecida (`@preact/signals-react-transform`):** o `bun test` não executa o transform Babel do Vite, então re-renders disparados apenas por escrita em `useSignal` dentro de componentes devem ser verificados no Playwright E2E.
- Testes `.test.tsx` com `renderToString` ficam restritos a smoke tests SSR estáticos; fluxos completos com CSS/layout/drag-and-drop/a11y vão no Playwright E2E.
- Evite asserções fracas (`.toBeDefined()`, `expect(html.length).toBeGreaterThan(0)` isolado) quando houver um valor ou contrato concreto para verificar.
- Nunca deixe loops `while` de espera sem deadline/timeout explícito; nunca use `waitForTimeout` no Playwright (prefira assertions auto-retry como `toBeVisible`, `toHaveAttribute`).

## 3. Matriz Obrigatória: Happy / Sad / Edge
Todo módulo crítico, rota HTTP, comando CLI ou regra de negócio deve cobrir:
- **Happy case:** fluxo principal esperado, validando o efeito observável real (estado persistido, resposta HTTP, mensagem WS).
- **Sad case:** falha esperada e explícita (`400`, `403`, `404`, `500`, `DAEMON_UNREACHABLE`, `CLI_DISABLED`, `OPERATOR_UI_CLOSED`, credencial inválida).
- **Edge case:** valores nulos/vazios/apenas espaços, índices negativos ou absurdos (`-1`, `999999`, `NaN`, `Infinity`, `"2abc"`), strings com acentos/espaços/URL-encoding, payloads não-JSON em HTTP `200`, pilhas vazias e limites exatos (`min - 1`, `min`, `max`, `max + 1`).

## 4. Integração CLI ↔ Daemon & Fronteiras
- Testes de integração da CLI devem subir o roteador real (`createApiRouter`), o `createWebSocketHandler` real e `Bun.serve({ port: 0 })` em diretório temporário isolado, exercitando o binário `apps/daemon/src/cli.ts` contra clientes WebSocket reais (`operator`/`projector`).
- Mocks de servidor HTTP ficam restritos a casos impossíveis/inviáveis no daemon real (ex.: resposta `200` texto plano para validar `INVALID_RESPONSE`).

## 5. Runner, Acessibilidade e Registro de Achados
- **Unit/Integração:** `bun test`.
- **E2E + WCAG 2.1 A/AA:** `bun run test:e2e` com `@axe-core/playwright` e seletores semânticos (`getByRole`, `getByLabel`, `data-testid` quando necessário).
- **Log de achados:** Bugs e anti-padrões descobertos durante revisões/refatorações devem ser registrados em `docs/audits/test-effectiveness-audit.md`.
