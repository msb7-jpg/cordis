/**
 * @module slices/navigation/ui/components/LiveSlideStripHeader
 * @description Cabeçalho enxuto da faixa inferior de slides ao vivo (título, contador, Anterior/Próximo, ESC Sair e Minimizar).
 */

import type { OutputControlMask } from '@cordis/core';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Minus, Plus, X } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Kbd } from '@ui/components/ui/kbd';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import { Surface } from '@ui/components/ui/surface';
import { OutputControlsToolbar } from './OutputControlsToolbar';

/**
 * Propriedades do cabeçalho da faixa inferior de slides ao vivo.
 */
interface LiveSlideStripHeaderProps {
  title: string;
  slideIndex: number;
  totalSlides: number;
  isMinimized: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onPrev: () => void;
  onNext: () => void;
  onClearScreen: () => void;
  onToggleMinimized: () => void;
  outputControl: OutputControlMask;
  onToggleOutputControl: (target: 'blackout' | 'clearText' | 'freeze') => void;
}

/**
 * Barra superior enxuta da faixa inferior com navegação rápida e recolhimento persistido.
 */
export function LiveSlideStripHeader({
  title,
  slideIndex,
  totalSlides,
  isMinimized,
  canZoomIn,
  canZoomOut,
  onZoomIn,
  onZoomOut,
  onPrev,
  onNext,
  onClearScreen,
  onToggleMinimized,
  outputControl,
  onToggleOutputControl,
}: LiveSlideStripHeaderProps) {
  const canNavigate = totalSlides > 1;
  const displayIndex = totalSlides > 0 ? Math.min(slideIndex + 1, totalSlides) : 1;
  const displayTotal = Math.max(totalSlides, 1);

  return (
    <Surface
      tone="base-subtle"
      border="bottom"
      padding="px-sm"
      gap="md"
      textSize="caption"
      className="grid h-11 shrink-0 grid-cols-[1fr_auto_1fr] items-center"
    >
      <div className="flex min-w-0 items-center gap-2">
        <LiveIndicator variant="dot" />
        <span className="truncate font-medium text-foreground">{title}</span>
        <span className="shrink-0 font-mono text-2xs tabular-nums text-muted-foreground">
          {displayIndex} / {displayTotal}
        </span>
      </div>

      <div className="flex shrink-0 items-center justify-center gap-1.5">
        <OutputControlsToolbar outputControl={outputControl} onToggleOutputControl={onToggleOutputControl} />

        <Button
          variant="ghost"
          size="sm"
          onClick={onPrev}
          disabled={!canNavigate || slideIndex <= 0}
          aria-label="Slide anterior"
          title="Slide anterior (←)"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Anterior</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={onNext}
          disabled={!canNavigate || slideIndex >= totalSlides - 1}
          aria-label="Próximo slide"
          title="Próximo slide (→)"
        >
          <span>Próximo</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>

        <Button variant="ghost" size="sm" onClick={onClearScreen} aria-label="Sair" title="Limpar tela ao vivo (ESC)">
          <X className="h-3 w-3" strokeWidth={2.25} />
          <span className="font-bold text-foreground">Sair</span>
          <Kbd variant="recessed" size="xs" aria-hidden="true">
            ESC
          </Kbd>
        </Button>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-1.5">
        {!isMinimized && (
          <Surface border="right" padding="px-xs" gap="2xs" className="flex items-center">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={onZoomOut}
              disabled={!canZoomOut}
              aria-label="Diminuir zoom dos slides"
              title="Diminuir zoom dos slides"
            >
              <Minus className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={onZoomIn}
              disabled={!canZoomIn}
              aria-label="Aumentar zoom dos slides"
              title="Aumentar zoom dos slides"
            >
              <Plus className="h-3 w-3" />
            </Button>
          </Surface>
        )}

        <Button
          variant="ghost"
          size="xs"
          onClick={onToggleMinimized}
          aria-label={isMinimized ? 'Expandir faixa de slides' : 'Minimizar faixa de slides'}
          title={isMinimized ? 'Expandir faixa de slides' : 'Minimizar faixa de slides'}
        >
          {isMinimized ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          <span>{isMinimized ? 'Expandir' : 'Minimizar'}</span>
        </Button>
      </div>
    </Surface>
  );
}
