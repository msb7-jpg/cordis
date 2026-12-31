import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Snowflake,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Lock,
  TrendingUp,
  Globe,
  Layers,
  Cpu,
  Quote,
  Sparkles,
  EyeOff,
  Shuffle,
  Wand2,
  SlidersHorizontal,
  RotateCcw,
  Flame,
  Scissors,
  Zap,
} from 'lucide-react';

/**
 * Available Slide Transition Presets (Classic, macOS / Modern, & Destroy FX)
 */
const SLIDE_TRANSITIONS = [
  // Classic
  { id: 'slide', label: 'Slide', group: 'classic' },
  { id: 'fade', label: 'Fade', group: 'classic' },
  { id: 'zoom', label: 'Zoom', group: 'classic' },
  { id: 'flip', label: '3D Flip', group: 'classic' },
  // macOS & Modern UI
  { id: 'genie', label: 'macOS Genie', group: 'modern' },
  { id: 'stage', label: 'Stage Manager', group: 'modern' },
  { id: 'cube', label: '3D Cube', group: 'modern' },
  { id: 'blur', label: 'Blur Morph', group: 'modern' },
  { id: 'iris', label: 'Iris', group: 'modern' },
  { id: 'curtain', label: 'Curtain', group: 'modern' },
  // Destructive / Dramatic FX
  { id: 'burn', label: 'Burn', group: 'destroy' },
  { id: 'rip', label: 'Paper Rip', group: 'destroy' },
  { id: 'shatter', label: 'Shatter', group: 'destroy' },
  { id: 'glitch', label: 'Glitch', group: 'destroy' },
  { id: 'random', label: 'Random', group: 'destroy' },
];

/**
 * Selectable Easing Curves
 */
