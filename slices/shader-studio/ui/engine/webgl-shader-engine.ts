/**
 * @module slices/shader-studio/ui/engine/webgl-shader-engine
 * @description Motor WebGL fiel aos originais (`volumetric.frag`, `chromatic-flame.frag` e `organic-gradient.frag`) sem recompilar shaders.
 */

import vertSource from '../shaders/fullscreen.vert';
import volumetricFrag from '../shaders/volumetric/volumetric.frag';
import flameFrag from '../shaders/chromatic-flame/chromatic-flame.frag';
import organicFrag from '../shaders/organic-gradient/organic-gradient.frag';
import type { ShaderFamily, ShaderPreset } from '../../contracts/shader-studio-contracts';
import {
  applyFlameUniforms,
  applyOrganicUniforms,
  applyVolumetricUniforms,
  FAMILY_UNIFORMS,
} from './webgl-uniform-helpers';

const FRAGMENT_SOURCES: Record<ShaderFamily, string> = {
  volumetric: volumetricFrag,
  'chromatic-flame': flameFrag,
  'organic-gradient': organicFrag,
};

interface ProgramBundle {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

function compileSingleShader(ctx: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = ctx.createShader(type);
  if (!shader) return null;
  ctx.shaderSource(shader, source);
  ctx.compileShader(shader);
  if (!ctx.getShaderParameter(shader, ctx.COMPILE_STATUS)) {
    console.error('[ShaderStudio] Erro de compilação GLSL:', ctx.getShaderInfoLog(shader));
    ctx.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgramBundle(
  ctx: WebGLRenderingContext,
  fragSource: string,
  uniformNames: readonly string[],
): ProgramBundle | null {
  const vertexShader = compileSingleShader(ctx, ctx.VERTEX_SHADER, vertSource);
  const fragmentShader = compileSingleShader(ctx, ctx.FRAGMENT_SHADER, fragSource);
  if (!vertexShader || !fragmentShader) return null;

  const program = ctx.createProgram();
  if (!program) return null;
  ctx.attachShader(program, vertexShader);
  ctx.attachShader(program, fragmentShader);
  ctx.linkProgram(program);
  if (!ctx.getProgramParameter(program, ctx.LINK_STATUS)) {
    console.error('[ShaderStudio] Erro de linkagem GLSL:', ctx.getProgramInfoLog(program));
    return null;
  }

  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  for (const name of uniformNames) {
    uniforms[name] = ctx.getUniformLocation(program, name);
  }
  return { program, uniforms };
}

/**
 * Instância de renderização WebGL isolada para um único `<canvas>`.
 */
export class WebGlShaderEngine {
  private readonly ctx: WebGLRenderingContext;
  private readonly buffer: WebGLBuffer | null;
  private readonly programs = new Map<ShaderFamily, ProgramBundle>();

  /**
   * Inicializa o contexto WebGL e o quad fullscreen compartilhado.
   *
   * @param canvas - Elemento canvas de destino.
   */
  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('webgl', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    if (!context) {
      throw new Error('WebGL não está disponível neste navegador/GPU.');
    }
    this.ctx = context;
    this.buffer = context.createBuffer();
    context.bindBuffer(context.ARRAY_BUFFER, this.buffer);
    context.bufferData(
      context.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      context.STATIC_DRAW,
    );
  }

  /**
   * Renderiza um único quadro usando o preset e tempo acumulado informados.
   *
   * @param preset - Configuração visual do shader ativo.
   * @param shaderTime - Tempo acumulado escalonado pela velocidade.
   */
  public renderFrame(preset: ShaderPreset, shaderTime: number): void {
    const ctx = this.ctx;
    let bundle = this.programs.get(preset.family);
    if (!bundle) {
      const created = createProgramBundle(ctx, FRAGMENT_SOURCES[preset.family], FAMILY_UNIFORMS[preset.family]);
      if (!created) return;
      bundle = created;
      this.programs.set(preset.family, bundle);
    }

    ctx.viewport(0, 0, this.canvas.width, this.canvas.height);
    ctx.useProgram(bundle.program);

    const posLoc = ctx.getAttribLocation(bundle.program, 'a_position');
    ctx.bindBuffer(ctx.ARRAY_BUFFER, this.buffer);
    ctx.enableVertexAttribArray(posLoc);
    ctx.vertexAttribPointer(posLoc, 2, ctx.FLOAT, false, 0, 0);

    const { uniforms } = bundle;
    if (preset.family === 'volumetric') {
      applyVolumetricUniforms(ctx, uniforms, this.canvas.width, this.canvas.height, preset, shaderTime);
    } else if (preset.family === 'chromatic-flame') {
      applyFlameUniforms(ctx, uniforms, this.canvas.width, this.canvas.height, preset, shaderTime);
    } else {
      applyOrganicUniforms(ctx, uniforms, this.canvas.width, this.canvas.height, preset, shaderTime);
    }

    ctx.drawArrays(ctx.TRIANGLES, 0, 6);
  }

  /** Libera buffers e programas da GPU ao fechar o Estúdio. */
  public dispose(): void {
    const ctx = this.ctx;
    if (this.buffer) ctx.deleteBuffer(this.buffer);
    for (const bundle of this.programs.values()) {
      ctx.deleteProgram(bundle.program);
    }
    this.programs.clear();
  }
}
