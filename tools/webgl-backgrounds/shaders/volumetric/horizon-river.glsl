// Rio horizontal de luz atravessando o palco com leve ondulação.
vec3 renderHorizonRiver(vec2 point, float timeSeconds) {
  float waveOffset = sin(point.x * 2.8 + timeSeconds * 0.7) * 0.06;
  float horizonHeight = 0.44 + waveOffset;
  float verticalDist = abs(point.y - horizonHeight);

  float riverGlow = computeInverseGlow(verticalDist, 0.07, 1.7);
  float mistSample = domainWarpNoise(vec2(point.x * 1.6 - timeSeconds * 0.25, point.y * 2.8), timeSeconds);
  float mistBoost = mix(0.65, 1.25, mistSample * u_fog);

  float sideMix = smoothstep(-0.85, 0.85, point.x);
  vec3 riverColor = mix(u_colorPrimary, u_colorSecondary, sideMix);
  return riverColor * riverGlow * mistBoost * u_intensity;
}
