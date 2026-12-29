// Mapeamento de tons ACES Filmic para evitar áreas brancas estouradas sob letras.
vec3 applyAcesTonemap(vec3 linearColor) {
  vec3 numerator = linearColor * (2.51 * linearColor + 0.03);
  vec3 denominator = linearColor * (2.43 * linearColor + 0.59) + 0.14;
  return clamp(numerator / denominator, 0.0, 1.0);
}

// Vinheta suave que preserva contraste no centro para leitura litúrgica.
vec3 applyVignette(vec3 color, vec2 screenUv, float strength) {
  vec2 offsetFromCenter = screenUv - vec2(0.5, 0.5);
  float radiusSquared = dot(offsetFromCenter, offsetFromCenter);
  float falloff = 1.0 - radiusSquared * strength;
  return color * clamp(falloff, 0.25, 1.0);
}

// Textura sutil de matriz de pontos opcional inspirada em painéis LED de palco.
vec3 applyDotMatrix(vec3 color, vec2 fragCoord, float enabled) {
  if (enabled < 0.5) {
    return color;
  }
  vec2 dotCell = mod(fragCoord, 14.0) - vec2(7.0, 7.0);
  float dist = length(dotCell);
  float dotMask = smoothstep(2.4, 0.7, dist);
  float luma = dot(color, vec3(0.299, 0.587, 0.114));
  vec3 dotBoost = color * (dotMask * luma * 0.32);
  return color + dotBoost;
}

// Pipeline final: scrim de legibilidade, tonemap, vinheta e micro grão anti-banding.
vec3 applyPostProcess(vec3 rawColor, vec2 screenUv, vec2 fragCoord, float timeSeconds) {
  float exposure = 1.05;
  vec3 exposed = rawColor * exposure;
  vec3 mapped = applyAcesTonemap(exposed);
  vec3 withDots = applyDotMatrix(mapped, fragCoord, u_dots);
  vec3 vignetted = applyVignette(withDots, screenUv, 0.55);

  float scrimFactor = clamp(u_scrim, 0.0, 0.75);
  vec3 scrimmed = vignetted * (1.0 - scrimFactor);

  float grainNoise = hash2d(fragCoord + vec2(fract(timeSeconds) * 97.0, 13.0));
  float grainOffset = (grainNoise - 0.5) * 0.015;
  return clamp(scrimmed + vec3(grainOffset), 0.0, 1.0);
}
