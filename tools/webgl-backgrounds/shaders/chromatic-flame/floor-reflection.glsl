// Reflexo cromático no piso e faíscas sutis subindo sobre a chama.
vec3 evaluateFloorAndSparks(vec2 point, float timeSeconds) {
  float floorGlow = smoothstep(0.24, 0.0, point.y);
  float horizontalSpread = smoothstep(0.95, 0.0, abs(point.x));
  vec3 reflectionColor = u_colorPrimary * (floorGlow * horizontalSpread * 0.55);

  vec2 sparkUv = vec2(point.x * 18.0, (point.y - timeSeconds * 0.6) * 18.0);
  vec2 cellId = floor(sparkUv);
  vec2 cellLocal = fract(sparkUv) - vec2(0.5);
  float seed = hash2d(cellId);
  float isActive = step(0.94, seed);
  float sparkShape = smoothstep(0.16, 0.02, length(cellLocal)) * isActive;
  vec3 sparkColor = u_colorSecondary * (sparkShape * 1.15);

  return reflectionColor + sparkColor;
}
