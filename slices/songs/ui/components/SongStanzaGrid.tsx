/**
 * @module slices/songs/ui/components/SongStanzaGrid
 * @description Grid central minimalista de estrofes da música selecionada na Coluna Central do Operador (FEAT-014).
 */

import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Pencil } from '@ui/components/ui/icons';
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
    <div className="flex flex-col gap-2">
      {/* Slide 0: Cabeçalho clicável (Capa: Título & Artista) */}
      <Card
        data-testid="song-cover-card"
        variant={isCoverLive ? 'positive' : isCoverFocused ? 'muted' : 'ghost'}
        padding="sm"
        gap="md"
        interactive
        onClick={() => onSelectStanza?.(0)}
        onDoubleClick={() => onProjectStanza?.(0)}
        className="flex items-center justify-between"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-sans text-ui font-semibold leading-tight tracking-tight text-foreground">
            {song.title}
          </p>
          {song.artist && <p className="mt-0.5 truncate font-sans text-caption text-muted-foreground">{song.artist}</p>}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={event => {
            event.stopPropagation();
            onEditSong?.(song);
          }}
          onDoubleClick={event => event.stopPropagation()}
          title="Editar letra, título e fundo desta música"
          className="shrink-0"
        >
          <Pencil className="h-3 w-3" strokeWidth={1.75} />
          <span>Editar</span>
        </Button>
      </Card>

      {song.sections.map((section, index) => {
        const slideIndex = index + 1;
        const isCurrentLive = Boolean(isLiveOnScreen && activeSlideIndex === slideIndex);
        const isFocused = !isCurrentLive && focusedIndex === slideIndex;

        return (
          <Card
            key={section.id}
            variant={isCurrentLive ? 'positive' : isFocused ? 'muted' : 'ghost'}
            padding="md"
            interactive
            onClick={() => onSelectStanza?.(slideIndex)}
            onDoubleClick={() => onProjectStanza?.(slideIndex)}
            className="group relative flex"
          >
            <p className="flex-1 whitespace-pre-line font-sans text-sm leading-relaxed text-foreground">
              {section.lines.join('\n')}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
