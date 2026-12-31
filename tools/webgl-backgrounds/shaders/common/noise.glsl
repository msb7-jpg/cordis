// Hash pseudo-aleatório determinístico para coordenadas 2D.
float hash2d(vec2 gridCoord) {
  vec2 scaledCoord = fract(gridCoord * vec2(123.34, 456.21));
  float dotOffset = dot(scaledCoord, scaledCoord + 45.32);
  vec2 mixedCoord = scaledCoord + vec2(dotOffset, dotOffset);
  return fract(mixedCoord.x * mixedCoord.y);
}

// Ruído de valor suave usando interpolação cúbica (Hermite).
float valueNoise(vec2 coord) {
  vec2 cellOrigin = floor(coord);
  vec2 cellLocal = fract(coord);
  vec2 smoothCurve = cellLocal * cellLocal * (3.0 - 2.0 * cellLocal);

  float bottomLeft = hash2d(cellOrigin);
  float bottomRight = hash2d(cellOrigin + vec2(1.0, 0.0));
  float topLeft = hash2d(cellOrigin + vec2(0.0, 1.0));
  float topRight = hash2d(cellOrigin + vec2(1.0, 1.0));

  float bottomMix = mix(bottomLeft, bottomRight, smoothCurve.x);
  float topMix = mix(topLeft, topRight, smoothCurve.x);
  return mix(bottomMix, topMix, smoothCurve.y);
}

// Movimento Browniano Fracionário (5 oitavas) para nuvens e névoa orgânica.
float fbmLayered(vec2 coord) {
  float accumulated = 0.0;
  float amplitude = 0.5;
  vec2 octaveCoord = coord;
  mat2 octaveRotation = createRotation2d(0.6435);

  for (int octave = 0; octave < 5; octave++) {
    float sampleValue = valueNoise(octaveCoord);
    accumulated += sampleValue * amplitude;
    octaveCoord = octaveRotation * octaveCoord * 2.02 + vec2(17.1, 31.7);
    amplitude *= 0.5;
  }

  return accumulated;
}

// Distorção de domínio para efeito de seda, névoa ou fumaça fluida.
float domainWarpNoise(vec2 coord, float timeSeconds) {
  vec2 driftFirst = vec2(timeSeconds * 0.14, -timeSeconds * 0.09);
  float warpX = fbmLayered(coord + driftFirst);
  float warpY = fbmLayered(coord + vec2(5.2, 1.3) - driftFirst * 0.7);
  vec2 warpedCoord = coord + vec2(warpX, warpY) * 1.45;
  return fbmLayered(warpedCoord);
}
