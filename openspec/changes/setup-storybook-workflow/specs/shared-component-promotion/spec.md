# Spec Delta

## Purpose

Closes the discovery gap for story-less internal components and helpers by pairing Storybook CLI lookup with codebase search and enforcing a clear story-registration rule when components are shared or promoted.

## ADDED Requirements

### Requirement: Storybook CLI supplements rather than replaces codebase search
Agent instructions SHALL direct agents to check Storybook CLI (`bunx storybook tools docs list` / `docs show --id <id>`) for registered UI primitives and continue using codebase search (`rg`) across `apps/ui/src/components/ui/`, `slices/*/ui/`, and `@reactuses/core` so story-less helpers, hooks, and slice-local components remain discoverable.

#### Scenario: Searching for a helper or un-storied internal component
- **WHEN** an agent checks component reuse before writing new UI code or helpers
- **THEN** it queries Storybook CLI for shared UI primitives and falls back to `rg` search for any helper, hook, or slice-local component without a story

### Requirement: Shared and promoted UI components register a colocated story
Single-use internal slice components MAY remain colocated without a story, whereas any component added to or promoted into `apps/ui/src/components/ui/` (or reused across 2+ slices) SHALL include a lightweight colocated `*.stories.tsx` file so it is indexed by `bunx storybook tools docs list`.

#### Scenario: Promoting a component for cross-slice reuse
- **WHEN** an internal component is promoted to `apps/ui/src/components/ui/` or shared by a second slice
- **THEN** a colocated `*.stories.tsx` file is added alongside it so subsequent CLI docs queries surface it with its props and usage examples

### Requirement: Agent instructions use `bunx` and avoid redundant setup/upgrade skills
Repository agent instructions SHALL invoke Storybook via `bunx` (never `npx`), and one-time setup/maintenance skills (`storybook-setup`, `storybook-upgrade`) SHALL be removed once Storybook setup is verified so always-indexed agent context stays minimal.

#### Scenario: Checking agent instructions after setup
- **WHEN** reviewing `AGENTS.md` and `.agents/skills/` after setup completes
- **THEN** Storybook commands use `bunx storybook`, and `storybook-setup` and `storybook-upgrade` are no longer present in `.agents/skills/`
