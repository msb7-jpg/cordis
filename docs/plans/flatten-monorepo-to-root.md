# Flatten Monorepo to Root & Organize Workspace

**Date:** 2026-12-23
**Status:** Approved & In Progress

## Goal
Remove the legacy nested `new-holyrics/` wrapper so the Cordis TypeScript/Bun monorepo lives directly at the repository root, and organize root-level notes, screenshots, and local binaries.

## Target Layout
```text
.
├── apps/              # UI, daemon, broadcast (moved from new-holyrics/apps/)
├── packages/          # @lumen/core, eslint plugins (moved from new-holyrics/packages/)
├── slices/            # Vertical domain slices (moved from new-holyrics/slices/)
├── scripts/           # Build/bundle scripts (moved from new-holyrics/scripts/)
├── e2e/               # Playwright E2E specs (moved from new-holyrics/e2e/)
├── assets/
│   ├── brand/         # Brand marks, wallpapers, OG assets
│   └── media/         # Default worship & bible background media (moved from new-holyrics/assets/media/)
├── docs/
│   ├── adr/
│   ├── audits/
│   ├── notes/         # notes.md + all root screenshots & reference images
│   └── plans/
├── issues/            # Local/empty issues folder
├── .agents/           # Agent skills and prompts
├── .github/workflows/ # CI/CD (updated to run at repo root)
├── .local/            # Git-ignored local binaries (LumikitSHOW2027.exe, zip archive)
├── AGENTS.md          # Merged monorepo engineering rules
├── GEMINI.md          # Root engineering contract
├── Makefile           # Commands executed directly at repo root
├── package.json       # Bun workspace root
├── bun.lock
├── tsconfig.json / tsconfig.base.json
├── eslint.config.js / biome.json / .fallowrc.json / tsdoc.json
└── playwright.config.ts / components.json
```

## Notes
- Final directory rename (`holyrics-analysis` → `cordis`) is done manually by the user after closing the active workspace session.
- Untracked heavy binaries (`LumikitSHOW2027.exe`, `image-20261222T011721Z-1-001.zip`) are moved to `.local/` (git-ignored).
- All `new-holyrics/` path references across configs, CI, Makefile, scripts, docs, and `AgentSkillsModal.tsx` are updated to root paths.
- Verification: `make check` (`tsc --noEmit`, `biome format`, `eslint`, `fallow`, `bun test`) must exit `0`.
