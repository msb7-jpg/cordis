/**
 * @module slices/songs/ui/components/SongStanzaGrid
 * @description Grid central minimalista de estrofes da música selecionada na Coluna Central do Operador (FEAT-014).
 */

import { Pencil } from 'lucide-react';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import type { Song } from '../../contracts/song-contracts';

/**
 * Propriedades da grade minimalista de estrofes da música ativa.
 */
interface SongStanzaGridProps {
  song: Song;
  activeSlideIndex?: number;
  isLiveOnScreen?: boolean;
  focusedIndex?: number;
  onSelectStanza?: (index: number) => void;
  onProjectStanza?: (index: number) => void;
  onEditSong?: (song: Song) => void;
}

/**
 * Grid minimalista de estrofes da música no painel central do operador.
 */
export function SongStanzaGrid({
  song,
  activeSlideIndex,
  isLiveOnScreen,
  focusedIndex,
  onSelectStanza,
  onProjectStanza,
  onEditSong,
}: SongStanzaGridProps) {
  const isCoverLive = Boolean(isLiveOnScreen && activeSlideIndex === 0);
  const isCoverFocused = !isCoverLive && focusedIndex === 0;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold uppercase tracking-wide text-foreground">
            {song.title} <span className="font-normal text-muted-foreground">— {song.artist}</span>
          </span>
          {song.defaultBackground && (
            <Badge variant="secondary" size="xs" className="shrink-0">
              Fundo personalizado
            </Badge>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onEditSong?.(song)}
          title="Editar letra, título e fundo desta música"
          className="shrink-0"
        >
          <Pencil className="h-3 w-3" strokeWidth={1.75} />
          <span>Editar</span>
        </Button>
      </div>

      {/* Slide 0: Capa da Música (Título & Artista) */}
      <Card
        variant={isCoverLive ? 'strong' : isCoverFocused ? 'muted' : 'ghost'}
        padding="md"
        interactive
        onClick={() => onSelectStanza?.(0)}
        onDoubleClick={() => onProjectStanza?.(0)}
        className="group relative flex"
      >
        {isCoverLive && <LiveIndicator variant="icon" className="absolute top-3 right-3" />}

        <div className="flex-1 min-w-0 pr-7">
          <span className="mb-0.5 block text-2xs font-medium uppercase tracking-wider text-subtle-foreground">
            Título
          </span>
          <p className="truncate font-sans text-sm font-medium leading-relaxed text-foreground">{song.title}</p>
          {song.artist && <p className="mt-0.5 truncate font-sans text-xs text-muted-foreground">{song.artist}</p>}
        </div>
      </Card>

      {song.sections.map((section, index) => {
        const slideIndex = index + 1;
        const isCurrentLive = Boolean(isLiveOnScreen && activeSlideIndex === slideIndex);
        const isFocused = !isCurrentLive && focusedIndex === slideIndex;

        return (
          <Card
            key={section.id}
            variant={isCurrentLive ? 'strong' : isFocused ? 'muted' : 'ghost'}
            padding="md"
            interactive
            onClick={() => onSelectStanza?.(slideIndex)}
            onDoubleClick={() => onProjectStanza?.(slideIndex)}
            className="group relative flex"
          >
            {isCurrentLive && <LiveIndicator variant="icon" className="absolute top-3 right-3" />}

            <p className="flex-1 whitespace-pre-line pr-7 font-sans text-sm leading-relaxed text-foreground">
              {section.lines.join('\n')}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
