# Plan: Transfer Engineering Gates, Patterns, and Docs from `job-search`

## Goal
Mirror the zero-overlap mechanical quality gates, custom ESLint plugins, Preact Signals + `@reactuses/core` frontend stack, Playwright WCAG a11y testing, and canonical documentation layout from `~/workspace/job-search` into `holyrics-analysis` (`new-holyrics`), enforcing all gates as `error` and refactoring existing violations until `make check` exits `0`.

## Scope

### 1. Approved Dependencies (`new-holyrics/`)
- **Add devDependencies:** `@biomejs/biome`, `fallow`, `eslint-plugin-boundaries`, `eslint-plugin-react-hooks`, `@axe-core/playwright`, `@preact/signals-react-transform`.
- **Add dependencies:** `@reactuses/core`, `@preact/signals-react`.
- **Remove dependencies:** `@siberiacancode/reactuse`.

### 2. Zero-Overlap Mechanical Gates (`make check`)
- **`tsc --noEmit`** (`tsconfig.base.json`): `strict: true`, `noUncheckedIndexedAccess: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noFallthroughCasesInSwitch: true`.
- **`biome format`** (`new-holyrics/biome.json`): `indentStyle: "space"`, `indentWidth: 2`, `lineWidth: 120`, `quoteStyle: "single"`, `arrowParentheses: "asNeeded"`, `linter.enabled: false`.
- **`eslint`** (`new-holyrics/eslint.config.js`):
  - Covers `packages/**/*.ts`, `slices/**/*.ts`, `slices/**/*.tsx`, `apps/**/*.ts`, `apps/**/*.tsx`.
  - `@typescript-eslint/no-explicit-any: error`
  - `id-length: ['error', { min: 3, exceptions: ['_', 'id', 'on', 'cn', 'ky'], properties: 'never' }]`
  - `max-lines`: `<= 120` for page/modal/entrypoint orchestrators, `<= 200` for UI modules, `<= 300` for daemon/core/contract modules.
  - `tsdoc/syntax: error`, `jsdoc/require-jsdoc`, `jsdoc/require-description`, `jsdoc/require-param`, `jsdoc/require-returns`.
  - `react-hooks/recommended` (with `react-hooks/immutability: off` for Signals).
  - `no-restricted-imports`: ban `useState`, `useMemo`, `useEffect`, `useRef`, `useCallback` in UI components (allow `useEffect`/`useRef` only in `**/hooks/*.ts`); ban `@preact/signals-react/runtime`.
  - `eslint-plugin-boundaries`: enforce vertical-slice & layer isolation (`core` ↛ `slices`/`apps`, `contracts` ↛ `daemon`/`ui`/`apps`, `daemon` ↛ `ui`/`broadcast`, `ui` ↛ `daemon`, `ui/components` ↛ `operator`).
  - `packages/eslint-plugin-component-exports`: `component-exports/only-component-and-props: error` on React component files (excluding `apps/ui/src/components/ui/**`).
  - `packages/eslint-plugin-no-untyped-string-comparison`: `error` with `disallowAny: true, allowEmptyString: true`.
- **`fallow`** (`new-holyrics/.fallowrc.json`): `--only dead-code,dupes,health` (`maxCyclomatic: 15`, `maxCognitive: 20`, `maxCrap: 100`).
- **`bun test`**: full unit/integration test suite.

### 3. Testing Enhancements
- Add `new-holyrics/e2e/helpers.ts` (`expectNoA11yViolations` using `@axe-core/playwright` WCAG 2.1 A/AA tags) and `new-holyrics/e2e/a11y.e2e.ts`.
- Add `make test-e2e` target to root `Makefile`.

### 4. Documentation & Agent Contracts
- Rewrite root `GEMINI.md` for LumenLite (`new-holyrics`).
- Align `new-holyrics/AGENTS.md` with `job-search/web/AGENTS.md` + vertical slice architecture.
- Update `docs/PATTERNS.md` with Zero-Overlap Gates, Signals/ReactUse patterns, Testing Pyramid, and Documentation Standard.
- Create `docs/ARCHITECTURE.md`, `docs/FLOWS.md`, `docs/DESIGN.md`, `docs/DECISIONS.md`, and `docs/adr/0001..0004`.

### 5. Refactoring Strategy
- Run `biome format --write`, then systematically resolve `tsc`, `eslint`, and `fallow` errors slice-by-slice and app-by-app, keeping `bun test` green throughout.
- Final verification: `make check` exits `0` with zero warnings or suppressed checks.
