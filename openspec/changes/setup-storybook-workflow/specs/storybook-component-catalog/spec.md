# Spec Delta

## Purpose

Provides a working Storybook 11 component catalog and CLI-based docs discovery workflow styled with Cordis design tokens, fonts, and motion context so developers and agents can inspect and verify real UI primitives without MCP or starter boilerplate.

## ADDED Requirements

### Requirement: Storybook renders real Cordis UI primitives with production design tokens
Storybook SHALL load Cordis global stylesheets, design tokens, variable fonts, and shared runtime providers so rendered components match the operator application's Obsidian Smoke appearance and motion behavior.

#### Scenario: Starter story passes computed style check
- **WHEN** the Storybook browser test suite runs against the starter stories
- **THEN** at least one `CssCheck` story asserts a computed style sourced from Cordis design tokens/fonts and passes alongside all other starter stories

### Requirement: CLI docs index exposes real Cordis components without starter examples
Storybook's docs CLI (`bunx storybook tools docs list`, `docs show --id <id>`, `docs show-story --storyId <id>`) SHALL index real colocated Cordis component stories using the components manifest, and the default `stories/` starter examples SHALL be removed once real stories pass.

#### Scenario: Developer or agent queries component documentation via CLI
- **WHEN** `bunx storybook tools docs list` runs after setup
- **THEN** it lists real Cordis UI primitives (such as `Button`, `Badge`, `Card`, `Modal`, `SegmentedControl`, `CopyButton`, `StatefulButton`, `MediaThumbCard`) and does not list the deleted starter `example-button`, `example-header`, or `example-page` entries

### Requirement: Non-reusable or dev-only stories can be excluded from reuse recommendations
Storybook SHALL support excluding dev-only, anti-pattern, or experimental stories from the docs/component manifest using `tags: ['!manifest']`.

#### Scenario: Excluded story is hidden from docs discovery
- **WHEN** a story file or individual story carries `tags: ['!manifest']`
- **THEN** it remains browsable in Storybook dev UI but is omitted from the reuse manifest

### Requirement: Story tests and monorepo checks pass together
Adding colocated `*.stories.tsx` files SHALL keep `make check` (`tsc`, `biome`, `eslint`, `fallow`, `bun test`) and `bunx vitest --project storybook run` passing without suppressing checks on application code.

#### Scenario: Full gate and Storybook test runner succeed
- **WHEN** a developer runs `bunx vitest --project storybook run` and `make check`
- **THEN** both commands exit `0` with zero errors
