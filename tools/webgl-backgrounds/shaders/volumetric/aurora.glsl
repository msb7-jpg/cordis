// Cortinas verticais de aurora boreal com movimento orgânico lento.
vec3 renderAuroraCurtains(vec2 point, float timeSeconds) {
  float waveShift = sin(point.x * 3.1 + timeSeconds * 0.55) * 0.14;
  float curtainCoordX = point.x * 2.8 + waveShift;
  float curtainSample = fbmLayered(vec2(curtainCoordX, point.y * 0.9 - timeSeconds * 0.22));

  float verticalBand = smoothstep(0.12, 0.55, point.y) * smoothstep(1.05, 0.45, point.y);
  float ribbonIntensity = smoothstep(0.32, 0.82, curtainSample) * verticalBand;

  float gradientMix = clamp(point.y * 0.9 + waveShift, 0.0, 1.0);
  vec3 auroraTint = mix(u_colorPrimary, u_colorSecondary, gradientMix);
  return auroraTint * ribbonIntensity * (0.8 + u_fog * 0.9) * u_intensity;
}
