# Spec Delta

## Purpose

Standardizes footer action icons in `Diagnóstico & Sobre o Cordis` and eliminates the silent no-op behavior of the `Inspecionar` button on native Windows/Linux release builds.

## ADDED Requirements

### Requirement: Diagnostics footer actions display standardized icons
`Abrir pasta de logs`, `Inspecionar`, and `Copiar Diagnóstico` in the `Diagnóstico & Sobre o Cordis` modal footer SHALL use standardized Cordis button primitives and explicit icons consistent with the rest of the application.

#### Scenario: Opening diagnostics modal shows icon-labeled footer actions
- **WHEN** the operator opens `Diagnóstico & Sobre o Cordis` on desktop
- **THEN** `Abrir pasta de logs`, `Inspecionar`, and `Copiar Diagnóstico` all render with matching icon styling, height, and alignment

### Requirement: Inspecionar never acts as a silent no-op in release builds
The `Inspecionar` action SHALL either open DevTools when supported by the running binary OR be clearly unavailable/disabled (with explanation) when the release binary lacks the DevTools feature, and desktop tool invocations SHALL surface errors instead of swallowing rejections silently.

#### Scenario: Clicking Inspecionar in a DevTools-enabled build opens DevTools
- **WHEN** the user clicks `Inspecionar` in a build compiled with DevTools support
- **THEN** the native main webview DevTools window opens

#### Scenario: Clicking a failing desktop diagnostic action surfaces an error
- **WHEN** a native desktop diagnostic command fails or is unavailable
- **THEN** the modal displays explicit error feedback rather than silently succeeding
