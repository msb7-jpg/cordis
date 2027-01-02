/**
 * @module slices/navigation/ui/components/DualBibleColumns
 * @description Renderizador de Tela Dividida Bíblica (Dual Version - RF-14) para o telão principal.
 */

import { Surface } from '@ui/components/ui/surface';
import type { ProjectorDisplayConfig } from '../../../contracts/projector-contracts';

/**
 * Propriedades do layout em duas colunas para projeção bíblica simultânea.
 */
interface DualBibleColumnsProps {
  primaryLines: string[];
  secondaryLines: string[];
  primaryReference?: string;
  secondaryReference?: string;
  scaledFontSize: number;
  config: ProjectorDisplayConfig;
  isReady?: boolean;
}

/**
 * Renderiza duas traduções bíblicas lado a lado com referências destacadas.
 */
export function DualBibleColumns({
  primaryLines,
  secondaryLines,
  primaryReference,
  secondaryReference,
  scaledFontSize,
  config,
  isReady = true,
}: DualBibleColumnsProps) {
  const columnFontSize = `${Math.max(20, Math.round(scaledFontSize * 0.82))}px`;

  return (
    <div
      className="grid h-full w-full grid-cols-2 items-center gap-8 divide-x divide-border-subtle"
      style={{ opacity: isReady ? 1 : 0 }}
    >
      <div className="flex flex-col items-center justify-center pr-4 text-center">
        {primaryReference && (
          <Surface
            tone="base-subtle"
            textTone="accent"
            textSize="sm"
            weight="semibold"
            border="subtle"
            radius="full"
            shadow="lg"
            padding="x-md"
            className="mb-4 inline-flex items-center"
          >
            {primaryReference}
          </Surface>
        )}
        <div
          className="w-full font-bold tracking-tight"
          style={{
            fontSize: columnFontSize,
            lineHeight: 1.3,
            color: config.textColor,
            textShadow: config.textShadow,
            letterSpacing: config.letterSpacing,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {primaryLines.map((line, index) => (
            <p key={`primary-${index}`} className="mb-2 last:mb-0">
              {line}
            </p>
          ))}
        </div>
      </div>

      <div className="flex flex-col items-center justify-center pl-8 text-center">
        {(secondaryReference || primaryReference) && (
          <Surface
            tone="base-subtle"
            textTone="warning"
            textSize="sm"
            weight="semibold"
            border="subtle"
            radius="full"
            shadow="lg"
            padding="x-md"
            className="mb-4 inline-flex items-center"
          >
            {secondaryReference || primaryReference}
          </Surface>
        )}
        <div
          className="w-full font-bold tracking-tight text-foreground"
          style={{
            fontSize: columnFontSize,
            lineHeight: 1.3,
            color: config.textColor,
            textShadow: config.textShadow,
            letterSpacing: config.letterSpacing,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {secondaryLines.map((line, index) => (
            <p key={`secondary-${index}`} className="mb-2 last:mb-0">
              {line}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
