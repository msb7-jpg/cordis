# Integrating Modular GLSL Shaders into Cordis (React + Vite + TypeScript)

Yes — you should **never** keep large GLSL shaders inside JavaScript template strings in a real project. Because Cordis uses **Vite + React + TypeScript** (in both `apps/ui` and `apps/broadcast`), you can write clean, C-like `.glsl` / `.vert` / `.frag` files with real `#include` directives, syntax highlighting, and instant hot-reload (HMR).

---

## 1. Recommended Folder Structure (C-Like Modular Shaders)

Instead of one giant 300-line shader string, split shared math utilities (`noise`, `tonemap`) from each visual background effect. If both `apps/ui` (Projector/Preview) and `apps/broadcast` (OBS) need the same backgrounds, place this in a shared package (e.g., `packages/shaders/`) or inside `apps/ui/src/shaders/`:

```text
src/shaders/
├── common/
│   ├── noise.glsl           # hash(), noise(), fbm()
│   ├── tonemap.glsl         # aces(), hulyDotMatrix(), vignette()
│   └── uniforms.glsl        # shared uniform declarations
├── modes/
│   ├── huly-beam.glsl       # Mode 0: Huly vertical beam + cascade
│   ├── horizon-river.glsl   # Mode 1: Horizontal river of light
│   ├── aurora.glsl          # Mode 2: 3D volumetric aurora curtains
│   ├── nebula.glsl          # Mode 3: Domain-warped silk / nebula
│   ├── cross.glsl           # Mode 4: Volumetric atmospheric cross
│   └── embers.glsl          # Mode 5: Sunrise rays & rising embers
├── fullscreen.vert          # 4-line vertex shader (shared by all)
├── main.frag                # Entry point using #include
├── presets.ts               # Typed presets (colors, speed, fog, etc.)
└── ShaderBackground.tsx     # Reusable React + WebGL canvas component
```

---

## 2. Two Ways to Import `.glsl` Files in Vite

### Option A: Zero Plugins (Vite Built-in `?raw`)
Works out of the box with no dependencies. Best if you only have 1–2 standalone shader files.

```ts
import vertSource from './shaders/fullscreen.vert?raw';
import fragSource from './shaders/main.frag?raw';
```

* **Pros:** Zero config, already supported by Vite and TypeScript (`vite/client`).
* **Cons:** No `#include` support across `.glsl` files and no automatic minification.

---

### Option B: `vite-plugin-glsl` (Recommended for Structured C-Like Files)
Gives you real C-style `#include`, automatic comment/whitespace stripping in production builds, and HMR when you save a `.glsl` file.

#### Step 1 — Install the plugin
```bash
bun add -d vite-plugin-glsl
```

#### Step 2 — Register it in `vite.config.ts`
Add it to `apps/ui/vite.config.ts` (and `apps/broadcast/vite.config.ts` if OBS renders shaders too):

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import glsl from 'vite-plugin-glsl';

export default defineConfig({
  plugins: [
    react(),
    glsl({
      include: ['**/*.glsl', '**/*.vert', '**/*.frag'],
      compress: process.env.NODE_ENV === 'production',
      watch: true, // HMR on shader edits
    }),
  ],
});
```

#### Step 3 — Add TypeScript types in `src/vite-env.d.ts`
```ts
/// <reference types="vite/client" />
/// <reference types="vite-plugin-glsl/ext" />
```

---

## 3. Writing Clean Modular GLSL Files

With `vite-plugin-glsl`, your shaders read just like structured C code:

### `src/shaders/common/noise.glsl`
```glsl
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    v += amp * noise(p);
    p = rot * p * 2.02 + vec2(17.1, 31.7);
    amp *= 0.5;
  }
  return v;
}
```

### `src/shaders/main.frag`
```glsl
precision highp float;

#include "./common/uniforms.glsl"
#include "./common/noise.glsl"
#include "./common/tonemap.glsl"
#include "./modes/huly-beam.glsl"
#include "./modes/aurora.glsl"

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y);

  vec3 col = u_c3;
  if (u_mode == 0) {
    col += renderHulyBeam(p, u_time);
  } else if (u_mode == 2) {
    col += renderAurora(p, u_time);
  }

  col = applyPostProcess(col, uv, gl_FragCoord.xy, u_time);
  gl_FragColor = vec4(col, 1.0);
}
```

---

## 4. Production-Ready React Component (`ShaderBackground.tsx`)

### Two Critical Rules for Live Projection Apps (like Cordis)
1. **Never recompile the shader when props change:** Store dynamic props (`speed`, `fog`, `c1`, `scrim`, etc.) in a `useRef` and read that ref inside `requestAnimationFrame`. That way, sliding a knob or transitioning between presets during a church service runs at a rock-solid 60 fps with **zero frame drops or black flashes**.
2. **Use `ResizeObserver` (not just `window.resize`):** In the Operator Console, the same component might sit inside a small 16:9 preview card or a resizable split pane, while in Projector/Broadcast it fills 100vw × 100vh.

```tsx
import { useEffect, useRef } from 'react';
import vertSource from './fullscreen.vert';
import fragSource from './main.frag';