const EASING_PRESETS = [
  { id: 'smooth', label: 'Smooth', css: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  { id: 'spring', label: 'Apple Spring', css: 'cubic-bezier(0.34, 1.38, 0.64, 1)' },
  { id: 'snappy', label: 'Snappy', css: 'cubic-bezier(0.16, 1, 0.3, 1)' },
  { id: 'dramatic', label: 'Dramatic', css: 'cubic-bezier(0.76, 0, 0.24, 1)' },
  { id: 'linear', label: 'Linear', css: 'linear' },
  { id: 'stepped', label: 'Stepped', css: 'steps(8, end)' },
];

/**
 * Seamless 3x3 jagged polygon shards for the Shatter (Destroy) transition
 * Interior vertices are offset organically so all 9 shards tile 100% of the slide with zero gaps.
 */
const SHATTER_SHARDS = [
  { clip: 'polygon(0% 0%, 35% 0%, 31% 36%, 0% 32%)', dx: -165, dy: -115, rx: 42, ry: -55, rz: -34, delay: 0.0 },
  { clip: 'polygon(35% 0%, 68% 0%, 64% 31%, 31% 36%)', dx: 12, dy: -160, rx: 58, ry: 18, rz: 22, delay: 0.04 },
  { clip: 'polygon(68% 0%, 100% 0%, 100% 35%, 64% 31%)', dx: 175, dy: -105, rx: 38, ry: 60, rz: 38, delay: 0.02 },
  { clip: 'polygon(0% 32%, 31% 36%, 36% 68%, 0% 65%)', dx: -190, dy: 25, rx: -22, ry: -68, rz: -28, delay: 0.05 },
  { clip: 'polygon(31% 36%, 64% 31%, 69% 64%, 36% 68%)', dx: 8, dy: 65, rx: 72, ry: -35, rz: 48, delay: 0.0 },
  { clip: 'polygon(64% 31%, 100% 35%, 100% 69%, 69% 64%)', dx: 195, dy: 30, rx: -25, ry: 70, rz: 30, delay: 0.06 },
  { clip: 'polygon(0% 65%, 36% 68%, 32% 100%, 0% 100%)', dx: -150, dy: 165, rx: -50, ry: -45, rz: -42, delay: 0.08 },
  { clip: 'polygon(36% 68%, 69% 64%, 65% 100%, 32% 100%)', dx: -15, dy: 195, rx: -64, ry: 20, rz: -18, delay: 0.03 },
  { clip: 'polygon(69% 64%, 100% 69%, 100% 100%, 65% 100%)', dx: 160, dy: 170, rx: -48, ry: 52, rz: 44, delay: 0.07 },
];

/**
 * Complementary jagged tear polygons for the Paper Rip transition
 */
const RIP_LEFT_CLIP =
  'polygon(0% 0%, 51% 0%, 47% 12%, 53% 24%, 46% 37%, 54% 49%, 48% 62%, 53% 75%, 47% 88%, 51% 100%, 0% 100%)';
const RIP_RIGHT_CLIP =
  'polygon(51% 0%, 100% 0%, 100% 100%, 51% 100%, 47% 88%, 53% 75%, 48% 62%, 54% 49%, 46% 37%, 53% 24%, 47% 12%)';

/**
 * Injected CSS Keyframes for directional Next / Previous slide transitions
 * Supports dynamic intensity scaling via CSS custom property `--tx-intensity`.
 */
function SlideTransitionStyles() {
  return (
    <style>{`
      /* 1. FADE */
      @keyframes txFadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes txFadeOut { from { opacity: 1; } to { opacity: 0; } }

      /* 2. SLIDE (Directional Push) */
      @keyframes txSlideInNext { from { transform: translateX(calc(100% * var(--tx-intensity, 1))); } to { transform: translateX(0); } }
      @keyframes txSlideOutNext { from { transform: translateX(0); } to { transform: translateX(calc(-100% * var(--tx-intensity, 1))); } }
      @keyframes txSlideInPrev { from { transform: translateX(calc(-100% * var(--tx-intensity, 1))); } to { transform: translateX(0); } }
      @keyframes txSlideOutPrev { from { transform: translateX(0); } to { transform: translateX(calc(100% * var(--tx-intensity, 1))); } }

      /* 3. ZOOM */
      @keyframes txZoomInNext { from { opacity: 0; transform: scale(calc(1 - 0.2 * var(--tx-intensity, 1))); } to { opacity: 1; transform: scale(1); } }
      @keyframes txZoomOutNext { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(calc(1 + 0.2 * var(--tx-intensity, 1))); } }
      @keyframes txZoomInPrev { from { opacity: 0; transform: scale(calc(1 + 0.2 * var(--tx-intensity, 1))); } to { opacity: 1; transform: scale(1); } }
      @keyframes txZoomOutPrev { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(calc(1 - 0.2 * var(--tx-intensity, 1))); } }

      /* 4. 3D FLIP */
      @keyframes txFlipInNext {
        0% { opacity: 0; transform: rotateY(calc(90deg * var(--tx-intensity, 1))) scale(0.92); }
        45% { opacity: 0; }
        100% { opacity: 1; transform: rotateY(0deg) scale(1); }
      }
      @keyframes txFlipOutNext {
        0% { opacity: 1; transform: rotateY(0deg) scale(1); }
        55% { opacity: 0; }
        100% { opacity: 0; transform: rotateY(calc(-90deg * var(--tx-intensity, 1))) scale(0.92); }
      }
      @keyframes txFlipInPrev {
        0% { opacity: 0; transform: rotateY(calc(-90deg * var(--tx-intensity, 1))) scale(0.92); }
        45% { opacity: 0; }
        100% { opacity: 1; transform: rotateY(0deg) scale(1); }
      }
      @keyframes txFlipOutPrev {
        0% { opacity: 1; transform: rotateY(0deg) scale(1); }
        55% { opacity: 0; }
        100% { opacity: 0; transform: rotateY(calc(90deg * var(--tx-intensity, 1))) scale(0.92); }
      }

      /* 5. macOS GENIE (Dock funnel warp) */
      @keyframes txGenieOutNext {
        0% { transform-origin: 50% 100%; transform: translateY(0) scale(1, 1) skewX(0deg); opacity: 1; }
        45% { transform-origin: 50% 100%; transform: translateY(18%) scale(calc(0.55 / var(--tx-intensity, 1)), 0.85) skewX(calc(16deg * var(--tx-intensity, 1))); opacity: 0.92; }
        100% { transform-origin: 50% 100%; transform: translateY(62%) scale(0.06, 0.08) skewX(calc(28deg * var(--tx-intensity, 1))); opacity: 0; }
      }
      @keyframes txGenieInNext {
        0% { transform-origin: 50% 100%; transform: translateY(58%) scale(0.08, 0.1) skewX(calc(-24deg * var(--tx-intensity, 1))); opacity: 0; }
        55% { transform-origin: 50% 100%; transform: translateY(12%) scale(0.68, 0.9) skewX(calc(-10deg * var(--tx-intensity, 1))); opacity: 0.95; }
        100% { transform-origin: 50% 100%; transform: translateY(0) scale(1, 1) skewX(0deg); opacity: 1; }
      }
      @keyframes txGenieOutPrev {
        0% { transform-origin: 50% 100%; transform: translateY(0) scale(1, 1) skewX(0deg); opacity: 1; }
        45% { transform-origin: 50% 100%; transform: translateY(18%) scale(calc(0.55 / var(--tx-intensity, 1)), 0.85) skewX(calc(-16deg * var(--tx-intensity, 1))); opacity: 0.92; }
        100% { transform-origin: 50% 100%; transform: translateY(62%) scale(0.06, 0.08) skewX(calc(-28deg * var(--tx-intensity, 1))); opacity: 0; }
      }
      @keyframes txGenieInPrev {
        0% { transform-origin: 50% 100%; transform: translateY(58%) scale(0.08, 0.1) skewX(calc(24deg * var(--tx-intensity, 1))); opacity: 0; }
        55% { transform-origin: 50% 100%; transform: translateY(12%) scale(0.68, 0.9) skewX(calc(10deg * var(--tx-intensity, 1))); opacity: 0.95; }
        100% { transform-origin: 50% 100%; transform: translateY(0) scale(1, 1) skewX(0deg); opacity: 1; }
      }

      /* 6. macOS STAGE MANAGER (3D angled side-rail glide) */
      @keyframes txStageOutNext {
        0% { transform: translateX(0) translateZ(0) rotateY(0deg) scale(1); opacity: 1; filter: brightness(1); }
        100% { transform: translateX(calc(-58% * var(--tx-intensity, 1))) translateZ(-260px) rotateY(calc(34deg * var(--tx-intensity, 1))) scale(0.62); opacity: 0; filter: brightness(0.55); }
      }
      @keyframes txStageInNext {
        0% { transform: translateX(calc(58% * var(--tx-intensity, 1))) translateZ(-260px) rotateY(calc(-34deg * var(--tx-intensity, 1))) scale(0.62); opacity: 0; filter: brightness(0.65); }
        100% { transform: translateX(0) translateZ(0) rotateY(0deg) scale(1); opacity: 1; filter: brightness(1); }
      }
      @keyframes txStageOutPrev {
        0% { transform: translateX(0) translateZ(0) rotateY(0deg) scale(1); opacity: 1; filter: brightness(1); }
        100% { transform: translateX(calc(58% * var(--tx-intensity, 1))) translateZ(-260px) rotateY(calc(-34deg * var(--tx-intensity, 1))) scale(0.62); opacity: 0; filter: brightness(0.55); }
      }
      @keyframes txStageInPrev {
        0% { transform: translateX(calc(-58% * var(--tx-intensity, 1))) translateZ(-260px) rotateY(calc(34deg * var(--tx-intensity, 1))) scale(0.62); opacity: 0; filter: brightness(0.65); }
        100% { transform: translateX(0) translateZ(0) rotateY(0deg) scale(1); opacity: 1; filter: brightness(1); }
      }

      /* 7. 3D CUBE */
      @keyframes txCubeInNext {
        from { transform-origin: left center; transform: translateX(100%) rotateY(calc(72deg * var(--tx-intensity, 1))); filter: brightness(0.75); }
        to { transform-origin: left center; transform: translateX(0) rotateY(0deg); filter: brightness(1); }
      }
      @keyframes txCubeOutNext {
        from { transform-origin: right center; transform: translateX(0) rotateY(0deg); filter: brightness(1); }
        to { transform-origin: right center; transform: translateX(-100%) rotateY(calc(-72deg * var(--tx-intensity, 1))); filter: brightness(0.55); }
      }
      @keyframes txCubeInPrev {
        from { transform-origin: right center; transform: translateX(-100%) rotateY(calc(-72deg * var(--tx-intensity, 1))); filter: brightness(0.75); }
        to { transform-origin: right center; transform: translateX(0) rotateY(0deg); filter: brightness(1); }
      }
      @keyframes txCubeOutPrev {
        from { transform-origin: left center; transform: translateX(0) rotateY(0deg); filter: brightness(1); }
        to { transform-origin: left center; transform: translateX(100%) rotateY(calc(72deg * var(--tx-intensity, 1))); filter: brightness(0.55); }
      }

      /* 8. IRIS WIPE */
      @keyframes txIrisInNext {
        from { clip-path: circle(0% at 50% 50%); }
        to { clip-path: circle(100% at 50% 50%); }
      }
      @keyframes txIrisOutNext {
        from { filter: brightness(1); transform: scale(1); }
        to { filter: brightness(0.75); transform: scale(0.97); }
      }
      @keyframes txIrisInPrev {
        from { filter: brightness(0.75); transform: scale(0.97); }
        to { filter: brightness(1); transform: scale(1); }
      }
      @keyframes txIrisOutPrev {
        from { clip-path: circle(100% at 50% 50%); }
        to { clip-path: circle(0% at 50% 50%); }
      }

      /* 9. CURTAIN SPLIT */
      @keyframes txCurtainInNext {
        from { clip-path: inset(0 50% 0 50%); transform: scale(1.04); }
        to { clip-path: inset(0 0% 0 0%); transform: scale(1); }
      }
      @keyframes txCurtainOutNext {
        from { opacity: 1; transform: scale(1); }
        to { opacity: 0.35; transform: scale(0.96); }
      }
      @keyframes txCurtainInPrev {
        from { opacity: 0.35; transform: scale(0.96); }
        to { opacity: 1; transform: scale(1); }
      }
      @keyframes txCurtainOutPrev {
        from { clip-path: inset(0 0% 0 0%); transform: scale(1); }
        to { clip-path: inset(0 50% 0 50%); transform: scale(1.04); }
      }

      /* 10. BLUR MORPH */
      @keyframes txBlurInNext {
        from { opacity: 0; filter: blur(calc(18px * var(--tx-intensity, 1))); transform: translateX(calc(42px * var(--tx-intensity, 1))) scale(1.05); }
        to { opacity: 1; filter: blur(0px); transform: translateX(0) scale(1); }
      }
      @keyframes txBlurOutNext {
        from { opacity: 1; filter: blur(0px); transform: translateX(0) scale(1); }
        to { opacity: 0; filter: blur(calc(18px * var(--tx-intensity, 1))); transform: translateX(calc(-42px * var(--tx-intensity, 1))) scale(0.95); }
      }
      @keyframes txBlurInPrev {
        from { opacity: 0; filter: blur(calc(18px * var(--tx-intensity, 1))); transform: translateX(calc(-42px * var(--tx-intensity, 1))) scale(1.05); }
        to { opacity: 1; filter: blur(0px); transform: translateX(0) scale(1); }
      }
      @keyframes txBlurOutPrev {
        from { opacity: 1; filter: blur(0px); transform: translateX(0) scale(1); }
        to { opacity: 0; filter: blur(calc(18px * var(--tx-intensity, 1))); transform: translateX(calc(42px * var(--tx-intensity, 1))) scale(0.95); }
      }

      /* 11. BURN / INCINERATE */
      @keyframes txBurnOutNext {
        0% { clip-path: inset(0 0 0 0); filter: brightness(1) sepia(0) contrast(1); }
        30% { filter: brightness(1.15) sepia(0.55) saturate(2.2) contrast(1.25); }
        100% { clip-path: inset(0 0 0 100%); filter: brightness(0.45) sepia(1) saturate(3.2) contrast(1.8); }
      }
      @keyframes txBurnOutPrev {
        0% { clip-path: inset(0 0 0 0); filter: brightness(1) sepia(0) contrast(1); }
        30% { filter: brightness(1.15) sepia(0.55) saturate(2.2) contrast(1.25); }
        100% { clip-path: inset(0 100% 0 0); filter: brightness(0.45) sepia(1) saturate(3.2) contrast(1.8); }
      }
      @keyframes txBurnFlameNext {
        0% { left: -8%; opacity: 0; }
        10% { opacity: 1; }
        90% { opacity: 1; }
        100% { left: 104%; opacity: 0; }
      }
      @keyframes txBurnFlamePrev {
        0% { left: 104%; opacity: 0; }
        10% { opacity: 1; }
        90% { opacity: 1; }
        100% { left: -8%; opacity: 0; }
      }
      @keyframes txRevealUnder {
        from { transform: scale(1.03); filter: brightness(0.72); }
        to { transform: scale(1); filter: brightness(1); }
      }

      /* 12. PAPER RIP / TEAR */
      @keyframes txRipLeft {
        0% { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 1; }
        20% { transform: translate3d(calc(-10px * var(--tx-intensity, 1)), 4px, 0) rotate(calc(-2deg * var(--tx-intensity, 1))); opacity: 1; }
        100% { transform: translate3d(calc(-58% * var(--tx-intensity, 1)), calc(24% * var(--tx-intensity, 1)), 40px) rotate(calc(-18deg * var(--tx-intensity, 1))); opacity: 0; }
      }
      @keyframes txRipRight {
        0% { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 1; }
        20% { transform: translate3d(calc(10px * var(--tx-intensity, 1)), -4px, 0) rotate(calc(2deg * var(--tx-intensity, 1))); opacity: 1; }
        100% { transform: translate3d(calc(58% * var(--tx-intensity, 1)), calc(24% * var(--tx-intensity, 1)), 40px) rotate(calc(18deg * var(--tx-intensity, 1))); opacity: 0; }
      }

      /* 13. SHATTER / DESTROY */
      @keyframes txShardExplode {
        0% { transform: translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1); opacity: 1; filter: brightness(1); }
        12% { filter: brightness(1.35); }
        100% {
          transform: translate3d(var(--shard-x), var(--shard-y), 140px)
            rotateX(var(--shard-rx)) rotateY(var(--shard-ry)) rotateZ(var(--shard-rz)) scale(0.72);
          opacity: 0;
          filter: brightness(0.6);
        }
      }

      /* 14. DIGITAL GLITCH */
      @keyframes txGlitchInNext {
        0% { opacity: 0; transform: translateX(calc(24px * var(--tx-intensity, 1))) skewX(calc(-10deg * var(--tx-intensity, 1))); filter: hue-rotate(60deg) contrast(1.6); clip-path: inset(15% 0 60% 0); }
        25% { opacity: 1; transform: translateX(calc(-12px * var(--tx-intensity, 1))) skewX(calc(6deg * var(--tx-intensity, 1))); filter: hue-rotate(-40deg) contrast(1.3); clip-path: inset(40% 0 10% 0); }
        55% { opacity: 1; transform: translateX(6px) skewX(-3deg); filter: hue-rotate(15deg); clip-path: inset(5% 0 15% 0); }
        100% { opacity: 1; transform: translateX(0) skewX(0deg); filter: none; clip-path: inset(0 0 0 0); }
      }
      @keyframes txGlitchOutNext {
        0% { opacity: 1; transform: translateX(0) skewX(0deg); filter: none; }
        40% { opacity: 0.85; transform: translateX(calc(-16px * var(--tx-intensity, 1))) skewX(calc(8deg * var(--tx-intensity, 1))); filter: hue-rotate(-50deg) contrast(1.5); }
        100% { opacity: 0; transform: translateX(calc(-32px * var(--tx-intensity, 1))) skewX(calc(-12deg * var(--tx-intensity, 1))); filter: blur(4px); }
      }
      @keyframes txGlitchInPrev {
        0% { opacity: 0; transform: translateX(calc(-24px * var(--tx-intensity, 1))) skewX(calc(10deg * var(--tx-intensity, 1))); filter: hue-rotate(-60deg) contrast(1.6); clip-path: inset(55% 0 10% 0); }
        25% { opacity: 1; transform: translateX(calc(12px * var(--tx-intensity, 1))) skewX(calc(-6deg * var(--tx-intensity, 1))); filter: hue-rotate(40deg) contrast(1.3); clip-path: inset(10% 0 35% 0); }
        55% { opacity: 1; transform: translateX(-6px) skewX(3deg); filter: hue-rotate(-15deg); clip-path: inset(12% 0 5% 0); }
        100% { opacity: 1; transform: translateX(0) skewX(0deg); filter: none; clip-path: inset(0 0 0 0); }
      }
      @keyframes txGlitchOutPrev {
        0% { opacity: 1; transform: translateX(0) skewX(0deg); filter: none; }
        40% { opacity: 0.85; transform: translateX(calc(16px * var(--tx-intensity, 1))) skewX(calc(-8deg * var(--tx-intensity, 1))); filter: hue-rotate(50deg) contrast(1.5); }
        100% { opacity: 0; transform: translateX(calc(32px * var(--tx-intensity, 1))) skewX(calc(12deg * var(--tx-intensity, 1))); filter: blur(4px); }
      }
    `}</style>
  );
}

/**
 * Helper to resolve CSS animation strings, variables, and layering for a transition
 */
function getTransitionStyles(type, direction, config) {
  const dir = direction >= 0 ? 'Next' : 'Prev';
  const duration = `${config.duration}ms`;
  const easingObj = EASING_PRESETS.find((e) => e.id === config.easing) || EASING_PRESETS[0];
  const easing =
    type === 'glitch' && config.easing === 'smooth'
      ? 'steps(6, end)'
      : easingObj.css;

  const map = {
    fade: { in: 'txFadeIn', out: 'txFadeOut' },
    slide: { in: `txSlideIn${dir}`, out: `txSlideOut${dir}` },
    zoom: { in: `txZoomIn${dir}`, out: `txZoomOut${dir}` },
    flip: { in: `txFlipIn${dir}`, out: `txFlipOut${dir}` },
    genie: { in: `txGenieIn${dir}`, out: `txGenieOut${dir}` },
    stage: { in: `txStageIn${dir}`, out: `txStageOut${dir}` },
    cube: { in: `txCubeIn${dir}`, out: `txCubeOut${dir}` },
    iris: { in: `txIrisIn${dir}`, out: `txIrisOut${dir}` },
    curtain: { in: `txCurtainIn${dir}`, out: `txCurtainOut${dir}` },
    blur: { in: `txBlurIn${dir}`, out: `txBlurOut${dir}` },
    burn: { in: 'txRevealUnder', out: `txBurnOut${dir}` },
    rip: { in: 'txRevealUnder', out: 'none' },
    shatter: { in: 'txRevealUnder', out: 'none' },
    glitch: { in: `txGlitchIn${dir}`, out: `txGlitchOut${dir}` },
  };

  const pair = map[type] || map.slide;
  const outgoingOnTop =
    type === 'burn' ||
    type === 'rip' ||
    type === 'shatter' ||
    ((type === 'iris' || type === 'curtain') && direction < 0);

  const sharedVars = { '--tx-intensity': String(config.intensity) };

  return {
    duration,
    easing,
    sharedVars,
    incomingStyle: {
      ...sharedVars,
      animation: `${pair.in} ${duration} ${easing} both`,
      zIndex: outgoingOnTop ? 10 : 12,
    },
    outgoingStyle: {
      ...sharedVars,
      animation: pair.out === 'none' ? undefined : `${pair.out} ${duration} ${easing} both`,
      zIndex: outgoingOnTop ? 12 : 10,
    },
  };
}

/**
 * Procedural Frost Border Canvas Overlay
 * Renders delicate dendritic ice crystals confined to a narrow rim along all four edges
 * of the slide card when `isFrozen` is true, and smoothly melts them away when false.
 */
function FrostBorderOverlay({ isFrozen, intensity = 0.35 }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const animFrameRef = useRef(null);
  const progressRef = useRef(0);
  const intensityRef = useRef(intensity);
  const crystalsRef = useRef([]);
  const grainsRef = useRef([]);
  const dimensionsRef = useRef({ width: 0, height: 0 });

  // Keep latest intensity available inside animation loop
  useEffect(() => {
    intensityRef.current = intensity;
  }, [intensity]);

  // Generate delicate procedural frost crystal geometry along all four borders
  const generateFrostGeometry = useCallback((width, height) => {
    if (width <= 0 || height <= 0) return;

    const crystals = [];
    const grains = [];
    const minDim = Math.min(width, height);
    const maxReach = minDim * 0.085; // Tight perimeter reach (~3%-8%, keeping center completely clear)

    // Helper to recursively build a delicate dendritic ice fern
    const buildBranch = (x, y, angle, length, depth, maxDepth, startDelay, thickness) => {
      const segments = [];
      const endX = x + Math.cos(angle) * length;
      const endY = y + Math.sin(angle) * length;

      segments.push({
        x1: x,
        y1: y,
        x2: endX,
        y2: endY,
        thickness,
        delay: startDelay,
        duration: 0.22 + Math.random() * 0.15,
        alpha: 0.28 + (1 - depth / maxDepth) * 0.34,
        isHighlight: Math.random() > 0.45,
      });

      if (depth < maxDepth && length > 3) {
        const subBranches = depth === 0 ? 2 : 2;
        for (let i = 0; i < subBranches; i++) {
          const t = 0.4 + (i / subBranches) * 0.45 + Math.random() * 0.1;
          const bx = x + (endX - x) * t;
          const by = y + (endY - y) * t;
          const side = i % 2 === 0 ? 1 : -1;
          const spread = (0.45 + Math.random() * 0.35) * side;
          const subLen = length * (0.45 + Math.random() * 0.2);
          const subDelay = Math.min(0.85, startDelay + t * 0.22);

          segments.push(
            ...buildBranch(
              bx,
              by,
              angle + spread,
              subLen,
              depth + 1,
              maxDepth,
              subDelay,
              Math.max(0.35, thickness * 0.62)
            )
          );
        }

        // Continue main stem slightly deflected
        if (Math.random() > 0.35) {
          segments.push(
            ...buildBranch(
              endX,
              endY,
              angle + (Math.random() - 0.5) * 0.28,
              length * 0.55,
              depth + 1,
              maxDepth,
              Math.min(0.85, startDelay + 0.18),
              Math.max(0.35, thickness * 0.65)
            )
          );
        }
      }

      return segments;
    };

    // Spawn crystals along each edge
    const spawnAlongEdge = (count, getOriginAndAngle) => {
      for (let i = 0; i < count; i++) {
        const ratio = (i + Math.random() * 0.8) / count;
        const { x, y, baseAngle, cornerBoost } = getOriginAndAngle(ratio);
        const length = maxReach * (0.28 + Math.random() * 0.42) * cornerBoost;
        const angle = baseAngle + (Math.random() - 0.5) * 0.6;
        const startDelay = Math.random() * 0.28;
        const thickness = 0.55 + Math.random() * 0.7;

        crystals.push(
          ...buildBranch(x, y, angle, length, 0, 2, startDelay, thickness)
        );
      }
    };

    // Top & Bottom edges (lower density, slightly deeper only at corners)
    const horizCount = Math.max(20, Math.floor(width / 38));
    spawnAlongEdge(horizCount, (r) => {
      const cornerDist = Math.min(r, 1 - r);
      const cornerBoost = cornerDist < 0.14 ? 1.45 : 0.9;
      return { x: r * width, y: -1, baseAngle: Math.PI / 2, cornerBoost };
    });
    spawnAlongEdge(horizCount, (r) => {
      const cornerDist = Math.min(r, 1 - r);
      const cornerBoost = cornerDist < 0.14 ? 1.45 : 0.9;
      return { x: r * width, y: height + 1, baseAngle: -Math.PI / 2, cornerBoost };
    });

    // Left & Right edges
    const vertCount = Math.max(14, Math.floor(height / 36));
    spawnAlongEdge(vertCount, (r) => {
      const cornerDist = Math.min(r, 1 - r);
      const cornerBoost = cornerDist < 0.16 ? 1.4 : 0.9;
      return { x: -1, y: r * height, baseAngle: 0, cornerBoost };
    });
    spawnAlongEdge(vertCount, (r) => {
      const cornerDist = Math.min(r, 1 - r);
      const cornerBoost = cornerDist < 0.16 ? 1.4 : 0.9;
      return { x: width + 1, y: r * height, baseAngle: Math.PI, cornerBoost };
    });

    // Light crystalline rime/sparkle grains near the very perimeter
    const grainCount = Math.floor((width + height) * 0.35);
    for (let i = 0; i < grainCount; i++) {
      const edge = Math.floor(Math.random() * 4);
      const depthDist = Math.pow(Math.random(), 2.6) * maxReach * 0.72;
      let gx = 0;
      let gy = 0;

      if (edge === 0) {
        gx = Math.random() * width;
        gy = depthDist;
      } else if (edge === 1) {
        gx = Math.random() * width;
        gy = height - depthDist;
      } else if (edge === 2) {
        gx = depthDist;
        gy = Math.random() * height;
      } else {
        gx = width - depthDist;
        gy = Math.random() * height;
      }

      grains.push({
        x: gx,
        y: gy,
        radius: 0.45 + Math.random() * 1.15,
        delay: (depthDist / maxReach) * 0.65,
        alpha: 0.15 + Math.random() * 0.35,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }

    crystalsRef.current = crystals;
    grainsRef.current = grains;
  }, []);

  // Draw the current frost frame based on progress [0..1] and intensity
  const drawFrost = useCallback((progress, timestamp) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { width, height } = dimensionsRef.current;
    if (!ctx || width <= 0 || height <= 0) return;

    ctx.clearRect(0, 0, width, height);
    if (progress <= 0.005) return;

    const inten = intensityRef.current;
    const minDim = Math.min(width, height);
    const edgeDepth = minDim * 0.065 * progress * (0.55 + 0.45 * inten);

    // 1. Delicate icy rime border gradients along all 4 edges
    const drawEdgeGradient = (x0, y0, x1, y1) => {
      const grad = ctx.createLinearGradient(x0, y0, x1, y1);
      grad.addColorStop(0, `rgba(240, 249, 255, ${0.38 * progress * inten})`);
      grad.addColorStop(0.35, `rgba(186, 230, 253, ${0.16 * progress * inten})`);
      grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
      return grad;
    };

    ctx.save();
    // Top rime
    ctx.fillStyle = drawEdgeGradient(0, 0, 0, edgeDepth);
    ctx.fillRect(0, 0, width, edgeDepth);
    // Bottom rime
    ctx.fillStyle = drawEdgeGradient(0, height, 0, height - edgeDepth);
    ctx.fillRect(0, height - edgeDepth, width, edgeDepth);
    // Left rime
    ctx.fillStyle = drawEdgeGradient(0, 0, edgeDepth, 0);
    ctx.fillRect(0, 0, edgeDepth, height);
    // Right rime
    ctx.fillStyle = drawEdgeGradient(width, 0, width - edgeDepth, 0);
    ctx.fillRect(width - edgeDepth, 0, edgeDepth, height);
    ctx.restore();

    // 2. Draw delicate dendritic frost crystal branches
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const crystals = crystalsRef.current;
    const alphaScale = 0.45 + 0.75 * inten;
    for (let i = 0; i < crystals.length; i++) {
      const seg = crystals[i];
      if (progress <= seg.delay) continue;

      const localP = Math.min(1, (progress - seg.delay) / seg.duration);
      const curX = seg.x1 + (seg.x2 - seg.x1) * localP;
      const curY = seg.y1 + (seg.y2 - seg.y1) * localP;

      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(curX, curY);
      ctx.lineWidth = seg.thickness;
      ctx.strokeStyle = seg.isHighlight
        ? `rgba(248, 252, 255, ${seg.alpha * localP * alphaScale})`
        : `rgba(186, 230, 253, ${seg.alpha * 0.85 * localP * alphaScale})`;
      ctx.stroke();
    }
    ctx.restore();

    // 3. Draw light sparkling frost grains along the frozen perimeter
    ctx.save();
    const grains = grainsRef.current;
    const timeSec = (timestamp || 0) * 0.002;
    for (let i = 0; i < grains.length; i++) {
      const g = grains[i];
      if (progress <= g.delay) continue;
      const localP = Math.min(1, (progress - g.delay) / 0.35);
      const shimmer = 0.72 + 0.28 * Math.sin(timeSec + g.twinklePhase);

      ctx.beginPath();
      ctx.arc(g.x, g.y, g.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(240, 249, 255, ${g.alpha * localP * shimmer * alphaScale})`;
      ctx.fill();
    }
    ctx.restore();
  }, []);

  // Handle responsive canvas sizing via ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      dimensionsRef.current = { width: rect.width, height: rect.height };
      generateFrostGeometry(rect.width, rect.height);
      drawFrost(progressRef.current, performance.now());
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);

    return () => observer.disconnect();
  }, [generateFrostGeometry, drawFrost]);

  // Animate freeze growth & thaw melt
  useEffect(() => {
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const target = isFrozen ? 1 : 0;
      const speed = isFrozen ? 1.35 : 1.9; // Crisp freeze, smooth melt

      if (Math.abs(progressRef.current - target) > 0.003) {
        if (progressRef.current < target) {
          progressRef.current = Math.min(1, progressRef.current + dt * speed);
        } else {
          progressRef.current = Math.max(0, progressRef.current - dt * speed);
        }
        drawFrost(progressRef.current, now);
        animFrameRef.current = requestAnimationFrame(tick);
      } else {
        progressRef.current = target;
        drawFrost(progressRef.current, now);
        // Keep subtle crystalline shimmer alive while frozen
        if (isFrozen) {
          animFrameRef.current = requestAnimationFrame(tick);
        }
      }
    };

    animFrameRef.current = requestAnimationFrame(tick);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isFrozen, drawFrost]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[inherit]"
      aria-hidden="true"
    >
      {/* Gentle frosted-glass edge vignette (strictly at the outer rim, inner ~85-90% completely clear) */}
      <div
        className="absolute inset-0 transition-opacity duration-700 ease-out"
        style={{
          opacity: isFrozen ? Math.min(1, 0.4 + intensity * 0.6) : 0,
          backdropFilter: `blur(${(1.5 + intensity * 1.5).toFixed(1)}px) saturate(110%)`,
          WebkitBackdropFilter: `blur(${(1.5 + intensity * 1.5).toFixed(1)}px) saturate(110%)`,
          maskImage:
            'radial-gradient(ellipse 90% 88% at 50% 50%, transparent 82%, black 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 90% 88% at 50% 50%, transparent 82%, black 100%)',
        }}
      />

      {/* Subtle icy rim & crystalline border */}
      <div
        className="absolute inset-0 rounded-[inherit] transition-all duration-700 ease-out"
        style={{
          opacity: isFrozen ? Math.min(1, 0.45 + intensity * 0.55) : 0,
          boxShadow: `inset 0 0 ${Math.round(14 + intensity * 16)}px rgba(186, 230, 253, ${(0.22 + intensity * 0.22).toFixed(2)}), inset 0 0 6px rgba(255, 255, 255, ${(0.35 + intensity * 0.3).toFixed(2)})`,
          border: '1.5px solid rgba(224, 242, 254, 0.72)',
        }}
      />

      {/* Procedural dendritic frost crystal canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
      />
    </div>
  );
}

/**
 * Animated Borders-to-Center Blackout Overlay
 * Smoothly closes a pitch-black vignette inward from all four borders to the center
 * when `isBlackout` is true, and opens outward from the center when toggled off.
 */
function BlackoutOverlay({ isBlackout }) {
  const overlayRef = useRef(null);
  const animFrameRef = useRef(null);
  const progressRef = useRef(0);

  useEffect(() => {
    let lastTime = performance.now();

    const applyFrame = (rawP) => {
      const el = overlayRef.current;
      if (!el) return;

      if (rawP <= 0.001) {
        el.style.opacity = '0';
        el.style.background = 'transparent';
        return;
      }

      // Smooth cubic ease-in-out curve
      const eased =
        rawP < 0.5
          ? 4 * rawP * rawP * rawP
          : 1 - Math.pow(-2 * rawP + 2, 3) / 2;

      const outerStop = Math.max(0, (1 - eased) * 142);
      const feather = 34 * (1 - eased * 0.7);
      const innerStop = Math.max(0, outerStop - feather);
      const midStop = (innerStop + outerStop) / 2;
      const centerDim = Math.pow(eased, 3);

      el.style.opacity = String(Math.min(1, eased * 3.2));
      el.style.background = `radial-gradient(ellipse at 50% 50%, rgba(0, 0, 0, ${centerDim.toFixed(
        3
      )}) ${innerStop.toFixed(2)}%, rgba(0, 0, 0, ${Math.min(
        1,
        0.82 + centerDim * 0.18
      ).toFixed(3)}) ${midStop.toFixed(2)}%, rgba(0, 0, 0, 1) ${outerStop.toFixed(
        2
      )}%)`;
    };

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const target = isBlackout ? 1 : 0;
      const speed = isBlackout ? 1.55 : 1.75; // ~650ms close, ~570ms reveal

      if (Math.abs(progressRef.current - target) > 0.002) {
        if (progressRef.current < target) {
          progressRef.current = Math.min(1, progressRef.current + dt * speed);
        } else {
          progressRef.current = Math.max(0, progressRef.current - dt * speed);
        }
        applyFrame(progressRef.current);
        animFrameRef.current = requestAnimationFrame(tick);
      } else {
        progressRef.current = target;
        applyFrame(progressRef.current);
      }
    };

    animFrameRef.current = requestAnimationFrame(tick);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isBlackout]);

  return (
    <div
      ref={overlayRef}
      className="pointer-events-none absolute inset-0 z-[25] rounded-[inherit]"
      style={{ opacity: 0 }}
      aria-hidden="true"
    />
  );
}

/**
 * Reusable FrozenSlideCard Component
 * Renders a 16:9 projection slide card with live/frozen/blackout status pill,
 * ambient chilled glow, delicate frost border, and borders-to-center blackout overlay.
 */
export function FrozenSlideCard({
  isFrozen,
  isBlackout = false,
  frostIntensity = 35,
  slideTheme = 'dark',
  slideIndex,
  prevSlideIndex = null,
  prevChildren = null,
  transitionType = 'slide',
  transitionDirection = 1,
  transitionKey = 0,
  transitionConfig = {
    duration: 650,
    easing: 'smooth',
    intensity: 1,
    perspective: 1200,
  },
  totalSlides,
  children,
}) {
  const isDark = slideTheme === 'dark';
  const normalizedIntensity = frostIntensity / 100;
  const isTransitioning = prevSlideIndex !== null && prevChildren !== null;
  const { incomingStyle, outgoingStyle, duration, easing, sharedVars } =
    getTransitionStyles(transitionType, transitionDirection, transitionConfig);

  const surfaceClass = isDark
    ? 'bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 text-slate-100'
    : 'bg-gradient-to-br from-white via-slate-50 to-sky-50/70 text-slate-900';

  const renderSlideLayer = (content, idx, extraStyle = {}, layerKey) => (
    <div
      key={layerKey}
      style={extraStyle}
      className={`absolute inset-0 flex h-full w-full flex-col justify-between p-6 sm:p-10 md:p-12 ${surfaceClass}`}
    >
      {/* Subtle projector surface grain & sheen */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative z-10 flex flex-1 flex-col justify-between">
        {content}

        {/* Subtle Slide Footer Metadata */}
        <div
          className={`mt-auto flex items-center justify-between pt-4 text-[11px] font-medium tracking-wide sm:text-xs ${
            isDark ? 'text-slate-400/80' : 'text-slate-500'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            <span>PROJECTION DECK</span>
          </span>
          <span>
            SLIDE {String(idx + 1).padStart(2, '0')} /{' '}
            {String(totalSlides).padStart(2, '0')}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative w-full">
      <SlideTransitionStyles />

      {/* Ambient stage glow behind the projection card */}
      <div
        className="pointer-events-none absolute -inset-3 rounded-3xl blur-2xl transition-all duration-700"
        style={{
          background: isBlackout
            ? 'radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 0), transparent 80%)'
            : isFrozen
              ? `radial-gradient(circle at 50% 50%, rgba(56, 189, 248, ${(0.16 + normalizedIntensity * 0.18).toFixed(2)}), rgba(186, 230, 253, 0.06) 60%, transparent 80%)`
              : isDark
                ? 'radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.22), rgba(15, 23, 42, 0) 75%)'
                : 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.18), rgba(15, 23, 42, 0) 75%)',
        }}
      />

      {/* 16:9 Slide Projection Surface */}
      <div
        className={`relative aspect-video w-full overflow-hidden rounded-2xl border shadow-2xl transition-all duration-500 ${
          isBlackout
            ? 'border-white/10 shadow-black/90'
            : isFrozen
              ? 'border-sky-200/80 shadow-sky-500/25'
              : isDark
                ? 'border-white/15 shadow-black/70'
                : 'border-slate-300/80 shadow-black/50'
        } ${isDark ? 'bg-slate-950' : 'bg-slate-100'}`}
      >
        {/* Top-Right Status Pill (LIVE vs FROZEN vs BLACKOUT) */}
        <div className="absolute right-4 top-4 z-30 flex items-center gap-2 sm:right-6 sm:top-5">
          <div
            className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wider backdrop-blur-md transition-all duration-500 ${
              isBlackout
                ? 'border-white/15 bg-black/80 text-slate-300'
                : isFrozen
                  ? 'border-sky-200/80 bg-sky-950/75 text-sky-100 shadow-[0_0_18px_rgba(56,189,248,0.55)]'
                  : isDark
                    ? 'border-emerald-400/30 bg-slate-900/75 text-emerald-300'
                    : 'border-emerald-600/25 bg-white/85 text-emerald-700 shadow-sm'
            }`}
          >
            {isBlackout ? (
              <>
                <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                <span>BLACKOUT</span>
              </>
            ) : isFrozen ? (
              <>
                <Snowflake className="h-3.5 w-3.5 animate-spin text-sky-300 [animation-duration:8s]" />
                <span>FROZEN</span>
              </>
            ) : (
              <>
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span>LIVE</span>
              </>
            )}
          </div>
        </div>

        {/* 3D Perspective Stage for Animated Slide Transitions */}
        <div
          className="relative h-full w-full overflow-hidden"
          style={{
            perspective: `${transitionConfig.perspective}px`,
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Special Destructive Outgoing Layers: Shatter, Paper Rip, & Burn */}
          {isTransitioning && transitionType === 'shatter' && (
            <div
              key={`shatter-${transitionKey}`}
              className="pointer-events-none absolute inset-0 z-[14]"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {SHATTER_SHARDS.map((shard, i) => {
                const inten = transitionConfig.intensity;
                const dirSign = transitionDirection >= 0 ? 1 : -1;
                return renderSlideLayer(
                  prevChildren,
                  prevSlideIndex,
                  {
                    clipPath: shard.clip,
                    '--shard-x': `${Math.round(shard.dx * inten * dirSign)}px`,
                    '--shard-y': `${Math.round(shard.dy * inten)}px`,
                    '--shard-rx': `${Math.round(shard.rx * inten)}deg`,
                    '--shard-ry': `${Math.round(shard.ry * inten * dirSign)}deg`,
                    '--shard-rz': `${Math.round(shard.rz * inten * dirSign)}deg`,
                    animation: `txShardExplode ${duration} ${easing} ${Math.round(
                      shard.delay * transitionConfig.duration
                    )}ms both`,
                    filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.45))',
                  },
                  `shard-${transitionKey}-${i}`
                );
              })}
            </div>
          )}

          {isTransitioning && transitionType === 'rip' && (
            <div
              key={`rip-${transitionKey}`}
              className="pointer-events-none absolute inset-0 z-[14]"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {renderSlideLayer(
                prevChildren,
                prevSlideIndex,
                {
                  ...sharedVars,
                  clipPath: RIP_LEFT_CLIP,
                  animation: `txRipLeft ${duration} ${easing} both`,
                  filter: 'drop-shadow(4px 8px 10px rgba(0,0,0,0.45))',
                },
                `rip-left-${transitionKey}`
              )}
              {renderSlideLayer(
                prevChildren,
                prevSlideIndex,
                {
                  ...sharedVars,
                  clipPath: RIP_RIGHT_CLIP,
                  animation: `txRipRight ${duration} ${easing} both`,
                  filter: 'drop-shadow(-4px 8px 10px rgba(0,0,0,0.45))',
                },
                `rip-right-${transitionKey}`
              )}
            </div>
          )}

          {isTransitioning && transitionType === 'burn' && (
            <>
              {renderSlideLayer(
                prevChildren,
                prevSlideIndex,
                outgoingStyle,
                `burn-out-${transitionKey}-${prevSlideIndex}`
              )}
              {/* Glowing fiery ember line sweeping across the burn front */}
              <div
                key={`burn-flame-${transitionKey}`}
                className="pointer-events-none absolute inset-y-0 z-[15] w-16 -translate-x-1/2"
                style={{
                  animation: `${
                    transitionDirection >= 0 ? 'txBurnFlameNext' : 'txBurnFlamePrev'
                  } ${duration} ${easing} both`,
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(234,88,12,0.55) 28%, rgba(251,191,36,0.95) 50%, rgba(254,240,138,0.95) 56%, rgba(220,38,38,0.65) 74%, transparent 100%)',
                  filter: `blur(${Math.max(4, Math.round(7 * transitionConfig.intensity))}px)`,
                  mixBlendMode: 'screen',
                }}
              />
            </>
          )}

          {/* Standard Outgoing Slide Layer */}
          {isTransitioning &&
            transitionType !== 'shatter' &&
            transitionType !== 'rip' &&
            transitionType !== 'burn' &&
            renderSlideLayer(
              prevChildren,
              prevSlideIndex,
              outgoingStyle,
              `out-${transitionKey}-${prevSlideIndex}`
            )}

          {/* Incoming / Active Slide Layer */}
          {renderSlideLayer(
            children,
            slideIndex,
            isTransitioning ? incomingStyle : { zIndex: 10 },
            `in-${transitionKey}-${slideIndex}`
          )}
        </div>

        {/* Delicate Animated Frost Border Overlay */}
        <FrostBorderOverlay isFrozen={isFrozen} intensity={normalizedIntensity} />

        {/* Animated Borders-to-Center Blackout Overlay */}
        <BlackoutOverlay isBlackout={isBlackout} />
      </div>
    </div>
  );
}

/**
 * Sample Slides Data & Renderers
 */
function SlideContent({ slideId, isDark }) {
  switch (slideId) {
    case 0:
      return (
        <div className="flex flex-1 flex-col justify-center">
          <div className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-sky-400">
            <Globe className="h-3.5 w-3.5" />
            <span>Keynote Presentation · 2026</span>
          </div>
          <h1 className="max-w-2xl text-2xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            Cryo-Adaptive{' '}
            <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
              Interface Systems
            </span>
          </h1>
          <p
            className={`mt-3 max-w-xl text-sm leading-relaxed sm:mt-4 sm:text-base ${
              isDark ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            Designing tactile, high-contrast projection surfaces that respond
            instantly to live presenter controls—including frame freeze and
            ambient thermal states.
          </p>
        </div>
      );

    case 1:
      return (
        <div className="flex flex-1 flex-col justify-center">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-sky-400">
            <TrendingUp className="h-4 w-4" />
            <span>Q4 Performance Telemetry</span>
          </div>
          <h2 className="text-xl font-bold sm:text-3xl">
            Global Projection Latency &amp; Throughput
          </h2>

          <div className="mt-5 grid grid-cols-3 gap-3 sm:mt-7 sm:gap-5">
            {[
              { label: 'Frame Stability', value: '99.98%', delta: '+0.4%' },
              { label: 'Render Latency', value: '4.2 ms', delta: '-18%' },
              { label: 'Active Nodes', value: '14.8K', delta: '+32%' },
            ].map((stat) => (
              <div
                key={stat.label}
                className={`rounded-xl border p-3 sm:p-4 ${
                  isDark
                    ? 'border-white/10 bg-white/5'
                    : 'border-slate-200 bg-white/80 shadow-sm'
                }`}
              >
                <div
                  className={`text-[10px] font-medium uppercase tracking-wider sm:text-xs ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {stat.label}
                </div>
                <div className="mt-1 text-lg font-bold sm:text-2xl md:text-3xl">
                  {stat.value}
                </div>
                <div className="mt-1 text-xs font-semibold text-emerald-400">
                  {stat.delta}
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 2:
      return (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <Quote
            className={`mb-3 h-8 w-8 sm:h-10 sm:w-10 ${
              isDark ? 'text-sky-400/70' : 'text-sky-500/80'
            }`}
          />
          <blockquote className="max-w-2xl text-lg font-medium italic leading-relaxed sm:text-2xl md:text-3xl">
            &ldquo;Clarity is not the absence of complexity—it is knowing
            exactly when to pause the frame so the audience can absorb the
            signal.&rdquo;
          </blockquote>
          <div
            className={`mt-4 text-xs font-semibold uppercase tracking-widest sm:text-sm ${
              isDark ? 'text-sky-300/90' : 'text-sky-700'
            }`}
          >
            — Dr. Elena Vance, Visual Systems Lead
          </div>
        </div>
      );

    case 3:
    default:
      return (
        <div className="flex flex-1 flex-col justify-center">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-sky-400">
            <Layers className="h-4 w-4" />
            <span>System Architecture</span>
          </div>
          <h2 className="text-xl font-bold sm:text-3xl">
            Layered Frost Rendering Pipeline
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:mt-6 sm:grid-cols-3 sm:gap-4">
            {[
              {
                icon: Cpu,
                title: '1. Dendritic Canvas',
                desc: 'Procedural branching ice crystals grow inward from all four borders.',
              },
              {
                icon: Snowflake,
                title: '2. Masked Vignette',
                desc: 'Radial backdrop-blur chills the perimeter while keeping text sharp.',
              },
              {
                icon: Lock,
                title: '3. Presenter Lock',
                desc: 'Freezing pauses slide navigation just like a hardware projector.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`rounded-xl border p-3 sm:p-4 ${
                    isDark
                      ? 'border-white/10 bg-white/5'
                      : 'border-slate-200 bg-white/85 shadow-sm'
                  }`}
                >
                  <Icon className="mb-2 h-5 w-5 text-sky-400" />
                  <div className="text-xs font-bold sm:text-sm">{item.title}</div>
                  <p
                    className={`mt-1 text-[11px] leading-snug sm:text-xs ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      );
  }
}

/**
 * Main Application Stage
 */
export default function App() {
  const totalSlides = 4;
  const [slideIndex, setSlideIndex] = useState(0);
  const [prevSlideIndex, setPrevSlideIndex] = useState(null);
  const [transitionType, setTransitionType] = useState('genie');
  const [activeTransition, setActiveTransition] = useState('genie');
  const [transitionDirection, setTransitionDirection] = useState(1);
  const [transitionKey, setTransitionKey] = useState(0);
  const transitionTimerRef = useRef(null);

  // Full Animation Parameter Controls
  const [txDuration, setTxDuration] = useState(650);
  const [txEasing, setTxEasing] = useState('smooth');
  const [txIntensity, setTxIntensity] = useState(1.0);
  const [txPerspective, setTxPerspective] = useState(1200);
  const [txDirectionMode, setTxDirectionMode] = useState('auto'); // 'auto' | 'forward' | 'reverse'
  const [showTxStudio, setShowTxStudio] = useState(true);

  const [isFrozen, setIsFrozen] = useState(false);
  const [isBlackout, setIsBlackout] = useState(false);
  const [frostIntensity, setFrostIntensity] = useState(35);
  const [slideTheme, setSlideTheme] = useState('dark');
  const [lockNotice, setLockNotice] = useState(false);

  const triggerLockNotice = useCallback(() => {
    setLockNotice(true);
    setTimeout(() => setLockNotice(false), 1200);
  }, []);

  const resolveTransitionId = useCallback((type) => {
    if (type !== 'random') return type;
    const pool = SLIDE_TRANSITIONS.filter((t) => t.id !== 'random');
    return pool[Math.floor(Math.random() * pool.length)].id;
  }, []);

  const navigateSlide = useCallback(
    (direction) => {
      if (isFrozen) {
        triggerLockNotice();
        return;
      }

      const chosen = resolveTransitionId(transitionType);
      const effectiveDir =
        txDirectionMode === 'forward'
          ? 1
          : txDirectionMode === 'reverse'
            ? -1
            : direction;

      setSlideIndex((current) => {
        const nextIdx =
          direction > 0
            ? current < totalSlides - 1
              ? current + 1
              : 0
            : current > 0
              ? current - 1
              : totalSlides - 1;
        setPrevSlideIndex(current);
        return nextIdx;
      });

      setActiveTransition(chosen);
      setTransitionDirection(effectiveDir);
      setTransitionKey((k) => k + 1);

      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
      transitionTimerRef.current = setTimeout(() => {
        setPrevSlideIndex(null);
      }, txDuration + 120);
    },
    [
      isFrozen,
      transitionType,
      txDirectionMode,
      txDuration,
      resolveTransitionId,
      triggerLockNotice,
    ]
  );

  // Instant Replay for testing parameter tweaks without changing slides
  const replayTransition = useCallback(() => {
    if (isFrozen) {
      triggerLockNotice();
      return;
    }
    const chosen = resolveTransitionId(transitionType);
    const simulatedPrev = slideIndex > 0 ? slideIndex - 1 : totalSlides - 1;
    const effectiveDir = txDirectionMode === 'reverse' ? -1 : 1;

    setPrevSlideIndex(simulatedPrev);
    setActiveTransition(chosen);
    setTransitionDirection(effectiveDir);
    setTransitionKey((k) => k + 1);

    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
    }
    transitionTimerRef.current = setTimeout(() => {
      setPrevSlideIndex(null);
    }, txDuration + 120);
  }, [
    isFrozen,
    slideIndex,
    transitionType,
    txDirectionMode,
    txDuration,
    resolveTransitionId,
    triggerLockNotice,
  ]);

  const resetTxParams = useCallback(() => {
    setTxDuration(650);
    setTxEasing('smooth');
    setTxIntensity(1.0);
    setTxPerspective(1200);
    setTxDirectionMode('auto');
  }, []);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    };
  }, []);

  const handlePrev = useCallback(() => {
    navigateSlide(-1);
  }, [navigateSlide]);

  const handleNext = useCallback(() => {
    navigateSlide(1);
  }, [navigateSlide]);

  const toggleFreeze = useCallback(() => {
    setIsFrozen((prev) => !prev);
  }, []);

  const toggleBlackout = useCallback(() => {
    setIsBlackout((prev) => !prev);
  }, []);

  // Keyboard shortcuts: 'F' to Freeze/Unfreeze, 'B' to Blackout, ArrowLeft/ArrowRight to navigate
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFreeze();
      } else if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        toggleBlackout();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleFreeze, toggleBlackout, handlePrev, handleNext]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#070b14] px-4 py-8 text-slate-100 selection:bg-sky-500/30 sm:px-6 lg:px-8">
      {/* Subtle overhead projector beam ambiance */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-72 opacity-50 transition-all duration-700"
        style={{
          opacity: isBlackout ? 0.05 : 0.5,
          background: isFrozen
            ? 'radial-gradient(ellipse 60% 100% at 50% 0%, rgba(56, 189, 248, 0.16), transparent 75%)'
            : 'radial-gradient(ellipse 60% 100% at 50% 0%, rgba(99, 102, 241, 0.14), transparent 75%)',
        }}
      />

      <div className="relative z-10 w-full max-w-4xl">
        {/* Slide Projection Card */}
        <FrozenSlideCard
          isFrozen={isFrozen}
          isBlackout={isBlackout}
          frostIntensity={frostIntensity}
          slideTheme={slideTheme}
          slideIndex={slideIndex}
          prevSlideIndex={prevSlideIndex}
          prevChildren={
            prevSlideIndex !== null ? (
              <SlideContent
                slideId={prevSlideIndex}
                isDark={slideTheme === 'dark'}
              />
            ) : null
          }
          transitionType={activeTransition}
          transitionDirection={transitionDirection}
          transitionKey={transitionKey}
          transitionConfig={{
            duration: txDuration,
            easing: txEasing,
            intensity: txIntensity,
            perspective: txPerspective,
          }}
          totalSlides={totalSlides}
        >
          <SlideContent slideId={slideIndex} isDark={slideTheme === 'dark'} />
        </FrozenSlideCard>

        {/* Interactive Controls Bar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-900/80 p-3 shadow-xl backdrop-blur-md sm:px-5 sm:py-3.5">
          {/* Left: Slide Navigation */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous slide"
              className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all ${
                isFrozen
                  ? 'cursor-not-allowed border-white/5 bg-slate-800/40 text-slate-500'
                  : 'border-white/10 bg-slate-800/80 text-slate-200 hover:border-white/25 hover:bg-slate-700 active:scale-95'
              }`}
              title={isFrozen ? 'Unfreeze to navigate slides' : 'Previous slide'}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <span className="min-w-[3.5rem] text-center text-xs font-semibold tabular-nums text-slate-300">
              {slideIndex + 1} / {totalSlides}
            </span>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next slide"
              className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all ${
                isFrozen
                  ? 'cursor-not-allowed border-white/5 bg-slate-800/40 text-slate-500'
                  : 'border-white/10 bg-slate-800/80 text-slate-200 hover:border-white/25 hover:bg-slate-700 active:scale-95'
              }`}
              title={isFrozen ? 'Unfreeze to navigate slides' : 'Next slide'}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Center: Prominent Freeze / Unfreeze + Blackout Toggles + Frost Intensity Slider */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleFreeze}
              className={`group relative flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all duration-300 active:scale-95 ${
                isFrozen
                  ? 'border-sky-300/80 bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.45)] hover:brightness-110'
                  : 'border-sky-400/30 bg-sky-500/10 text-sky-200 hover:border-sky-400/60 hover:bg-sky-500/20'
              }`}
            >
              <Snowflake
                className={`h-4 w-4 transition-transform duration-500 ${
                  isFrozen ? 'rotate-180 text-slate-950' : 'text-sky-400 group-hover:rotate-45'
                }`}
              />
              <span>{isFrozen ? 'Unfreeze' : 'Freeze'}</span>
              <kbd
                className={`ml-0.5 hidden rounded px-1.5 py-0.5 text-[10px] font-bold sm:inline-block ${
                  isFrozen
                    ? 'bg-slate-950/20 text-slate-950'
                    : 'bg-white/10 text-sky-300'
                }`}
              >
                F
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleBlackout}
              className={`group relative flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all duration-300 active:scale-95 ${
                isBlackout
                  ? 'border-white/30 bg-white text-slate-950 shadow-[0_0_22px_rgba(255,255,255,0.22)] hover:bg-slate-100'
                  : 'border-white/15 bg-slate-950/75 text-slate-200 hover:border-white/30 hover:bg-black'
              }`}
            >
              <EyeOff
                className={`h-4 w-4 transition-transform duration-300 ${
                  isBlackout ? 'text-slate-950' : 'text-slate-400 group-hover:text-white'
                }`}
              />
              <span>{isBlackout ? 'Restore' : 'Blackout'}</span>
              <kbd
                className={`ml-0.5 hidden rounded px-1.5 py-0.5 text-[10px] font-bold sm:inline-block ${
                  isBlackout
                    ? 'bg-slate-950/15 text-slate-950'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                B
              </kbd>
            </button>

            <label
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/55 px-3 py-2 text-xs text-slate-300"
              title="Adjust frost border intensity"
            >
              <span className="font-medium text-slate-400">Frost</span>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={frostIntensity}
                onChange={(e) => setFrostIntensity(Number(e.target.value))}
                aria-label="Frost intensity"
                className="h-1.5 w-20 cursor-pointer accent-sky-400"
              />
              <span className="w-8 text-right font-semibold tabular-nums text-sky-300">
                {frostIntensity}%
              </span>
            </label>
          </div>

          {/* Right: Slide Theme Toggle (Dark / Light) */}
          <button
            type="button"
            onClick={() =>
              setSlideTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
            }
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-800/80 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition-all hover:border-white/25 hover:bg-slate-700 active:scale-95"
            title="Toggle slide surface theme"
          >
            {slideTheme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-300" />
                <span className="hidden sm:inline">Light Slide</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-indigo-300" />
                <span className="hidden sm:inline">Dark Slide</span>
              </>
            )}
          </button>
        </div>

        {/* Animation Studio & Transition Controls */}
        <div className="mt-3 rounded-2xl border border-white/10 bg-slate-900/70 p-3.5 backdrop-blur-md">
          {/* Header Row: Title, Replay, & Params Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Wand2 className="h-3.5 w-3.5 text-sky-400" />
              <span>Transition Studio</span>
              <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                {SLIDE_TRANSITIONS.find((t) => t.id === activeTransition)?.label || activeTransition}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={replayTransition}
                className="flex items-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-200 transition-all hover:bg-sky-500/25 active:scale-95"
                title="Preview current animation with your parameters"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Replay</span>
              </button>

              <button
                type="button"
                onClick={() => setShowTxStudio((prev) => !prev)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all active:scale-95 ${
                  showTxStudio
                    ? 'border-white/20 bg-slate-800 text-slate-100'
                    : 'border-white/10 bg-slate-800/50 text-slate-400 hover:text-slate-200'
                }`}
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>Params</span>
              </button>
            </div>
          </div>

          {/* Grouped Transition Presets */}
          <div className="flex flex-col gap-2 border-t border-white/5 pt-2.5">
            {[
              { key: 'classic', label: 'Classic', accent: 'text-slate-400' },
              { key: 'modern', label: 'macOS / Modern', accent: 'text-sky-400' },
              { key: 'destroy', label: 'Destroy / FX', accent: 'text-amber-400' },
            ].map((group) => (
              <div key={group.key} className="flex flex-wrap items-center gap-1.5">
                <span className={`w-28 shrink-0 text-[10px] font-bold uppercase tracking-wider ${group.accent}`}>
                  {group.label}
                </span>
                {SLIDE_TRANSITIONS.filter((t) => t.group === group.key).map((preset) => {
                  const isSelected = transitionType === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setTransitionType(preset.id)}
                      className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all active:scale-95 ${
                        isSelected
                          ? group.key === 'destroy'
                            ? 'border-amber-400/70 bg-amber-500/20 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.22)]'
                            : 'border-sky-400/70 bg-sky-500/20 text-sky-200 shadow-[0_0_12px_rgba(56,189,248,0.22)]'
                          : 'border-white/5 bg-slate-800/60 text-slate-400 hover:border-white/15 hover:bg-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {preset.id === 'burn' && <Flame className="h-3 w-3 text-amber-400" />}
                      {preset.id === 'rip' && <Scissors className="h-3 w-3 text-rose-300" />}
                      {preset.id === 'shatter' && <Zap className="h-3 w-3 text-amber-300" />}
                      {preset.id === 'random' && <Shuffle className="h-3 w-3" />}
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Full Animation Parameter Controls */}
          {showTxStudio && (
            <div className="mt-3 grid grid-cols-1 gap-3 border-t border-white/10 pt-3 sm:grid-cols-2 lg:grid-cols-4">
              {/* Duration */}
              <label className="flex flex-col gap-1.5 rounded-xl border border-white/5 bg-slate-950/60 p-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-400">Duration</span>
                  <span className="font-semibold tabular-nums text-sky-300">
                    {txDuration}ms
                  </span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={2000}
                  step={50}
                  value={txDuration}
                  onChange={(e) => setTxDuration(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </label>

              {/* Intensity */}
              <label className="flex flex-col gap-1.5 rounded-xl border border-white/5 bg-slate-950/60 p-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-400">Intensity</span>
                  <span className="font-semibold tabular-nums text-sky-300">
                    {txIntensity.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={2.0}
                  step={0.1}
                  value={txIntensity}
                  onChange={(e) => setTxIntensity(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </label>

              {/* 3D Perspective */}
              <label className="flex flex-col gap-1.5 rounded-xl border border-white/5 bg-slate-950/60 p-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-400">3D Perspective</span>
                  <span className="font-semibold tabular-nums text-sky-300">
                    {txPerspective}px
                  </span>
                </div>
                <input
                  type="range"
                  min={400}
                  max={2200}
                  step={100}
                  value={txPerspective}
                  onChange={(e) => setTxPerspective(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </label>

              {/* Easing & Direction */}
              <div className="flex flex-col justify-between gap-2 rounded-xl border border-white/5 bg-slate-950/60 p-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-medium text-slate-400">Easing</span>
                  <select
                    value={txEasing}
                    onChange={(e) => setTxEasing(e.target.value)}
                    className="rounded-md border border-white/10 bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-sky-200 outline-none focus:border-sky-400/60"
                  >
                    {EASING_PRESETS.map((curve) => (
                      <option key={curve.id} value={curve.id}>
                        {curve.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <div className="flex items-center gap-1">
                    {['auto', 'forward', 'reverse'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setTxDirectionMode(mode)}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold capitalize transition-all ${
                          txDirectionMode === mode
                            ? 'bg-sky-500/25 text-sky-200'
                            : 'text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={resetTxParams}
                    className="text-[10px] font-semibold text-slate-400 underline-offset-2 hover:text-slate-200 hover:underline"
                    title="Reset animation parameters to defaults"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Subtle feedback line */}
        <div className="mt-3 flex h-5 items-center justify-center text-xs text-slate-400">
          {lockNotice ? (
            <span className="flex items-center gap-1.5 font-medium text-sky-300">
              <Lock className="h-3.5 w-3.5" />
              Projection is frozen — press F or click Unfreeze to change slides.
            </span>
          ) : (
            <span>
              Tip: Press <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-slate-200">F</kbd> to
              freeze, <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-slate-200">B</kbd> for
              blackout, or use arrow keys to navigate slides.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}