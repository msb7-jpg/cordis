# ADR 0006: Adopt `radix-ui` for Select & Calibrated Motion Overlays

- **Status:** Accepted
- **Date:** 2026-12-26

## Context
Cordis previously rendered a styled native HTML `<select>` element in `apps/ui/src/components/ui/select.tsx`, which lacked open animations, translucent glassmorphism styling consistent with `PopoverMenu` / `ContextMenu`, and full visual parity across Linux/Windows WebViews. Meanwhile, modal and overlay transitions exhibited jank in WebView due to full-screen animated `backdrop-blur-xs`, symmetric enter/exit timing, and rigid `fixed-*` heights causing blank space and header jumping on tab switches.

## Decision
1. **Add `radix-ui` (`apps/ui/package.json`)** (explicitly approved dependency) to back the official shadcn `new-york` `Select` primitives (`Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem`, `SelectGroup`, `SelectLabel`, `SelectSeparator`). Register `radix-ui` in `.fallowrc.json` alongside `motion` and `lucide-react` since it is imported strictly inside `apps/ui/src/components/ui/**`.
2. **Delete the native `<select>` wrapper** with zero backwards-compatibility shims; migrate all 10 consumers directly and map empty-string options to typed sentinel constants (`NO_DUAL_VERSION`).
3. **Encapsulate motion & overlays inside `apps/ui/src/components/ui/`:**
   - Animate `SelectContent`, `Modal`, `Lightbox`, and `SideDrawer` strictly via `opacity` and `transform` using `STUDIO_TRANSITION.overlayIn` (`240ms`, ease-out) and `overlayOut` (`150ms`, ease-in).
   - Remove animated `backdrop-filter` from full-screen modal/lightbox backdrops; keep static `backdrop-blur-md` on compact floating menus (`PopoverMenu`, `ContextMenu`, `SelectContent`).
   - Provide `AnimatedHeight` (`ResizeObserver` inside `hooks/`) for content-fit utility/tabbed modals (`height="content"`, `align="top"`), plus `scrollbar-gutter-stable` on scrollable `ModalBody`.
4. **Testing with `happy-dom`:** Expose `MutationObserver` and `withHappyDomGlobals` in `apps/ui/src/core/testing/happy-dom-harness.ts` so unit tests loading Radix modules (which evaluate `canUseDOM` at import time) stay isolated without polluting global `window` for daemon/network tests.

## Consequences
- All dropdowns share consistent keyboard accessibility, ARIA semantics, glassmorphism, and smooth open motion.
- Utility/tabbed modals keep headers pinned with zero vertical reflow or blank gaps.
- `ui-primitives/*` continues banning raw `<select>` outside `apps/ui/src/components/ui/`.
