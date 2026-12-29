// Cruz atmosférica volumétrica com névoa suave ao redor do eixo central.
vec3 renderLuminousCross(vec2 point, float timeSeconds) {
  float verticalArm = computeInverseGlow(abs(point.x), 0.045, 2.2);
  float horizontalDist = abs(point.y - 0.58);
  float horizontalArm = computeInverseGlow(horizontalDist, 0.045, 2.2);

  float armLimitX = smoothstep(0.62, 0.15, abs(point.x));
  float armLimitY = smoothstep(0.08, 0.3, point.y) * smoothstep(0.98, 0.72, point.y);

  float crossCore = max(verticalArm * armLimitY, horizontalArm * armLimitX);
  float hazeNoise = fbmLayered(point * 2.2 + vec2(0.0, -timeSeconds * 0.2));
  float hazeBoost = 0.75 + hazeNoise * u_fog * 0.9;

  vec3 crossColor = mix(u_colorPrimary, u_colorSecondary, clamp(point.y, 0.0, 1.0));
  return crossColor * crossCore * hazeBoost * u_intensity * 0.85;
}
