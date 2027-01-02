/**
 * @module slices/navigation/ui/hooks/auto-fit-measure
 * @description Utilitários puros de medição offscreen e cache LRU para auto-fit de texto sem flickering.
 */

const MAX_CACHE_ENTRIES = 200;
const AUTO_FIT_CACHE = new Map<string, number>();
let sharedMeasureElement: HTMLDivElement | null = null;

/**
 * Dimensões internas úteis e família tipográfica do container medido.
 */
export interface MeasureGeometry {
  innerWidth: number;
  innerHeight: number;
  fontFamily: string;
}

/**
 * Parâmetros de cálculo e chave de cache do auto-fit tipográfico.
 */
export interface AutoFitSpec {
  contentKey: string;
  minFontSize: number;
  maxFontSize: number;
  lineHeightMultiplier: number;
  letterSpacing: string;
  paragraphGapPx: number;
}

/**
 * Gera a chave determinística de cache para uma combinação de geometria, tipografia e conteúdo.
 *
 * @param geometry - Área interna e fonte computada do container.
 * @param spec - Especificação de conteúdo e limites de fonte.
 * @returns Chave textual única para o cache LRU.
 */
export function buildAutoFitCacheKey(geometry: MeasureGeometry, spec: AutoFitSpec): string {
  return [
    `${geometry.innerWidth}x${geometry.innerHeight}`,
    `${spec.minFontSize}-${spec.maxFontSize}`,
    spec.lineHeightMultiplier,
    spec.letterSpacing,
    spec.paragraphGapPx,
    geometry.fontFamily,
    spec.contentKey,
  ].join('|');
}

/**
 * Consulta um resultado de medição prévia no cache LRU.
 *
 * @param key - Chave gerada por `buildAutoFitCacheKey`.
 * @returns Tamanho de fonte ótimo em pixels ou undefined em cache miss.
 */
export function readAutoFitCache(key: string): number | undefined {
  return AUTO_FIT_CACHE.get(key);
}

/**
 * Armazena um resultado no cache LRU respeitando o limite máximo de entradas.
 *
 * @param key - Chave única da medição.
 * @param value - Tamanho de fonte ótimo em pixels.
 */
export function writeAutoFitCache(key: string, value: number): void {
  if (AUTO_FIT_CACHE.has(key)) {
    AUTO_FIT_CACHE.delete(key);
  } else if (AUTO_FIT_CACHE.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = AUTO_FIT_CACHE.keys().next().value;
    if (oldestKey !== undefined) {
      AUTO_FIT_CACHE.delete(oldestKey);
    }
  }
  AUTO_FIT_CACHE.set(key, value);
}

function getOrCreateMeasureElement(): HTMLDivElement {
  if (sharedMeasureElement && document.body.contains(sharedMeasureElement)) {
    return sharedMeasureElement;
  }
  const element = document.createElement('div');
  element.setAttribute('aria-hidden', 'true');
  element.style.position = 'fixed';
  element.style.left = '-99999px';
  element.style.top = '-99999px';
  element.style.visibility = 'hidden';
  element.style.pointerEvents = 'none';
  element.style.whiteSpace = 'pre-wrap';
  element.style.wordBreak = 'break-word';
  element.style.fontWeight = '700';
  document.body.appendChild(element);
  sharedMeasureElement = element;
  return element;
}

/**
 * Lê as dimensões internas úteis do container descontando padding e altura reservada.
 *
 * @param container - Elemento HTML alvo da projeção.
 * @param reservedVerticalPx - Espaço vertical reservado para badges/cabeçalhos.
 * @returns Geometria interna e família tipográfica computada.
 */
export function readInnerGeometry(container: HTMLElement, reservedVerticalPx: number): MeasureGeometry {
  const computed = window.getComputedStyle(container);
  const padLeft = Number.parseFloat(computed.paddingLeft) || 0;
  const padRight = Number.parseFloat(computed.paddingRight) || 0;
  const padTop = Number.parseFloat(computed.paddingTop) || 0;
  const padBottom = Number.parseFloat(computed.paddingBottom) || 0;
  return {
    innerWidth: Math.max(0, Math.floor(container.clientWidth - padLeft - padRight)),
    innerHeight: Math.max(0, Math.floor(container.clientHeight - padTop - padBottom - reservedVerticalPx)),
    fontFamily: computed.fontFamily,
  };
}

/**
 * Executa busca binária offscreen medindo parágrafos com o mesmo espaçamento do telão.
 *
 * @param geometry - Área interna disponível e fonte do container.
 * @param lines - Linhas/parágrafos de texto do slide.
 * @param spec - Limites e métricas tipográficas.
 * @returns Maior tamanho de fonte em pixels que cabe sem overflow.
 */
export function computeOptimalFontSize(geometry: MeasureGeometry, lines: string[], spec: AutoFitSpec): number {
  const measureElement = getOrCreateMeasureElement();
  measureElement.style.width = `${geometry.innerWidth}px`;
  measureElement.style.lineHeight = String(spec.lineHeightMultiplier);
  measureElement.style.fontFamily = geometry.fontFamily;
  measureElement.style.letterSpacing = spec.letterSpacing;

  measureElement.replaceChildren();
  lines.forEach((line, index) => {
    const paragraph = document.createElement('p');
    paragraph.style.margin = '0';
    if (index < lines.length - 1 && spec.paragraphGapPx > 0) {
      paragraph.style.marginBottom = `${spec.paragraphGapPx}px`;
    }
    paragraph.textContent = line;
    measureElement.appendChild(paragraph);
  });

  let low = spec.minFontSize;
  let high = spec.maxFontSize;
  let optimal = spec.minFontSize;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    measureElement.style.fontSize = `${mid}px`;

    if (measureElement.offsetHeight <= geometry.innerHeight && measureElement.scrollWidth <= geometry.innerWidth) {
      optimal = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return optimal;
}
