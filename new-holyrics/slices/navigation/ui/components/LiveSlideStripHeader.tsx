/**
 * @module slices/navigation/ui/components/LiveSlideStripHeader
 * @description Cabeçalho enxuto da faixa inferior de slides ao vivo (título, contador, Anterior/Próximo, ESC Sair e Minimizar).
 */

import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, X } from 'lucide-react';
import { LiveIndicator } from '@ui/components/ui/live-indicator';

/**
 * Propriedades do cabeçalho da faixa inferior de slides ao vivo.
 */
interface LiveSlideStripHeaderProps {
  title: string;
  slideIndex: number;
  totalSlides: number;
  isMinimized: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClearScreen: () => void;
  onToggleMinimized: () => void;
}

/**
 * Barra superior enxuta da faixa inferior com navegação rápida e recolhimento persistido.
 */
export function LiveSlideStripHeader({
  title,
  slideIndex,
  totalSlides,
  isMinimized,
  onPrev,
  onNext,
  onClearScreen,
  onToggleMinimized,
}: LiveSlideStripHeaderProps) {
  const canNavigate = totalSlides > 1;
  const displayIndex = totalSlides > 0 ? Math.min(slideIndex + 1, totalSlides) : 1;
  const displayTotal = Math.max(totalSlides, 1);

  return (
    <div className="flex h-8 items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-900/80 px-3 text-[11px] shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <LiveIndicator variant="dot" />
        <span className="font-medium text-zinc-100 truncate">{title}</span>
        <span className="font-mono tabular-nums text-[10px] text-zinc-400 shrink-0">
          {displayIndex} / {displayTotal}
        </span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onPrev}
          disabled={!canNavigate || slideIndex <= 0}
          aria-label="Slide anterior"
          title="Slide anterior (←)"
          className="flex items-center gap-1 rounded border border-zinc-800 bg-zinc-950/70 px-2 py-0.5 text-zinc-200 hover:bg-zinc-800 transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Anterior</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!canNavigate || slideIndex >= totalSlides - 1}
          aria-label="Próximo slide"
          title="Próximo slide (→)"
          className="flex items-center gap-1 rounded border border-zinc-800 bg-zinc-950/70 px-2 py-0.5 text-zinc-200 hover:bg-zinc-800 transition disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <span>Próximo</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onClearScreen}
          aria-label="Sair da projeção"
          title="Limpar tela ao vivo (ESC)"
          className="flex items-center gap-1 rounded border border-zinc-700/80 bg-zinc-800/80 px-2 py-0.5 text-zinc-200 hover:bg-zinc-700 transition"
        >
          <X className="h-3 w-3" />
          <span aria-hidden="true" className="font-mono text-[10px]">
            ESC
          </span>
          <span>Sair</span>
        </button>

        <button
          type="button"
          onClick={onToggleMinimized}
          aria-label={isMinimized ? 'Expandir faixa de slides' : 'Minimizar faixa de slides'}
          title={isMinimized ? 'Expandir faixa de slides' : 'Minimizar faixa de slides'}
          className="ml-1 flex items-center gap-1 rounded px-1.5 py-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition"
        >
          {isMinimized ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          <span>{isMinimized ? 'Expandir' : 'Minimizar'}</span>
        </button>
      </div>
    </div>
  );
}
