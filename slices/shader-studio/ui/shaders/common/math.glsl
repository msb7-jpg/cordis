// Constrói matriz de rotação 2D para quebrar alinhamento de grade em ruídos FBM.
mat2 createRotation2d(float angleRadians) {
  float cosineValue = cos(angleRadians);
  float sineValue = sin(angleRadians);
  return mat2(cosineValue, sineValue, -sineValue, cosineValue);
}

// Normaliza coordenadas da tela mantendo proporção horizontal centralizada.
vec2 computeAspectPoint(vec2 screenUv, vec2 resolution) {
  float safeHeight = max(resolution.y, 1.0);
  float aspectRatio = resolution.x / safeHeight;
  float centeredX = (screenUv.x - 0.5) * aspectRatio;
  return vec2(centeredX, screenUv.y);
}

// Atenuação suave de distância inversa para evitar estourar o centro luminoso.
float computeInverseGlow(float distanceValue, float softness, float radiusScale) {
  float scaledDistance = distanceValue * radiusScale;
  float denominator = scaledDistance + softness;
  return softness / max(denominator, 0.001);
}