export interface ShaderPresetConfig {
  mode: 0 | 1 | 2 | 3 | 4 | 5;
  c1: [number, number, number];
  c2: [number, number, number];
  c3: [number, number, number];
  speed?: number;
  fog?: number;
  cascade?: number;
  intensity?: number;
  dots?: boolean;
  direction?: 1 | -1;
  scrim?: number; // 0 to 70 (%)
}

interface ShaderBackgroundProps extends ShaderPresetConfig {
  paused?: boolean;
  maxDpr?: number; // Use 1.0 for thumbnails, 1.5 for 4K projectors
  className?: string;
}

export function ShaderBackground({
  mode,
  c1,
  c2,
  c3,
  speed = 0.45,
  fog = 0.55,
  cascade = 1.0,
  intensity = 1.0,
  dots = true,
  direction = 1,
  scrim = 0,
  paused = false,
  maxDpr = 1.5,
  className = 'w-full h-full block',
}: ShaderBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Keep latest uniforms in a ref so prop updates never recompile WebGL
  const paramsRef = useRef({
    mode, c1, c2, c3, speed, fog, cascade, intensity, dots, direction, scrim, paused,
  });
  paramsRef.current = {
    mode, c1, c2, c3, speed, fog, cascade, intensity, dots, direction, scrim, paused,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('[ShaderBackground] Compile error:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, vertSource);
    const fs = compileShader(gl.FRAGMENT_SHADER, fragSource);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('[ShaderBackground] Link error:', gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    // Fullscreen quad (2 triangles)
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const u = {
      res: gl.getUniformLocation(program, 'u_res'),
      time: gl.getUniformLocation(program, 'u_time'),
      mode: gl.getUniformLocation(program, 'u_mode'),
      c1: gl.getUniformLocation(program, 'u_c1'),
      c2: gl.getUniformLocation(program, 'u_c2'),
      c3: gl.getUniformLocation(program, 'u_c3'),
      fog: gl.getUniformLocation(program, 'u_fog'),
      cascade: gl.getUniformLocation(program, 'u_cascade'),
      intensity: gl.getUniformLocation(program, 'u_intensity'),
      dots: gl.getUniformLocation(program, 'u_dots'),
      dir: gl.getUniformLocation(program, 'u_dir'),
      scrim: gl.getUniformLocation(program, 'u_scrim'),
    };

    // ResizeObserver handles both fullscreen projector and resizable console panels
    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    const observer = new ResizeObserver(syncSize);
    observer.observe(canvas);
    syncSize();

    // Accumulate delta time so changing speed never causes a visual jump
    let rafId = 0;
    let shaderTime = 0;
    let lastNow = performance.now();

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - lastNow) * 0.001);
      lastNow = now;

      const p = paramsRef.current;
      if (p.paused) return;

      shaderTime += dt * p.speed;

      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.time, shaderTime);
      gl.uniform1i(u.mode, p.mode);
      gl.uniform3fv(u.c1, p.c1);
      gl.uniform3fv(u.c2, p.c2);
      gl.uniform3fv(u.c3, p.c3);
      gl.uniform1f(u.fog, p.fog);
      gl.uniform1f(u.cascade, p.cascade);
      gl.uniform1f(u.intensity, p.intensity);
      gl.uniform1f(u.dots, p.dots ? 1.0 : 0.0);
      gl.uniform1f(u.dir, p.direction);
      gl.uniform1f(u.scrim, p.scrim / 100);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    rafId = requestAnimationFrame(frame);

    // Clean up GPU memory on unmount
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(program);
    };
  }, [maxDpr]);

  return <canvas ref={canvasRef} className={className} />;
}
```

---

## 5. Practical Tips for Cordis (Picker Grids & IDE Setup)

* **Avoid spawning 15 WebGL contexts in the background picker:** Browsers limit active WebGL contexts to ~8–16 per page. For the **Projector**, **Broadcast**, and **Live Preview**, `<ShaderBackground />` (1–2 contexts total) is ideal. For the **Background Picker gallery** (showing 12+ thumbnails at once), either:
  * Render static `.jpg`/`.webp` thumbnails for the grid and animate only on hover, **or**
  * Reuse the single shared-engine pattern from `cordis-shader-backgrounds.html` (1 hidden WebGL context blitting to lightweight 2D canvases).
* **Smooth transitions between songs/verses:** Because `ShaderBackground` keeps uniforms in a ref, you can lerp `c1`, `c2`, `c3`, and `fog` over ~600ms inside the `frame` loop so switching from a blue Bible background to a warm amber Worship background crossfades smoothly with zero hard cuts.
* **IDE syntax highlighting (VS Code / Cursor):** Install **Shader languages support for VS Code** (`slevesque.shader`) or **WebGL GLSL Editor** (`raczzalan.webgl-glsl-editor`) so `.glsl`, `.vert`, and `.frag` files get full C-like highlighting and compile-time error checks.