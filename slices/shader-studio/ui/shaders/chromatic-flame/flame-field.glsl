// Campo de turbulência ascendente que molda a chama cromática fluida.
float evaluateFlameDensity(vec2 point, float timeSeconds) {
  float floorY = 0.08;
  float riseHeight = max(0.0, point.y - floorY);
  float horizontalFactor = abs(point.x) / max(0.45 + riseHeight * 0.25, 0.2);

  vec2 scrollCoord = vec2(point.x * 3.1, riseHeight * 2.4 - timeSeconds * 0.95);
  float warp = fbmLayered(scrollCoord + vec2(0.0, -timeSeconds * 0.4));
  float turbulence = (warp - 0.5) * (0.45 + u_fog * 0.7);

  float flameShape = 1.0 - smoothstep(0.08, 0.92, horizontalFactor + riseHeight * 0.85 + turbulence);
  float baseFade = smoothstep(floorY - 0.04, floorY + 0.08, point.y);
  return clamp(flameShape * baseFade, 0.0, 1.0);
}
