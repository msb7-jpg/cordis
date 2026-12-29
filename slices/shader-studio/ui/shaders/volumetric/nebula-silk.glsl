// Nebulosa suave / seda volumétrica via distorção de domínio em camadas.
vec3 renderNebulaSilk(vec2 point, float timeSeconds) {
  vec2 scaledPoint = point * 1.9;
  float silkField = domainWarpNoise(scaledPoint, timeSeconds);
  float ridgeMask = smoothstep(0.22, 0.88, silkField);

  float secondaryField = fbmLayered(scaledPoint * 1.5 - vec2(timeSeconds * 0.18, 0.0));
  float accentMix = clamp(secondaryField * 1.1, 0.0, 1.0);

  vec3 silkColor = mix(u_colorPrimary, u_colorSecondary, accentMix);
  float softness = 0.55 + u_fog * 0.85;
  return silkColor * ridgeMask * softness * u_intensity;
}
