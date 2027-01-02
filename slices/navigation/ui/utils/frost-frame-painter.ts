/**
 * @module slices/navigation/ui/hooks/frost-frame-painter
 * @description Renderização em canvas 2D dos gradientes de borda, cristais dendríticos com alto contraste e brilho sutil de geada.
 */

import type { FrostGeometry } from './frost-crystal-renderer';

const DEFAULT_FROST_INTENSITY = 0.85;
const EDGE_DEPTH_RATIO = 0.085;
const EDGE_ALPHA_BASE = 0.52;
const BACKING_ALPHA_SCALE = 0.58;
const BACKING_EXTRA_WIDTH = 1.35;
const CORE_WIDTH_SCALE = 1.15;

function edgeGrad(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  progress: number,
) {
  const grad = ctx.createLinearGradient(startX, startY, endX, endY);
  grad.addColorStop(0, `rgba(224, 242, 254, ${EDGE_ALPHA_BASE * progress * DEFAULT_FROST_INTENSITY})`);
  grad.addColorStop(0.4, `rgba(125, 211, 252, ${EDGE_ALPHA_BASE * 0.46 * progress * DEFAULT_FROST_INTENSITY})`);
  grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  return grad;
}

/**
 * Desenha um quadro da borda congelada proporcional ao progresso [0..1],
 * com traço de contraste sutil para manter visibilidade tanto em fundos escuros quanto claros.
 *
 * @param ctx - Contexto 2D do canvas.
 * @param width - Largura lógica em pixels do espaço de referência.
 * @param height - Altura lógica em pixels do espaço de referência.
 * @param geometry - Cristais e grãos gerados previamente.
 * @param progress - Progresso normalizado da animação (0 descongelado, 1 congelado).
 * @param timestamp - Timestamp em ms para o brilho sutil dos grãos.
 */
export function drawFrostFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  geometry: FrostGeometry,
  progress: number,
  timestamp: number,
): void {
  ctx.clearRect(0, 0, width, height);
  if (progress <= 0.005) return;

  const depth = Math.min(width, height) * EDGE_DEPTH_RATIO * progress * (0.55 + 0.45 * DEFAULT_FROST_INTENSITY);
  const alphaScale = 0.55 + 0.65 * DEFAULT_FROST_INTENSITY;
  ctx.save();
  for (const [startX, startY, endX, endY, rectX, rectY, rectWidth, rectHeight] of [
    [0, 0, 0, depth, 0, 0, width, depth],
    [0, height, 0, height - depth, 0, height - depth, width, depth],
    [0, 0, depth, 0, 0, 0, depth, height],
    [width, 0, width - depth, 0, width - depth, 0, depth, height],
  ] as const) {
    ctx.fillStyle = edgeGrad(ctx, startX, startY, endX, endY, progress);
    ctx.fillRect(rectX, rectY, rectWidth, rectHeight);
  }
  ctx.restore();

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const seg of geometry.crystals) {
    if (progress <= seg.delay) continue;
    const localProgress = Math.min(1, (progress - seg.delay) / seg.duration);
    const endX = seg.startX + (seg.endX - seg.startX) * localProgress;
    const endY = seg.startY + (seg.endY - seg.startY) * localProgress;

    // Backing azul-escuro para legibilidade limpa em fundos escuros, coloridos e claros
    ctx.beginPath();
    ctx.moveTo(seg.startX, seg.startY);
    ctx.lineTo(endX, endY);
    ctx.lineWidth = seg.thickness + BACKING_EXTRA_WIDTH;
    ctx.strokeStyle = `rgba(12, 54, 88, ${Math.min(0.92, seg.alpha * BACKING_ALPHA_SCALE * localProgress * alphaScale)})`;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(seg.startX, seg.startY);
    ctx.lineTo(endX, endY);
    ctx.lineWidth = seg.thickness * CORE_WIDTH_SCALE;
    ctx.strokeStyle = seg.isHighlight
      ? `rgba(248, 252, 255, ${Math.min(1, seg.alpha * localProgress * alphaScale)})`
      : `rgba(186, 230, 253, ${Math.min(1, seg.alpha * 0.92 * localProgress * alphaScale)})`;
    ctx.stroke();
  }
  ctx.restore();

  const timeSec = timestamp * 0.002;
  ctx.save();
  for (const grain of geometry.grains) {
    if (progress <= grain.delay) continue;
    const localProgress = Math.min(1, (progress - grain.delay) / 0.35);
    const shimmer = 0.72 + 0.28 * Math.sin(timeSec + grain.twinklePhase);
    ctx.beginPath();
    ctx.arc(grain.posX, grain.posY, grain.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(240, 249, 255, ${grain.alpha * localProgress * shimmer * alphaScale})`;
    ctx.fill();
  }
  ctx.restore();
}
