// Feixe vertical atmosférico com cascata suave de névoa na base.
vec3 renderVolumetricBeam(vec2 point, float timeSeconds) {
  float horizontalSpread = abs(point.x);
  float verticalFactor = smoothstep(-0.05, 0.95, point.y);
  float driftNoise = fbmLayered(vec2(point.x * 2.4, point.y * 1.8 - timeSeconds * 0.45));

  float coreGlow = computeInverseGlow(horizontalSpread, 0.08, 1.35);
  float fogGlow = driftNoise * u_fog * 0.95;
  float beamStrength = (coreGlow + fogGlow * coreGlow) * verticalFactor * u_intensity;

  float colorMix = clamp(point.y * 0.85 + driftNoise * 0.35, 0.0, 1.0);
  vec3 tint = mix(u_colorPrimary, u_colorSecondary, colorMix);
  return tint * beamStrength;
}
