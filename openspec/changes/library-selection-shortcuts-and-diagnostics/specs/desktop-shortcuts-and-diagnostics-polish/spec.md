# Spec Delta

## Purpose

Bloqueia o vazamento do atalho nativo `Ctrl/Cmd + J` (Downloads do WebView2) em todas as janelas desktop, oculta o botão `Inspecionar` no modal de Diagnóstico quando DevTools não está disponível (sem flash) e documenta a invariante ACL de 3 pontas do Tauri v2 em `docs/RECURRING_ISSUES.md`.

## ADDED Requirements

### Requirement: Ctrl/Cmd+J browser downloads accelerator is suppressed across desktop windows
`isBlockedBrowserAccelerator` in `apps/ui/src/core/platform/reload-guard.ts` MUST suppress `Ctrl/Cmd + J` alongside `F7`, `Ctrl/Cmd + P`, and `Ctrl/Cmd + F`. Browser accelerator suppression MUST run independently of `PROD`-only reload blocking so it protects Tauri dev builds and `/projector` and `/stage` windows on WebView2.

#### Scenario: Operator presses Ctrl+J in main, projector, or stage desktop window
- **WHEN** the user presses `Ctrl+J` (or `Cmd+J`) inside the main console, `/projector`, or `/stage`
- **THEN** `event.preventDefault()` is invoked in capture phase so Chromium/WebView2 does not open the Downloads manager

### Requirement: Unavailable DevTools Inspect button is hidden without flash
`DiagnosticsModal` MUST default `isDevtoolsAvailable` to `false` (fail-closed) and omit the `Inspecionar` button entirely from the DOM whenever `is_devtools_available` resolves to `false` or has not confirmed availability.

#### Scenario: Production desktop build without devtools feature opens DiagnosticsModal
- **WHEN** `is_devtools_available` returns `false`
- **THEN** the `Inspecionar` button is neither flashed on initial render nor rendered in a disabled state

#### Scenario: Desktop build with devtools feature opens DiagnosticsModal
- **WHEN** `is_devtools_available` returns `true`
- **THEN** the `Inspecionar` button renders enabled with its standard icon

### Requirement: Tauri v2 3-way ACL invariant is documented in recurring issues catalog
`docs/RECURRING_ISSUES.md` MUST document the mandatory Tauri v2 3-way ACL parity rule (`apps/ui/src-tauri/src/lib.rs` ↔ `build.rs` `AppManifest` ↔ `capabilities/default.json` `allow-*` / plugin permissions) referencing `slices/navigation/ui/__tests__/tauri-acl.test.ts` as `[ENFORCED: bun test]`, and remove the obsolete `DiagnosticsModal.tsx (212 lines)` oversized-file entry.

#### Scenario: Developer reviews recurring issues before adding a Tauri command
- **WHEN** a developer consults `docs/RECURRING_ISSUES.md`
- **THEN** the 3-way ACL checklist and automated test enforcement are clearly documented in Sections 1 and 2.2
