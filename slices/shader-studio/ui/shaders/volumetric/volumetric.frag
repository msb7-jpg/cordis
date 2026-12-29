precision highp float;

uniform vec2 u_res;
uniform float u_time;
uniform int u_mode;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
uniform float u_fog;
uniform float u_cascade;
uniform float u_intensity;
uniform float u_dots;
uniform float u_dir;
uniform float u_scrim;

// Hash & Value Noise 2D rápido na GPU
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Fractional Brownian Motion (5 oitavas suaves com rotação para evitar padrão quadrado)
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

// ACES Filmic Tone Mapping (evita branco estourado feio e mantém cores ricas)
vec3 aces(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

// Micro-grade de pontos estilo Huly (só acende onde existe luz real)
float hulyDotMatrix(vec2 fragCoord) {
  vec2 cell = mod(fragCoord, 11.0) - 5.5;
  return smoothstep(1.55, 0.55, length(cell));
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y);
  float t = u_time;

  vec3 col = u_c3;

  // =====================================================================
  // MODO 0: FEIXE VOLUMÉTRICO HULY.IO (RAIO + FUMAÇA FLUIDA + CASCATA BASE)
  // =====================================================================
  if (u_mode == 0) {
    float flow = t * 0.55 * u_dir;

    // Leve ondulação orgânica do eixo central
    float sway = (fbm(vec2(p.y * 1.4 + flow * 0.45, t * 0.09)) - 0.5) * 0.024 * u_fog;
    float px = p.x + sway;
    float ax = abs(px);

    // Curva de cascata líquida se abrindo na base (y -> 0)
    float bottomFactor = pow(clamp(1.0 - p.y * 1.18, 0.0, 1.0), 3.1) * u_cascade;
    float cascadeWing = bottomFactor * 0.62;

    // Distância orgânica ao corpo do feixe que se abre suavemente
    float distSpine = ax;
    float distShell = max(0.0, ax - cascadeWing);

    // 1. Névoa volumétrica com domain-warping mais sutil e controlada
    vec2 fogCoord = vec2(px * 1.7, p.y * 1.55 + flow * 0.55);
    float q1 = fbm(fogCoord + vec2(0.0, flow * 0.30));
    float q2 = fbm(fogCoord * 1.35 + vec2(q1 * 1.15, flow * 0.78));
    float smoke = smoothstep(0.30, 0.94, q2) * u_fog;

    // A névoa só fica visível onde a luz do feixe alcança (contraste mais limpo)
    float lightReach = exp(-distShell * (3.1 - 0.3 * smoke)) + 0.38 * exp(-distSpine * 4.0);
    float asymmetricCloud = 0.60 + 0.45 * fbm(vec2(p.x * 1.2 + 0.4, p.y * 1.3 + flow * 0.22));

    // Cor da névoa: transição de c1 (cobalto/âmbar) para c2 (violeta/ouro) perto da cascata
    vec3 mistColor = mix(u_c1, u_c2, clamp(bottomFactor * 1.3 + q1 * 0.35, 0.0, 1.0));
    col += mistColor * smoke * lightReach * asymmetricCloud * 0.68;

    // 2. Halo volumétrico amplo (decaimento suave sem nenhuma borda dura!)
    float wideGlow = 0.062 / (distShell * distShell * 4.4 + 0.022);
    float floorPool = exp(-p.y * 4.5) * exp(-distShell * 2.3) * u_cascade;
    col += u_c1 * wideGlow * (0.28 + 0.18 * smoke);
    col += mix(u_c1, u_c2, 0.6) * floorPool * (0.82 + 0.28 * smoke);

    // 3. Correntes de plasma fluindo dentro do feixe
    float streamNoise = fbm(vec2(px * 7.5, p.y * 3.8 + flow * 2.1));
    float fastFilament = pow(clamp(streamNoise, 0.0, 1.0), 2.1);

    // Casca interna do plasma acompanhando a curva da cascata
    float innerFalloff = exp(-distShell * (15.5 - 6.0 * bottomFactor));
    float spineFalloff = 0.0115 / (distSpine + 0.0085);

    // Borda brilhante da cascata derramando para os lados
    float arcDist = abs(ax - cascadeWing * 0.85);
    float cascadeArc = exp(-arcDist * 18.0) * smoothstep(0.02, 0.35, bottomFactor) * (0.75 + 0.55 * fastFilament);

    // 4. Núcleo branco incandescente
    float core = pow(clamp(spineFalloff * (0.78 + 0.42 * fastFilament), 0.0, 6.0), 1.45);
    float baseHot = exp(-p.y * 5.8) * exp(-distShell * 5.5) * u_cascade * (0.85 + 0.32 * fastFilament);

    col += mix(u_c1, u_c2, 0.48) * innerFalloff * (0.62 + 0.88 * fastFilament);
    col += mix(u_c2, vec3(1.0), 0.52) * cascadeArc * 0.82;
    col += vec3(0.95, 0.97, 1.0) * (core * 0.62 + baseHot * 1.2);

    // 5. Micro-grade iluminada ao redor do raio (assinatura visual Huly)
    if (u_dots > 0.01) {
      float dots = hulyDotMatrix(gl_FragCoord.xy);
      float dotZone = exp(-distShell * 4.0) * (1.0 - smoothstep(0.0, 0.055, distSpine));
      col += mix(u_c2, vec3(0.9, 0.95, 1.0), 0.4) * dots * dotZone * 0.22 * u_dots;
    }
  }

  // =====================================================================
  // MODO 1: RIO DE LUZ HORIZONTAL (FEIXE CORTANDO O HORIZONTE)
  // =====================================================================
  else if (u_mode == 1) {
    float flow = t * 0.50 * u_dir;
    float wave = (fbm(vec2(p.x * 1.1 - flow * 0.42, t * 0.10)) - 0.5) * 0.065 * u_fog;
    float py = (p.y - 0.50) + wave;
    float ay = abs(py);

    vec2 fc = vec2(p.x * 1.35 - flow * 0.68, py * 2.2);
    float q1 = fbm(fc);
    float q2 = fbm(fc * 1.45 + vec2(-flow * 0.78, q1 * 1.2));
    float smoke = smoothstep(0.28, 0.93, q2) * u_fog;

    float reach = exp(-ay * 3.8);
    col += mix(u_c1, u_c2, q1) * smoke * reach * 0.72;

    float fast = pow(fbm(vec2(p.x * 3.5 - flow * 2.1, py * 9.0)), 1.9);
    float halo = 0.038 / (ay * ay * 8.5 + 0.016);
    float core = 0.010 / (ay + 0.0075);

    col += u_c1 * halo * (0.32 + 0.22 * smoke);
    col += mix(u_c2, vec3(1.0), 0.55) * exp(-ay * 18.0) * (0.62 + 0.85 * fast);
    col += vec3(0.96, 0.98, 1.0) * pow(clamp(core * (0.8 + 0.38 * fast), 0.0, 5.0), 1.35) * 0.58;

    if (u_dots > 0.01) {
      float dots = hulyDotMatrix(gl_FragCoord.xy);
      col += u_c2 * dots * exp(-ay * 4.8) * 0.20 * u_dots;
    }
  }

  // =====================================================================
  // MODO 2: AURORA BOREAL VOLUMÉTRICA (CORTINAS DE LUZ 3D)
  // =====================================================================
  else if (u_mode == 2) {
    float flow = t * 0.22 * u_dir;
    vec3 acc = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float offset = fi * 0.23;
      float xw = p.x * (1.25 + fi * 0.28) + flow * (0.36 + fi * 0.10);
      float curtainY = 0.32 + 0.20 * sin(xw + fbm(vec2(xw * 0.65, flow * 0.45 + fi)) * 2.1 * u_fog) + offset * 0.38;
      float d = p.y - curtainY;
      // Luz sobe suavemente acima da crista da cortina e corta rápido abaixo
      float band = exp(-max(0.0, d) * 4.2) * exp(-max(0.0, -d) * 14.5);
      float shimmer = 0.55 + 0.55 * fbm(vec2(p.x * 4.2 - flow, p.y * 1.2 + fi * 2.1));
      vec3 bandCol = mix(u_c1, u_c2, fi / 3.0);
      acc += bandCol * band * shimmer * 0.44;
    }
    col += acc;
    // Brilho ambiente no horizonte
    col += u_c1 * exp(-p.y * 3.2) * 0.13 * u_cascade;
  }

  // =====================================================================
  // MODO 3: NEBULOSA & SEDA LÍQUIDA (DOMAIN-WARPED FBM CINEMATOGRÁFICO)
  // =====================================================================
  else if (u_mode == 3) {
    float flow = t * 0.16 * u_dir;
    vec2 st = p * (1.50 + 0.30 * u_fog);
    vec2 q = vec2(
      fbm(st + vec2(0.0, flow)),
      fbm(st + vec2(5.2, 1.3 - flow * 0.7))
    );
    vec2 r = vec2(
      fbm(st + 2.2 * q + vec2(1.7, 9.2 + flow * 0.8)),
      fbm(st + 2.2 * q + vec2(8.3, 2.8 - flow * 0.6))
    );
    float f = fbm(st + 2.0 * r);

    // Cristas sedosas de luz com névoa mais discreta
    float silk = smoothstep(0.34, 0.90, f) * (0.55 + 0.45 * u_fog);
    float ridge = pow(clamp(1.0 - abs(f - 0.52) * 3.4, 0.0, 1.0), 2.4);

    col = mix(u_c3, u_c1 * 0.68, silk);
    col = mix(col, u_c2 * 0.95, clamp(length(q) * 0.68 * silk, 0.0, 1.0));
    col += mix(u_c2, vec3(1.0), 0.35) * ridge * 0.34 * u_fog;

    if (u_dots > 0.01) {
      float dots = hulyDotMatrix(gl_FragCoord.xy);
      col += u_c2 * dots * ridge * 0.16 * u_dots;
    }
  }

  // =====================================================================
  // MODO 4: CRUZ ATMOSFÉRICA VOLUMÉTRICA (LUZ REAL NA NÉVOA)
  // =====================================================================
  else if (u_mode == 4) {
    float flow = t * 0.30 * u_dir;
    vec2 cPos = vec2(p.x, p.y - 0.56);

    float smoke = fbm(vec2(p.x * 1.8, p.y * 1.7 + flow * 0.55));
    float smoke2 = fbm(vec2(p.x * 2.8 + smoke, p.y * 2.4 + flow * 0.85));
    float mist = smoothstep(0.28, 0.94, smoke2) * u_fog;

    // Haste vertical e horizontal da cruz com decaimento volumétrico suave
    float vMask = smoothstep(-0.52, -0.20, cPos.y) * smoothstep(0.42, 0.15, cPos.y);
    float hMask = smoothstep(0.55, 0.18, abs(cPos.x));

    float dVert = abs(cPos.x);
    float dHoriz = abs(cPos.y - 0.05);

    float beamV = (0.015 / (dVert + 0.014)) * vMask;
    float beamH = (0.014 / (dHoriz + 0.014)) * hMask;
    float centerGlow = exp(-length(cPos - vec2(0.0, 0.05)) * 3.2);

    float crossLight = max(beamV, beamH);
    col += mix(u_c1, u_c2, 0.45) * mist * (0.18 + 0.62 * centerGlow + 0.32 * clamp(crossLight, 0.0, 2.0));
    col += u_c1 * exp(-dVert * 4.8) * vMask * 0.28;
    col += u_c2 * exp(-dHoriz * 5.5) * hMask * 0.24;
    col += vec3(1.0, 0.96, 0.90) * pow(clamp(crossLight, 0.0, 3.0), 1.45) * 0.36;
    col += u_c2 * exp(-p.y * 3.8) * 0.14 * u_cascade;
  }

  // =====================================================================
  // MODO 5: BRISA DE BRASAS & ALVORADA (SANTA CEIA / PÁSCOA / ORAÇÃO)
  // =====================================================================
  else {
    float flow = t * 0.34 * u_dir;
    vec2 origin = vec2(0.0, -0.08);
    vec2 d = p - origin;
    float dist = length(d);
    float angle = atan(d.y, d.x);

    // Raios solares volumétricos girando suavemente
    float rays = fbm(vec2(angle * 3.4, dist * 1.1 + flow * 0.30));
    float rays2 = fbm(vec2(angle * 6.2 - t * 0.04, dist * 1.8 + flow * 0.48));
    float rayField = smoothstep(0.32, 0.90, rays * 0.65 + rays2 * 0.35);

    float corona = exp(-dist * (2.05 / max(0.35, u_cascade)));
    float horizon = exp(-p.y * 3.1);

    col += mix(u_c1, u_c2, corona * 0.8) * corona * (0.45 + 0.65 * rayField * u_fog);
    col += u_c1 * horizon * (0.16 + 0.25 * rayField);

    // Brasas / partículas luminosas suaves subindo
    vec2 grid = vec2(p.x * 7.5, p.y * 7.5 + flow * 1.25);
    vec2 gid = floor(grid);
    vec2 gf = fract(grid) - 0.5;
    float rnd = hash(gid);
    if (rnd > 0.72) {
      vec2 off = vec2(sin(t * 0.65 + rnd * 20.0) * 0.22, cos(t * 0.55 + rnd * 14.0) * 0.22);
      float ember = smoothstep(0.14, 0.0, length(gf - off));
      float flicker = 0.55 + 0.45 * sin(t * 2.2 + rnd * 40.0);
      col += mix(u_c2, vec3(1.0), 0.5) * ember * flicker * (0.42 + 0.6 * horizon);
    }
  }

  // Intensidade global + vinheta cinematográfica suave
  col *= u_intensity;
  float vig = 1.0 - smoothstep(0.45, 1.38, length((uv - 0.5) * vec2(1.25, 1.0)));
  col *= mix(0.68, 1.0, vig);

  // ACES Filmic Tone-Mapping + correção gamma sRGB
  col = aces(col);
  col = pow(col, vec3(1.0 / 2.2));

  // Scrim opcional de contraste para letras brancas
  col *= (1.0 - clamp(u_scrim, 0.0, 0.82));

  // Dithering sutil anti-banding (8-bit smooth)
  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) * (1.0 / 255.0);

  gl_FragColor = vec4(col, 1.0);
}
