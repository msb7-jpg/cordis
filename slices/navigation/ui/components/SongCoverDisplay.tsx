/**
 * @module slices/navigation/ui/components/SongCoverDisplay
 * @description Renderizador de capa de música (título principal e artista/subtítulo) para o telão.
 */

import type { ProjectorDisplayConfig } from '../../contracts/projector-contracts';

/**
 * Propriedades do renderizador de capa de música no telão.
 */
interface SongCoverDisplayProps {
  cleanLines: string[];
  cleanSecondaryLines: string[];
  scaledFontSize: number;
  config: ProjectorDisplayConfig;
  isPreview: boolean;
  isReady?: boolean;
}

/**
 * Exibe a capa centralizada da música com título imponente e subtítulo/artista opcional.
 */
export function SongCoverDisplay({
  cleanLines,
  cleanSecondaryLines,
  scaledFontSize,
  config,
  isPreview,
  isReady = true,
}: SongCoverDisplayProps) {
  return (
    <div className="flex max-w-5xl flex-col items-center justify-center px-4" style={{ opacity: isReady ? 1 : 0 }}>
      <h1
        className="font-extrabold tracking-tight"
        style={{
          fontSize: `${scaledFontSize}px`,
          lineHeight: 1.2,
          color: config.textColor,
          textShadow: config.textShadow,
          letterSpacing: config.letterSpacing,
          wordBreak: 'break-word',
        }}
      >
        {cleanLines.join(' ')}
      </h1>
      {cleanSecondaryLines.length > 0 && (
        <p
          className={`font-medium tracking-wide text-accent-soft ${
            isPreview ? 'mt-1.5 text-caption' : 'mt-4 text-2xl md:text-3xl'
          }`}
          style={{
            textShadow: config.textShadow,
            letterSpacing: '0.05em',
          }}
        >
          {cleanSecondaryLines.join(' ')}
        </p>
      )}
    </div>
  );
}
