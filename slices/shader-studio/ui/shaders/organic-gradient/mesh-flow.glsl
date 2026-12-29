// Gradiente orgânico multi-ponto com movimento lento ideal para legibilidade de letras e Bíblia.
vec3 evaluateOrganicMesh(vec2 screenUv, float timeSeconds) {
  float slowTime = timeSeconds * 0.35;
  vec2 anchorA = vec2(0.32 + sin(slowTime) * 0.18, 0.38 + cos(slowTime * 0.8) * 0.16);
  vec2 anchorB = vec2(0.68 + cos(slowTime * 0.9) * 0.2, 0.62 + sin(slowTime * 0.7) * 0.18);
  vec2 anchorC = vec2(0.5 + sin(slowTime * 0.5) * 0.22, 0.25 + cos(slowTime * 1.1) * 0.14);

  float driftWarp = (fbmLayered(screenUv * 2.2 + vec2(slowTime * 0.2, -slowTime * 0.15)) - 0.5) * (0.25 + u_fog * 0.35);
  vec2 warpedUv = screenUv + vec2(driftWarp, -driftWarp * 0.7);

  float weightA = smoothstep(0.95, 0.0, length(warpedUv - anchorA));
  float weightB = smoothstep(0.95, 0.0, length(warpedUv - anchorB));
  float weightC = smoothstep(0.85, 0.0, length(warpedUv - anchorC));

  vec3 blendPrimary = u_colorPrimary * weightA;
  vec3 blendSecondary = u_colorSecondary * weightB;
  vec3 blendBase = u_colorBase * (0.65 + weightC * 0.55);

  return (blendBase + blendPrimary + blendSecondary) * (0.72 * u_intensity);
}
