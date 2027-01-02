/**
 * @module slices/navigation/ui/components/ForegroundTextDisplay
 * @description Renderizador principal do texto litúrgico no telão com auto-fit dinâmico,
 * higienização de tags e suporte nativo a Tela Dividida Bíblica (Dual Version - RF-14).
 */

import type { ForegroundLayer, MasterMode } from '@cordis/core';
import { Surface } from '@ui/components/ui/surface';
import { sanitizeSlideLines } from '../../../contracts/text-sanitizer';
import { useAutoFitContainer } from '../../hooks/useAutoFitContainer';
import type { ProjectorDisplayConfig, TextAlignment } from '../../../contracts/projector-contracts';
import { DEFAULT_PROJECTOR_CONFIG } from '../../../contracts/projector-contracts';
import { BlurredFillImage } from './BlurredFillImage';
import { DualBibleColumns } from './DualBibleColumns';
import { SongCoverDisplay } from './SongCoverDisplay';

const SONG_COVER_REFERENCE = 'CAPA' as const;

const VERTICAL_ALIGN_CLASSES: Record<TextAlignment['vertical'], string> = {
  top: 'justify-start',
  center: 'justify-center',
  bottom: 'justify-end',
};
const HORIZONTAL_ALIGN_CLASSES: Record<TextAlignment['horizontal'], string> = {
  left: 'items-start text-left',
  center: 'items-center text-center',
  right: 'items-end text-right',
};

/**
 * Propriedades do renderizador de texto principal no telão de projeção.
 */
interface ForegroundTextDisplayProps {
  foreground: ForegroundLayer;
  mode: MasterMode;
  config?: ProjectorDisplayConfig;
  isPreview?: boolean;
}

function resolveMaxFontSize(isPreview: boolean, isDualBible: boolean, isSongCover: boolean): number {
  if (isPreview) return isSongCover ? 28 : 24;
  if (isDualBible) return 64;
  return isSongCover ? 96 : 86;
}

interface StandardTextContentProps {
  cleanLines: string[];
  mode: MasterMode;
  reference?: string;
  scaledFontSize: number;
  config: ProjectorDisplayConfig;
  isPreview: boolean;
  isReady: boolean;
}

const CINEMATIC_TEXT_SHADOW = '0 2px 24px rgba(0, 0, 0, 0.72), 0 1px 6px rgba(0, 0, 0, 0.85)';

function parseBibleReferenceParts(rawReference: string): { citation: string; version: string | null } {
  const sep = rawReference.lastIndexOf(' · ');
  if (sep > 0)
    return { citation: rawReference.slice(0, sep).trim(), version: rawReference.slice(sep + 3).trim() || null };
  return { citation: rawReference.trim(), version: null };
}

function StandardTextContent({
  cleanLines,
  mode,
  reference,
  scaledFontSize,
  config,
  isPreview,
  isReady,
}: StandardTextContentProps) {
  const refParts = mode === 'BIBLE' && reference ? parseBibleReferenceParts(reference) : null;
  const refFontSize = Math.max(isPreview ? 9 : 18, Math.round(scaledFontSize * 0.36));

  const weightClass =
    config.fontWeight === 'normal' ? 'font-normal' : config.fontWeight === 'bold' ? 'font-bold' : 'font-semibold';

  return (
    <div className="flex w-full flex-col items-center">
      <div
        className={`w-full text-balance ${weightClass} ${mode === 'BIBLE' ? 'tracking-normal' : 'tracking-tight'}`}
        style={{
          fontSize: `${scaledFontSize}px`,
          lineHeight: mode === 'BIBLE' ? 1.38 : 1.3,
          color: config.textColor,
          textAlign: config.alignment.horizontal,
          textShadow: mode === 'BIBLE' ? CINEMATIC_TEXT_SHADOW : config.textShadow,
          letterSpacing: config.letterSpacing,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          opacity: isReady ? 1 : 0,
        }}
      >
        {cleanLines.map((line, index) => (
          <p key={`${line}-${index}`} className="mb-2 last:mb-0">
            {line}
          </p>
        ))}
      </div>

      {refParts && (
        <div
          className={`${isPreview ? 'mt-3' : 'mt-8'} inline-flex items-baseline gap-3 uppercase tracking-widest`}
          style={{
            fontSize: `${refFontSize}px`,
            color: config.textColor,
            textShadow: CINEMATIC_TEXT_SHADOW,
            opacity: isReady ? 0.9 : 0,
          }}
          data-testid="bible-reference-caption"
        >
          <span className="font-semibold">{refParts.citation}</span>
          {refParts.version && <span className="font-mono font-normal opacity-65">{refParts.version}</span>}
        </div>
      )}
    </div>
  );
}

