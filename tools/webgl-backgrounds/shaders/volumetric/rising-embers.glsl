// Raios suaves ascendentes e brasas quentes flutuantes para momentos de louvor.
vec3 renderRisingEmbers(vec2 point, float timeSeconds) {
  float radialGlow = computeInverseGlow(length(point - vec2(0.0, 0.12)), 0.22, 1.15);
  float rayNoise = fbmLayered(vec2(point.x * 4.5, point.y * 0.8 - timeSeconds * 0.35));
  float rays = smoothstep(0.38, 0.82, rayNoise) * smoothstep(0.0, 0.65, point.y);

  vec2 sparkGrid = floor(vec2(point.x * 16.0, (point.y - timeSeconds * 0.28) * 16.0));
  float sparkSeed = hash2d(sparkGrid);
  vec2 sparkLocal = fract(vec2(point.x * 16.0, (point.y - timeSeconds * 0.28) * 16.0)) - vec2(0.5);
  float sparkDist = length(sparkLocal);
  float sparkActive = step(0.92, sparkSeed);
  float sparkDot = smoothstep(0.18, 0.02, sparkDist) * sparkActive;

  vec3 baseWarmth = mix(u_colorPrimary, u_colorSecondary, clamp(point.y, 0.0, 1.0));
  float totalEnergy = (radialGlow * 0.75 + rays * u_fog + sparkDot * 1.4) * u_intensity;
  return baseWarmth * totalEnergy;
}
