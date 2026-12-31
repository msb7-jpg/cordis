precision highp float;

#include "../common/uniforms.glsl"
#include "../common/math.glsl"
#include "../common/noise.glsl"
#include "../common/post-process.glsl"
#include "./mesh-flow.glsl"

void main() {
  vec2 screenUv = gl_FragCoord.xy / max(u_resolution, vec2(1.0));
  vec3 meshColor = evaluateOrganicMesh(screenUv, u_time);
  vec3 finalColor = applyPostProcess(meshColor, screenUv, gl_FragCoord.xy, u_time);
  gl_FragColor = vec4(finalColor, 1.0);
}