function resolveForegroundLayout(foreground: ForegroundLayer, mode: MasterMode, isPreview: boolean) {
  const cleanLines = sanitizeSlideLines(foreground.content);
  const cleanSecondaryLines = foreground.secondaryContent ? sanitizeSlideLines(foreground.secondaryContent) : [];
  const isDualBible = mode === 'BIBLE' && cleanSecondaryLines.length > 0;
  const isSongCover = mode === 'SONG' && foreground.reference === SONG_COVER_REFERENCE;
  const longestColumnLines =
    isDualBible && cleanSecondaryLines.join(' ').length > cleanLines.join(' ').length
      ? cleanSecondaryLines
      : cleanLines;
  const maxFontSize = resolveMaxFontSize(isPreview, isDualBible, isSongCover);
  const minFontSize = isPreview ? 8 : 22;
  const lineHeightMultiplier = isSongCover ? 1.2 : 1.3;
  const showSlideCounter = foreground.totalSlides > 1 && (isSongCover || mode === 'SONG' || mode === 'PPTX');

  return {
    cleanLines,
    cleanSecondaryLines,
    isDualBible,
    isSongCover,
    longestColumnLines,
    minFontSize,
    maxFontSize,
    lineHeightMultiplier,
    showSlideCounter,
  };
}

/**
 * Display de texto do telão do projetor HDMI com suporte a projeção simples e Dual Version (RF-14).
 */
export function ForegroundTextDisplay({
  foreground,
  mode,
  config = DEFAULT_PROJECTOR_CONFIG,
  isPreview = false,
}: ForegroundTextDisplayProps) {
  const layout = resolveForegroundLayout(foreground, mode, isPreview);

  const hasReferenceBadge = mode === 'BIBLE' && Boolean(foreground.reference);
  const { containerRef, fontSize, isReady } = useAutoFitContainer({
    content: layout.longestColumnLines,
    minFontSize: layout.minFontSize,
    maxFontSize: layout.maxFontSize,
    lineHeightMultiplier: layout.lineHeightMultiplier,
    letterSpacing: config.letterSpacing,
    fontFamily: config.fontFamily,
    paragraphGapPx: layout.isSongCover ? 0 : 8,
    reservedVerticalPx: hasReferenceBadge ? (isPreview ? 28 : 56) : 0,
  });

  if (foreground.imageUrl) {
    return (
      <Surface tone="scrim" className="relative z-30 flex h-full w-full items-center justify-center select-none">
        <BlurredFillImage src={foreground.imageUrl} alt={foreground.title || 'Slide'} />
      </Surface>
    );
  }

  if (layout.cleanLines.length === 0) return null;

  const scaledFontSize = Math.max(isPreview ? 8 : 16, Math.round(fontSize * (config.fontSizeScale ?? 1)));

  return (
    <div
      ref={containerRef}
      className={`relative z-30 flex h-full w-full flex-col ${VERTICAL_ALIGN_CLASSES[config.alignment.vertical]} ${HORIZONTAL_ALIGN_CLASSES[config.alignment.horizontal]} select-none`}
      style={{
        padding: `${config.safeAreaMarginPercent}%`,
        fontFamily: config.fontFamily,
        color: config.textColor,
      }}
    >
      {layout.isSongCover ? (
        <SongCoverDisplay
          cleanLines={layout.cleanLines}
          cleanSecondaryLines={layout.cleanSecondaryLines}
          scaledFontSize={scaledFontSize}
          config={config}
          isPreview={isPreview}
          isReady={isReady}
        />
      ) : layout.isDualBible ? (
        <DualBibleColumns
          primaryLines={layout.cleanLines}
          secondaryLines={layout.cleanSecondaryLines}
          primaryReference={foreground.reference}
          secondaryReference={foreground.secondaryReference}
          scaledFontSize={scaledFontSize}
          config={config}
          isReady={isReady}
        />
      ) : (
        <StandardTextContent
          cleanLines={layout.cleanLines}
          mode={mode}
          reference={foreground.reference}
          scaledFontSize={scaledFontSize}
          config={config}
          isPreview={isPreview}
          isReady={isReady}
        />
      )}

      {layout.showSlideCounter && (
        <div className="absolute right-6 bottom-4 font-mono text-xs text-subtle-foreground select-none">
          {`${foreground.slideIndex + 1} / ${foreground.totalSlides}`}
        </div>
      )}
    </div>
  );
}
