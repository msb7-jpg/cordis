precision highp float;

uniform vec2  u_resolution;
uniform float u_time;

// Motion & Physics
uniform float u_riseSpeed;
uniform float u_turbulence;
uniform float u_textureDetail;
uniform float u_silkiness;
uniform float u_wind;
uniform float u_sway;
uniform float u_flicker;

// Shape & Stage Composition
uniform float u_spread;
uniform float u_height;
uniform float u_floorY;
uniform float u_density;
uniform float u_coreHeat;
uniform float u_floorReflect;

// Color Chemistry (Non-rainbow multi-zone emission)
uniform vec3  u_colBase;
uniform vec3  u_colVeil;
uniform vec3  u_colMid;
uniform vec3  u_colTip;
uniform float u_colorShift;
uniform float u_saturation;
uniform float u_bloom;
uniform float u_exposure;
uniform float u_contrast;

// Sparks & Bokeh
uniform float u_sparkDensity;
uniform float u_sparkSpeed;
uniform float u_bokehAmount;

// -----------------------------------------------------------------------
// Fast Hash & Safe Math Helpers
// -----------------------------------------------------------------------
float sq(float v) {
  return v * v;
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

// -----------------------------------------------------------------------
// Authentic 3D Simplex Noise (Organic Non-Periodic Fire Texture)
// -----------------------------------------------------------------------
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

// Chroma-preserving filmic tone curve: keeps deep blues, violets & oranges
// richly jewel-toned while letting only true hot cores bloom to white.
vec3 jewelToneMap(vec3 x) {
  vec3 mapped = x / (1.0 + x * 0.72);
  // Soft shoulder roll-off inspired by ACES without washing out mid blues/violets
  vec3 a = max(x, vec3(0.0));
  vec3 aces = clamp((a * (2.51 * a + 0.03)) / (a * (2.43 * a + 0.59) + 0.14), 0.0, 1.0);
  return mix(mapped, aces, 0.36);
}

// -----------------------------------------------------------------------
// Translucent Filled Silk Flame Sheet (Broad rich body + soft curved fold)
// Unlike hollow neon parentheses, this fills the interior with silky
// translucent ionized smoke while softly brightening one grazed edge!
// Returns vec2(sheerBody, luminousFoldEdge)
// -----------------------------------------------------------------------
vec2 evalSilkVeil(
  float x,
  float h,
  float hStart,
  float hEnd,
  float centerX,
  float halfW,
  float sideBias,
  float foldNoise,
  float smokeNoise,
  float edgeSharpness,
  float hollowAmt
) {
  float u = (h - hStart) / max(hEnd - hStart, 0.02);
  if (u <= 0.0 || u >= 1.0) return vec2(0.0);

  // Asymmetric organic envelope: softly rounded base onset, graceful wispy tail
  float env = pow(max(smoothstep(0.0, 0.22, u), 1e-5), 0.85) * pow(max(smoothstep(1.0, 0.56, u), 1e-5), 0.90);
  float localW = max(halfW, 0.012);
  float s = (x - centerX) / localW;
  float absS = abs(s);
  if (absS > 1.75) return vec2(0.0);

  // Rich translucent billowing chiffon fill (balanced translucency so
  // overlapping layers show crisp depth & dark negative-space pockets)
  float inside = smoothstep(1.10, 0.16, absS);
  float gradTowardEdge = mix(0.32, 1.0, smoothstep(-sideBias * 0.92, sideBias * 0.88, s));
  float cavity = mix(1.0 - hollowAmt * 0.78, 1.0, gradTowardEdge);
  float smokeTex = mix(1.0, smoothstep(-0.64, 0.62, smokeNoise + 0.30 * foldNoise), 0.54 + 0.35 * u_textureDetail);
  float body = inside * cavity * smokeTex;

  // Crisp silky grazed caustic fold — defines layered ribbons without neon rings!
  float edgeSoft = mix(0.24, 0.088, edgeSharpness);
  float edgePos = sideBias * (0.76 + 0.10 * foldNoise);
  float primaryEdge = exp(-sq((s - edgePos) / edgeSoft));
  float edgeEnv = smoothstep(0.05, 0.28, u) * smoothstep(0.96, 0.58, u);
  float edgeBreath = 0.48 + 0.62 * smoothstep(-0.50, 0.55, foldNoise * 0.72 + smokeNoise * 0.36);
  float edge = primaryEdge * edgeBreath * edgeEnv * smoothstep(1.32, 0.86, absS);

  return vec2(body, edge) * env;
}

// -----------------------------------------------------------------------
// Crisp Volumetric Ridged-FBM Silk Flame Stream (Braided Core & Tip)
// Returns vec2(plasmaBody, brightSilkFilament)
// -----------------------------------------------------------------------
vec2 evalFlameStream(
  float x,
  float h,
  float hStart,
  float hEnd,
  float centerX,
  float halfW,
  float nMacro,
  float nFine,
  float nUltra,
  float sharpness
) {
  float u = (h - hStart) / max(hEnd - hStart, 0.02);
  if (u <= 0.0 || u >= 1.0) return vec2(0.0);

  float env = smoothstep(0.0, 0.10, u) * pow(max(1.0 - u, 0.0), 0.68);
  float w = max(halfW, 0.008);
  float s = (x - centerX) / w;
  if (abs(s) > 2.30) return vec2(0.0);

  // Luminous flame body carved organically by upward buoyant flow
  float coreProfile = exp(-sq(s) * 1.95);
  float erosion = smoothstep(0.05, 0.82, coreProfile + (nMacro * 0.34 + nFine * 0.25) * (0.28 + 0.58 * u));
  float body = coreProfile * mix(1.0, erosion, 0.65 * clamp(u_textureDetail, 0.15, 1.2));

  // Silky vertical internal incandescent ridges
  float ridgeA = 1.0 - abs(nFine);
  float ridgeB = 1.0 - abs(nUltra);
  float filamentPow = mix(2.0, 4.4, sharpness);
  float filaments = (pow(max(ridgeA, 0.0), filamentPow) * 0.82 + pow(max(ridgeB, 0.0), filamentPow + 0.8) * 0.54)
                  * exp(-sq(s) * 1.38);

  // Natural upward breakup into delicate smoke wisps at tip
  float tipFade = mix(
    1.0,
    smoothstep(-0.28, 0.52, nMacro * 0.45 + nFine * 0.72 + (1.0 - u) * 0.84),
    smoothstep(0.50, 0.98, u)
  );

  return vec2(body, filaments) * env * tipFade;
}

// -----------------------------------------------------------------------
// Helper: Grounded 3D Chromatic Silk Flame (p.y = 0 at flame's foot!)
// -----------------------------------------------------------------------
vec3 evalFlameCore(vec2 p, float t, float detailMul) {
  float H = max(u_height, 0.25);
  float h = p.y / H;
  if (h < -0.05 || h > 1.16) return vec3(0.0);

  float wScale = max(u_spread, 0.08);
  float maxReach = wScale * 3.0 + abs(u_wind) * 0.45 + 0.18;
  if (abs(p.x) > maxReach) return vec3(0.0);

  float hPos = max(h, 0.0);
  // Seamless vertical fade beneath foot (prevents horizontal clamp step at h = 0)
  float footFade = smoothstep(-0.042, 0.010, h);
  float riseT = t * u_riseSpeed;

  // Gentle breathing flicker
  float pulse = 1.0 + u_flicker * (
    0.044 * sin(t * 2.4) +
    0.028 * sin(t * 4.7 + 1.1) +
    0.016 * sin(t * 7.2 + hPos * 3.6)
  );

  // Sculptural slender S-curve flame spine matching the reference rhythm
  float staticS = 0.08 * sin(clamp(hPos * 4.6, 0.0, 3.14159)) * (1.0 - smoothstep(0.26, 0.58, hPos))
                - 0.24 * sin(clamp((hPos - 0.18) * 3.2, 0.0, 3.14159)) * smoothstep(0.16, 0.40, hPos)
                + 0.30 * pow(max(smoothstep(0.46, 1.00, hPos), 0.0), 1.32);
  float animSway = (
    sin(hPos * 4.4 - riseT * 1.60) * 0.15 +
    sin(hPos * 8.4 - riseT * 2.50 + 1.4) * 0.055
  ) * u_sway * smoothstep(0.02, 0.46, hPos);
  float windShift = u_wind * (0.34 * hPos * hPos + 0.06 * hPos);

  float x = (p.x - (staticS * wScale + animSway * wScale * 1.9 + windShift)) / wScale;

  // ---------------------------------------------------------------------
  // Multi-Stage Vertically Stretched 3D Simplex Noise Field
  // ---------------------------------------------------------------------
  float turb = u_turbulence;
  vec3 cMacro = vec3(x * 0.96, hPos * 1.55 - riseT * 0.85, riseT * 0.22);
  float nM1 = snoise(cMacro);
  float nM2 = snoise(cMacro * 1.85 + vec3(2.9, -riseT * 0.44, 4.1));
  float nMacro = nM1 * 0.66 + nM2 * 0.34;

  float warpAmt = 0.64 * turb * smoothstep(0.02, 0.38, hPos);
  vec3 cFine = vec3(
    x * 2.40 + nMacro * warpAmt,
    hPos * 1.50 - riseT * 1.32 + nM2 * 0.32 * turb,
    riseT * 0.32 + 7.3
  );
  float nFine = snoise(cFine);
  float nUltra = detailMul > 0.5
    ? snoise(vec3(x * 4.4 + nFine * 0.62 * turb, hPos * 2.15 - riseT * 1.65, riseT * 0.40 + 13.7))
    : nFine;

  // Separate billowing noise so left & right veils breathe independently
  float nVeilL = snoise(vec3(x * 1.15 - nM1 * 0.42 * turb, hPos * 1.75 - riseT * 0.96, riseT * 0.26 + 19.2));
  float nVeilR = snoise(vec3(x * 1.22 + nM2 * 0.40 * turb, hPos * 1.60 - riseT * 1.05, riseT * 0.28 + 31.4));

  float hCol = clamp(hPos + (u_colorShift - 0.5) * 0.40, 0.0, 1.25);

  // Rich jewel-toned palette derived smoothly from the 4 user color pickers
  vec3 colIceCyan = mix(u_colBase, vec3(0.88, 0.99, 1.0), 0.78);
  vec3 colCobalt  = mix(u_colBase * vec3(0.20, 0.46, 1.30), u_colVeil * vec3(0.28, 0.26, 1.10), 0.28);
  vec3 colDeepVio = u_colVeil * vec3(0.56, 0.16, 1.00);
  vec3 colOrchid  = mix(u_colVeil, vec3(0.98, 0.30, 1.0), 0.44);
  vec3 colCoral   = mix(u_colVeil, u_colMid, 0.66) * vec3(1.14, 0.86, 0.86);
  vec3 colCrimson = mix(u_colMid, vec3(0.95, 0.08, 0.24), 0.68);
  vec3 colPeach   = mix(u_colMid, vec3(1.0, 0.86, 0.54), 0.58);
  vec3 colAmber   = mix(u_colMid, u_colTip, 0.72);
  vec3 colBurnt   = u_colTip * vec3(0.82, 0.32, 0.04);

  float edgeSharp = clamp(u_silkiness, 0.0, 1.0);
  vec3 flame = vec3(0.0);

  // =====================================================================
  // 0. Tight Atmospheric Glow (preserves pure black studio drama!)
  // =====================================================================
  if (u_bloom > 0.001) {
    float baseHalo  = exp(-sq(x / 1.05) - sq((hPos - 0.06) / 0.13));
    float veilHalo  = exp(-sq((x - 0.06) / 1.08) - sq((hPos - 0.28) / 0.22));
    float upperHalo = exp(-sq((x - 0.26) / 0.78) - sq((hPos - 0.72) / 0.23));

    flame += colCobalt  * baseHalo  * 0.24 * u_bloom;
    flame += colDeepVio * veilHalo  * 0.28 * u_bloom;
    flame += colBurnt   * upperHalo * 0.24 * u_bloom;
  }

  // =====================================================================
  // 1. Asymmetric Translucent Indigo-Violet Outer Veil (Left Side)
  //    Broad silky smoky sheet flowing upward & curling organically —
  //    NO hollow butterfly parenthesis brackets!
  // =====================================================================
  float lFlowX = -0.34 - 0.28 * exp(-sq((hPos - 0.14) / 0.16))
               + 0.22 * smoothstep(0.24, 0.52, hPos)
               + 0.28 * nVeilL * turb * smoothstep(0.02, 0.34, hPos)
               + 0.10 * sin(hPos * 7.5 - riseT * 1.4);
  float lFlowW = mix(0.56, 0.22, smoothstep(0.0, 0.44, hPos)) * (0.90 + 0.26 * nVeilL);
  vec2 vLeftMain = evalSilkVeil(
    x, hPos, -0.02, 0.46,
    lFlowX, lFlowW, -1.0,
    nVeilL, nMacro, edgeSharp * 0.72, 0.58
  );
  vec3 cLeftMain = mix(colCobalt * 0.90, colDeepVio * 1.05, smoothstep(0.02, 0.18, hCol));
  cLeftMain = mix(cLeftMain, colOrchid * 0.90, smoothstep(0.22, 0.44, hCol));
  flame += cLeftMain * (vLeftMain.x * 0.42 + vLeftMain.y * 0.76);

  // Soft lower-left translucent blue-indigo wisp hugging the floor lip
  float lCurlX = -0.44 - 0.18 * smoothstep(0.0, 0.12, hPos) + 0.26 * smoothstep(0.10, 0.26, hPos)
               + 0.20 * nMacro * turb;
  vec2 vLeftCup = evalSilkVeil(
    x, hPos, -0.02, 0.26,
    lCurlX, mix(0.38, 0.18, smoothstep(0.0, 0.24, hPos)), -1.0,
    nMacro, nVeilL, edgeSharp * 0.72, 0.74
  );
  flame += mix(colCobalt * 0.95, colDeepVio, smoothstep(0.03, 0.18, hCol)) * (vLeftCup.x * 0.32 + vLeftCup.y * 0.56);

  // =====================================================================
  // 2. Asymmetric Electric-Blue -> Royal-Violet Silk Sheet (Right Side)
  //    Rises higher & sweeps gracefully inward into the flame waist!
  // =====================================================================
  float rFlowX = 0.28 + 0.26 * exp(-sq((hPos - 0.22) / 0.22))
               - 0.26 * smoothstep(0.32, 0.60, hPos)
               + 0.26 * nVeilR * turb * smoothstep(0.02, 0.42, hPos)
               - 0.10 * sin(hPos * 6.4 - riseT * 1.35 + 0.8);
  float rFlowW = mix(0.58, 0.18, smoothstep(0.02, 0.58, hPos)) * (0.90 + 0.24 * nVeilR);
  vec2 vRightMain = evalSilkVeil(
    x, hPos, -0.02, 0.58,
    rFlowX, rFlowW, 1.0,
    nVeilR, nFine, edgeSharp * 0.84, 0.66
  );
  vec3 cRightMain = mix(u_colBase * 0.88, colCobalt * 1.18, smoothstep(0.02, 0.14, hCol));
  cRightMain = mix(cRightMain, u_colVeil * 1.18, smoothstep(0.14, 0.34, hCol));
  cRightMain = mix(cRightMain, colOrchid, smoothstep(0.38, 0.56, hCol));
  flame += cRightMain * (vRightMain.x * 0.46 + vRightMain.y * 0.88);

  // Lower-right bright cyan-cobalt billowing tongue hugging the glowing base
  float rWingX = 0.34 + 0.16 * nFine * turb + 0.08 * sin(hPos * 10.0 - riseT * 1.6);
  vec2 vRightBlue = evalSilkVeil(
    x, hPos, -0.02, 0.28,
    rWingX, mix(0.38, 0.18, smoothstep(0.0, 0.28, hPos)), 1.0,
    nFine, nMacro, edgeSharp * 0.82, 0.56
  );
  flame += mix(u_colBase, colCobalt * 1.22, smoothstep(0.06, 0.24, hCol)) * (vRightBlue.x * 0.44 + vRightBlue.y * 0.74);

  // =====================================================================
  // 3. Luminous Cyan-Blue Grounded Ignition Base & Compact White-Cyan Heart
  // =====================================================================
  float blueBaseCx = 0.06 * sin(hPos * 10.5 - riseT * 1.6) + 0.15 * nMacro * turb * smoothstep(0.0, 0.20, hPos);
  vec2 sBlueCore = evalFlameStream(
    x, hPos, -0.02, 0.34,
    blueBaseCx, mix(0.56, 0.22, smoothstep(0.0, 0.30, hPos)),
    nMacro, nFine, nUltra, edgeSharp * 0.80
  );
  // Use signed `h` (not clamped `hPos`) so the base pad fades smoothly into the pool!
  float basePad   = exp(-sq(x / 0.66)) * exp(-sq(h / 0.036));
  float baseHeart = exp(-sq((x + 0.03) / 0.28) - sq((h - 0.058) / 0.064)) * (0.86 + 0.26 * nFine);
  float rightKnee = exp(-sq((x - 0.26) / 0.24) - sq((h - 0.115) / 0.072)) * (0.72 + 0.36 * nVeilR);

  flame += mix(colCobalt, u_colBase, 0.72) * (sBlueCore.x * 0.78 + sBlueCore.y * 0.68 + rightKnee * 0.76);
  flame += mix(u_colBase, colIceCyan, 0.48) * basePad * 0.80;
  flame += colIceCyan * baseHeart * 1.02 * u_coreHeat;

  // =====================================================================
  // 4. Delicate Upper-Left Ruby-Crimson Wispy Accent Strand
  // =====================================================================
  float lickCx = -0.36 - 0.16 * sin(clamp((hPos - 0.34) / 0.34, 0.0, 1.0) * 3.14159)
               + 0.18 * nVeilL * turb;
  vec2 vCrimson = evalSilkVeil(
    x, hPos, 0.34, 0.70,
    lickCx, mix(0.09, 0.04, smoothstep(0.34, 0.70, hPos)), -1.0,
    nFine, nVeilL, edgeSharp * 0.90, 0.62
  );
  flame += colCrimson * (vCrimson.x * 0.48 + vCrimson.y * 0.96);

  // =====================================================================
  // 5. Hero Braided Inner Fire Spine (Slender Silk Double-Helix!)
  // =====================================================================
  float spineACx = 0.02 + 0.20 * sin(hPos * 5.8 - riseT * 1.42 + 0.2) * smoothstep(0.05, 0.48, hPos)
                 + 0.20 * nMacro * turb * smoothstep(0.04, 0.60, hPos);
  float spineAW = mix(0.28, 0.105, smoothstep(0.04, 0.88, hPos));
  vec2 sSpineA = evalFlameStream(
    x, hPos, 0.02, 0.90,
    spineACx, spineAW,
    nMacro, nFine, nUltra, edgeSharp * 0.88
  );

  vec3 colSpineA = mix(u_colBase, colOrchid, smoothstep(0.09, 0.24, hCol));
  colSpineA = mix(colSpineA, colCoral, smoothstep(0.24, 0.38, hCol));
  colSpineA = mix(colSpineA, colPeach, smoothstep(0.37, 0.54, hCol));
  colSpineA = mix(colSpineA, colAmber, smoothstep(0.54, 0.74, hCol));
  colSpineA = mix(colSpineA, colBurnt, smoothstep(0.75, 0.98, hCol));

  flame += colSpineA * (sSpineA.x * 0.88 + sSpineA.y * 1.24);

  // Secondary counter-braided orchid/coral/orange ribbon
  float spineBCx = -0.05 - 0.22 * sin(hPos * 6.4 - riseT * 1.62 + 1.3) * smoothstep(0.08, 0.45, hPos)
                 - 0.16 * nVeilR * turb * smoothstep(0.08, 0.52, hPos);
  float spineBW = mix(0.24, 0.085, smoothstep(0.08, 0.78, hPos));
  vec2 sSpineB = evalFlameStream(
    x, hPos, 0.08, 0.78,
    spineBCx, spineBW,
    -nVeilR, nFine * 0.58 + nUltra * 0.42, nMacro, edgeSharp * 0.90
  );
  vec3 colSpineB = mix(colOrchid, colCoral, smoothstep(0.22, 0.40, hCol));
  colSpineB = mix(colSpineB, u_colMid, smoothstep(0.40, 0.62, hCol));
  flame += colSpineB * (sSpineB.x * 0.62 + sSpineB.y * 0.98);

  // Incandescent peach-gold hot vein glowing tightly inside the mid waist
  float midHeat = smoothstep(0.26, 0.46, hCol) * (1.0 - smoothstep(0.56, 0.76, hCol));
  flame += vec3(1.0, 0.93, 0.72) * (sSpineA.y * 0.98 + sSpineA.x * 0.36) * midHeat * u_coreHeat;

  // =====================================================================
  // 6. Slender Razor-Silky Upper Tangerine / Amber Tapered Plume
  // =====================================================================
  float tipCx = 0.08 + 0.12 * sin(hPos * 6.8 - riseT * 1.56 + 0.6)
              + 0.20 * nMacro * turb * smoothstep(0.42, 0.96, hPos);
  float tipW = mix(0.175, 0.036, pow(max(smoothstep(0.42, 1.03, hPos), 0.0), 0.80));
  vec2 sTip = evalFlameStream(
    x, hPos, 0.42, 1.04,
    tipCx, tipW,
    nMacro * 0.62 + nVeilR * 0.38, nFine, nUltra, edgeSharp * 0.90
  );
  vec3 colTipGrad = mix(u_colMid, u_colTip, smoothstep(0.46, 0.72, hCol));
  colTipGrad = mix(colTipGrad, colBurnt * 0.92, smoothstep(0.76, 1.02, hCol));
  flame += colTipGrad * (sTip.x * 0.92 + sTip.y * 1.32);

  // Crisp incandescent golden inner filament running up the upper amber tongue
  float upperCore = smoothstep(0.50, 0.66, hCol) * (1.0 - smoothstep(0.84, 1.00, hCol));
  flame += vec3(1.0, 0.84, 0.44) * sTip.y * 0.76 * upperCore * u_coreHeat;

  // Delicate silky copper-orange tendril curving up the right tip
  float tip2Cx = tipCx + 0.14 + 0.08 * sin(hPos * 8.6 - riseT * 1.80);
  vec2 vTip2 = evalSilkVeil(
    x, hPos, 0.48, 1.00,
    tip2Cx, mix(0.08, 0.03, smoothstep(0.48, 1.0, hPos)), 1.0,
    nFine, nVeilR, edgeSharp * 0.90, 0.68
  );
  flame += mix(u_colTip, colBurnt, smoothstep(0.68, 0.98, hCol)) * (vTip2.x * 0.36 + vTip2.y * 0.80);

  // Subtle warm amber smoky wisp drifting softly off top-right shoulder
  float smokeHalo = exp(-sq((x - (tipCx + 0.13)) / (0.30 + 0.20 * hPos)))
                  * smoothstep(0.52, 0.70, hPos) * smoothstep(1.04, 0.70, hPos)
                  * (0.55 + 0.45 * nMacro);
  flame += colBurnt * smokeHalo * 0.24;

  return flame * u_density * pulse * footFade;
}

// -----------------------------------------------------------------------
// Multi-Layer Crisp Pinpoint Sparks (Blue lower + Gold upper) & Soft Bokeh
// -----------------------------------------------------------------------
vec3 renderSparkGrid(vec2 p, float t, float scale, float densityThresh, float speedMul, float seedOffset, float sizeScale) {
  float H = max(u_height, 0.25);
  float h = p.y / H;
  if (h < -0.02 || h > 1.38) return vec3(0.0);

  float wScale = max(u_spread, 0.10);
  float windDrift = u_wind * clamp(h, 0.0, 1.35) * 0.34;
  float xPlume = p.x - windDrift;

  // Fast horizontal margin skip
  if (abs(xPlume) > wScale * 5.2 + 0.48) return vec3(0.0);

  vec2 sp = vec2(xPlume, p.y - t * u_sparkSpeed * speedMul);
  vec2 grid = sp * scale;
  vec2 cell = floor(grid);
  vec2 local = fract(grid) - 0.5;

  vec2 rnd = hash22(cell + seedOffset);
  float seed = hash12(cell + seedOffset * 1.91 + 17.3);

  float thresh = clamp(1.0 - u_sparkDensity * densityThresh, 0.38, 0.996);
  if (seed <= thresh) return vec3(0.0);

  float driftPhase = rnd.x * 6.28318 + t * (1.2 + rnd.y * 1.4);
  vec2 pos = (rnd - 0.5) * 0.68 + vec2(sin(driftPhase) * 0.13, cos(driftPhase * 0.78) * 0.06);
  float d = length(local - pos);

  // Plume envelope wider than original so crisp embers float gracefully in dark margins
  float envW = wScale * (1.45 + 1.55 * clamp(h, 0.0, 1.0)) + 0.16;
  float xMask = exp(-sq(xPlume / envW));
  float yMask = smoothstep(0.0, 0.10, h) * (1.0 - smoothstep(0.84, 1.32, h));

  float radius = mix(0.032, 0.072, fract(seed * 31.7)) * sizeScale;
  float core = exp(-sq(d) / max(sq(radius) * 0.13, 1e-6));
  float halo = exp(-sq(d) / max(sq(radius) * 1.15, 1e-6));
  float twinkle = 0.58 + 0.42 * sin(t * (2.6 + rnd.x * 3.1) + seed * 43.0);

  // Authentic dual-zone spark coloring:
  // Lower zone (and occasional top-left accent): crisp icy electric blue/violet
  // Mid & Upper zone: glowing vivid orange-gold-white embers
  float coolBias = smoothstep(0.36, 0.10, h + (rnd.x - 0.5) * 0.25);
  float strayCool = step(0.86, rnd.y) * smoothstep(0.68, 0.92, h);
  float isCool = clamp(max(coolBias, strayCool * 0.85), 0.0, 1.0);

  vec3 warmCol = mix(u_colMid, vec3(1.0, 0.76, 0.28), rnd.y);
  vec3 coolCol = mix(vec3(0.28, 0.56, 1.0), mix(u_colBase, vec3(0.76, 0.62, 1.0), rnd.x), 0.5);
  vec3 sparkCol = mix(warmCol, coolCol, isCool);

  return (sparkCol * halo * 1.45 + vec3(1.0, 0.97, 0.92) * core * 2.15)
       * xMask * yMask * twinkle * clamp(u_sparkDensity * 1.6, 0.0, 2.2);
}

vec3 renderBokehGrid(vec2 p, float t, float scale, float threshBase, float rMin, float rMax, float seedOffset, float gain) {
  float H = max(u_height, 0.25);
  float h = p.y / H;
  if (h < -0.02 || h > 1.42) return vec3(0.0);

  float wScale = max(u_spread, 0.10);
  float xPlume = p.x - u_wind * clamp(h, 0.0, 1.3) * 0.30;
  if (abs(xPlume) > wScale * 6.5 + 0.62) return vec3(0.0);

  vec2 bp = vec2(xPlume, p.y - t * u_sparkSpeed * 0.09);
  vec2 grid = bp * scale;
  vec2 cell = floor(grid);
  vec2 local = fract(grid) - 0.5;

  vec2 rnd = hash22(cell + seedOffset);
  float seed = hash12(cell + seedOffset * 1.7 + 41.9);
  if (seed <= threshBase) return vec3(0.0);

  float phase = rnd.x * 6.28318 + t * 0.38;
  vec2 pos = (rnd - 0.5) * 0.44 + vec2(sin(phase) * 0.05, cos(phase * 0.85) * 0.04);
  float d = length(local - pos);

  float rad = mix(rMin, rMax, rnd.y);
  // Soft Gaussian-feathered photographic bokeh disc (no hard sharp circle edge!)
  float disc = exp(-sq(d / max(rad * 0.56, 0.01))) * smoothstep(rad * 1.15, rad * 0.45, d);

  float bMask = exp(-sq(xPlume / (wScale * 3.8 + 0.36)))
              * smoothstep(0.02, 0.24, h) * (1.0 - smoothstep(0.95, 1.38, h));

  float isWarm = smoothstep(0.18, 0.44, h + (rnd.x - 0.5) * 0.35);
  vec3 coolB = mix(u_colVeil * 0.75, u_colBase * 0.65, rnd.y);
  vec3 warmB = mix(vec3(0.68, 0.22, 0.04), u_colTip * 0.85, rnd.x * 0.65);
  vec3 bCol = mix(coolB, warmB, isWarm);

  float bPulse = 0.68 + 0.32 * sin(t * 0.65 + seed * 19.0);
  return bCol * disc * bMask * bPulse * gain * u_bokehAmount;
}

vec3 renderEmbers(vec2 p, float t) {
  vec3 acc = vec3(0.0);
  if (u_sparkDensity > 0.001) {
    // Fine pinpoint sparks (rich blue lower + crisp gold upper)
    acc += renderSparkGrid(p, t, 15.5, 0.42, 0.30, 19.7, 0.96);
    // Sparse slightly larger bright glowing embers orbiting the flame
    acc += renderSparkGrid(p, t, 9.2, 0.22, 0.22, 61.3, 0.88) * 1.25;
  }
  if (u_bokehAmount > 0.001) {
    // Large soft dark-amber background bokeh discs (feathered photo depth)
    acc += renderBokehGrid(p, t, 3.1, 0.70, 0.16, 0.30, 127.3, 0.20);
    // Medium soft warm/violet accent bokeh spots
    acc += renderBokehGrid(p, t, 6.0, 0.82, 0.09, 0.18, 211.7, 0.18);
  }
  return acc;
}

// -----------------------------------------------------------------------
// Main Fragment Shader Entry
// 3D Perspective Trick:
//   - Distant dark midnight tabletop horizon sits at uv.y = u_floorY
//   - Flame actually stands forward ON the tabletop at footY = u_floorY - 0.068
//   So the flame wraps IN FRONT of the dark horizon line with ZERO seam!
// -----------------------------------------------------------------------
void main() {
  vec2 fragCoord = gl_FragCoord.xy;
  vec2 uv = fragCoord / u_resolution;

  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  float horizY = u_floorY;
  float footY  = horizY - 0.068;

  vec2 pHoriz = vec2((uv.x - 0.5) * aspect, uv.y - horizY);
  vec2 pFlame = vec2((uv.x - 0.5) * aspect, uv.y - footY);

  float t = u_time;
  vec3 finalColor = vec3(0.0);
  float wScale = max(u_spread, 0.08);

  // Reflections emanate seamlessly from the flame's actual standing foot (pFlame.y = 0)
  if (u_floorReflect > 0.001 && pHoriz.y < 0.04) {
    float tableMask = smoothstep(0.014, -0.016, pHoriz.y);
    float dHoriz = max(-pHoriz.y, 0.0);

    // Dark moody indigo tabletop horizon fading into deep navy-black foreground & sides
    float horizBand = exp(-dHoriz * 4.8);
    float vignetteX = 0.24 + 0.76 * exp(-sq(pHoriz.x / (wScale * 4.8 + 0.42)));
    vec3 floorBase = mix(
      vec3(0.002, 0.007, 0.026),
      vec3(0.032, 0.026, 0.125),
      horizBand * (0.42 + 0.58 * vignetteX)
    );
    finalColor += floorBase * tableMask * u_floorReflect * (0.68 + 0.32 * exp(-dHoriz * 1.4));

    // Reflections fade smoothly across the foot plane with ZERO horizontal step!
    float depthFoot = max(-pFlame.y, 0.0);
    float belowFoot = smoothstep(0.014, -0.048, pFlame.y);
    float baseFlick = 1.0 + u_flicker * (0.040 * sin(t * 2.4) + 0.026 * sin(t * 4.7 + 1.1));
    float rx = pFlame.x - sin(-t * u_riseSpeed * 1.60) * 0.007 * u_sway;

    // Luminous electric cyan-cobalt vertical reflection column matching the reference floor!
    float rxWide = rx / (wScale * (1.16 + depthFoot * 1.95));
    float colRefl = exp(-sq(rxWide)) * exp(-depthFoot * 3.85) * belowFoot;
    float shimmer = 1.0 + 0.022 * sin(depthFoot * 30.0 - t * 1.3 + rx * 6.0);

    // Tight vivid cyan-white elliptical contact pool hugging the flame foot
    float rxPool = rx / (wScale * 0.84);
    float ryPool = pFlame.y / 0.022;
    float contactOval = exp(-(sq(rxPool) + sq(ryPool)));

    // Secondary bright electric sky-blue mirror pool spreading softly right beneath
    float sheenOval = exp(-sq(rx / (wScale * 1.42)) - sq((pFlame.y + 0.010) / 0.042));

    // Subtle velvety violet flank bounce under outer purple curls
    float violetBounce = exp(-sq((abs(rx) - wScale * 0.88) / (wScale * 0.72)))
                       * exp(-sq((pFlame.y + 0.008) / 0.046));
    float reflPurple = exp(-sq(rx / (wScale * 1.55))) * exp(-sq((depthFoot - 0.048) / 0.068)) * belowFoot;

    vec3 cobaltRefl = mix(u_colBase * vec3(0.16, 0.56, 1.12), u_colBase, 0.36);
    finalColor += cobaltRefl * colRefl * shimmer * 0.72 * tableMask * u_floorReflect * u_density * baseFlick;
    finalColor += mix(u_colBase, cobaltRefl, 0.35) * sheenOval * 0.48 * tableMask * u_floorReflect * u_density * baseFlick;
    finalColor += mix(u_colBase, vec3(0.86, 0.99, 1.0), 0.56)
                * contactOval * 0.84 * tableMask * u_floorReflect * u_coreHeat * baseFlick;
    finalColor += u_colVeil * (violetBounce * 0.22 + reflPurple * 0.14) * tableMask * u_floorReflect * u_density;
  }

  // 2. Volumetric Chromatic Silk Flame (drawn in front of distant dark horizon!)
  if (pFlame.y > -0.06) {
    finalColor += evalFlameCore(pFlame, t, 1.0);
    finalColor += renderEmbers(pFlame, t);
  }

  // ---------------------------------------------------------------------
  // Final Projection Color Grading (Exposure, Jewel Tone Map, Saturation)
  // ---------------------------------------------------------------------
  finalColor *= u_exposure;
  finalColor = jewelToneMap(finalColor);

  // Vibrancy / Saturation boost
  float luma = dot(finalColor, vec3(0.2126, 0.7152, 0.0722));
  finalColor = mix(vec3(luma), finalColor, u_saturation);

  // Deep projector black contrast curve
  finalColor = pow(max(finalColor, vec3(1e-5)), vec3(u_contrast));

  // Subtle dither to eliminate 8-bit gradient banding on dark projections
  float dither = (hash12(fragCoord + fract(t) * 100.0) - 0.5) / 255.0;
  finalColor = clamp(finalColor + dither, 0.0, 1.0);

  gl_FragColor = vec4(finalColor, 1.0);
}
