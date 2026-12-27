/**
 * @module slices/navigation/ui/hooks/frost-crystal-renderer
 * @description Geração procedural de geometria para cristais dendríticos de gelo e grãos de geada nas bordas do preview.
 */

interface FrostSegment {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  thickness: number;
  delay: number;
  duration: number;
  alpha: number;
  isHighlight: boolean;
}

interface FrostGrain {
  posX: number;
  posY: number;
  radius: number;
  delay: number;
  alpha: number;
  twinklePhase: number;
}

/** Conjunto completo de geometria pré-calculada para o overlay de gelo. */
export interface FrostGeometry {
  crystals: FrostSegment[];
  grains: FrostGrain[];
}

interface BranchSpec {
  startX: number;
  startY: number;
  angle: number;
  length: number;
  depth: number;
  startDelay: number;
  thickness: number;
}

function buildBranch(spec: BranchSpec): FrostSegment[] {
  const { startX, startY, angle, length, depth, startDelay, thickness } = spec;
  const endX = startX + Math.cos(angle) * length;
  const endY = startY + Math.sin(angle) * length;
  const segments: FrostSegment[] = [
    {
      startX,
      startY,
      endX,
      endY,
      thickness,
      delay: startDelay,
      duration: 0.22 + Math.random() * 0.15,
      alpha: 0.28 + (1 - depth / 2) * 0.34,
      isHighlight: Math.random() > 0.45,
    },
  ];
  if (depth >= 2 || length <= 3) return segments;

  for (let idx = 0; idx < 2; idx += 1) {
    const ratio = 0.4 + (idx / 2) * 0.45 + Math.random() * 0.1;
    const spread = (0.45 + Math.random() * 0.35) * (idx % 2 === 0 ? 1 : -1);
    segments.push(
      ...buildBranch({
        startX: startX + (endX - startX) * ratio,
        startY: startY + (endY - startY) * ratio,
        angle: angle + spread,
        length: length * (0.45 + Math.random() * 0.2),
        depth: depth + 1,
        startDelay: Math.min(0.85, startDelay + ratio * 0.22),
        thickness: Math.max(0.35, thickness * 0.62),
      }),
    );
  }
  if (Math.random() > 0.35) {
    segments.push(
      ...buildBranch({
        startX: endX,
        startY: endY,
        angle: angle + (Math.random() - 0.5) * 0.28,
        length: length * 0.55,
        depth: depth + 1,
        startDelay: Math.min(0.85, startDelay + 0.18),
        thickness: Math.max(0.35, thickness * 0.65),
      }),
    );
  }
  return segments;
}

function spawnEdge(
  crystals: FrostSegment[],
  count: number,
  maxReach: number,
  getOrigin: (ratio: number) => { originX: number; originY: number; baseAngle: number; cornerBoost: number },
): void {
  for (let idx = 0; idx < count; idx += 1) {
    const { originX, originY, baseAngle, cornerBoost } = getOrigin((idx + Math.random() * 0.8) / count);
    crystals.push(
      ...buildBranch({
        startX: originX,
        startY: originY,
        angle: baseAngle + (Math.random() - 0.5) * 0.6,
        length: maxReach * (0.28 + Math.random() * 0.42) * cornerBoost,
        depth: 0,
        startDelay: Math.random() * 0.28,
        thickness: 0.55 + Math.random() * 0.7,
      }),
    );
  }
}

/**
 * Gera a geometria procedural de ramos dendríticos e grãos de geada para as dimensões informadas.
 *
 * @param width - Largura do canvas em pixels CSS.
 * @param height - Altura do canvas em pixels CSS.
 * @returns Cristais e grãos pré-calculados para o perímetro do frame.
 */
export function generateFrostGeometry(width: number, height: number): FrostGeometry {
  if (width <= 0 || height <= 0) return { crystals: [], grains: [] };
  const crystals: FrostSegment[] = [];
  const grains: FrostGrain[] = [];
  const maxReach = Math.min(width, height) * 0.085;
  const horizCount = Math.max(20, Math.floor(width / 38));
  const vertCount = Math.max(14, Math.floor(height / 36));
  const boost = (ratio: number, limit: number, factor: number) => (Math.min(ratio, 1 - ratio) < limit ? factor : 0.9);

  spawnEdge(crystals, horizCount, maxReach, ratio => ({
    originX: ratio * width,
    originY: -1,
    baseAngle: Math.PI / 2,
    cornerBoost: boost(ratio, 0.14, 1.45),
  }));
  spawnEdge(crystals, horizCount, maxReach, ratio => ({
    originX: ratio * width,
    originY: height + 1,
    baseAngle: -Math.PI / 2,
    cornerBoost: boost(ratio, 0.14, 1.45),
  }));
  spawnEdge(crystals, vertCount, maxReach, ratio => ({
    originX: -1,
    originY: ratio * height,
    baseAngle: 0,
    cornerBoost: boost(ratio, 0.16, 1.4),
  }));
  spawnEdge(crystals, vertCount, maxReach, ratio => ({
    originX: width + 1,
    originY: ratio * height,
    baseAngle: Math.PI,
    cornerBoost: boost(ratio, 0.16, 1.4),
  }));

  const grainCount = Math.floor((width + height) * 0.35);
  for (let idx = 0; idx < grainCount; idx += 1) {
    const edge = Math.floor(Math.random() * 4);
    const depthDist = Math.pow(Math.random(), 2.6) * maxReach * 0.72;
    grains.push({
      posX: edge === 2 ? depthDist : edge === 3 ? width - depthDist : Math.random() * width,
      posY: edge === 0 ? depthDist : edge === 1 ? height - depthDist : Math.random() * height,
      radius: 0.45 + Math.random() * 1.15,
      delay: (depthDist / maxReach) * 0.65,
      alpha: 0.15 + Math.random() * 0.35,
      twinklePhase: Math.random() * Math.PI * 2,
    });
  }
  return { crystals, grains };
}
