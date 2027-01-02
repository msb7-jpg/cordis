/**
 * @module slices/songs/ui/components/SongStanzaGrid
 * @description Grid central minimalista de estrofes da música selecionada na Coluna Central do Operador (FEAT-014).
 */

import { FrozenIndicatorIcon } from '@slices/navigation/ui/components/live-strip/FrozenIndicatorIcon';
import { useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Pencil } from '@ui/components/ui/icons';
import type { Song } from '../../../contracts/song-contracts';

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
  const frozenSnapshot = useFrozenSnapshot();
  const isSongFrozen = frozenSnapshot?.mode === 'SONG' && frozenSnapshot.activeItemId === song.id;
  return (
    <div className="flex flex-col gap-2">
      <div className="mb-1 flex items-center justify-between gap-2 text-ui">
        <div className="flex min-w-0 flex-1 flex-col items-start text-left">
          <span className="w-full truncate font-semibold leading-tight tracking-tight text-foreground">
            {song.title}
          </span>
          {song.artist && (
            <span className="w-full truncate text-caption font-normal text-muted-foreground">{song.artist}</span>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={() => onEditSong?.(song)} className="shrink-0">
          <Pencil className="h-3 w-3" strokeWidth={1.75} />
          <span>Editar</span>
        </Button>
      </div>

      {song.sections.map((section, index) => {
        const slideIndex = index + 1;
        const isCurrentLive = Boolean(isLiveOnScreen && activeSlideIndex === slideIndex);
        const isFrozenRow = isSongFrozen && frozenSnapshot?.slideIndex === slideIndex;
        const isFocused = !isCurrentLive && focusedIndex === slideIndex;

        return (
          <Card
            key={section.id}
            variant={isCurrentLive ? 'positive' : isFocused ? 'muted' : 'ghost'}
            padding="md"
            gap="sm"
            interactive
            onClick={() => onSelectStanza?.(slideIndex)}
            onDoubleClick={() => onProjectStanza?.(slideIndex)}
            className="group relative flex items-start justify-between"
          >
            <p
              className={
                isCurrentLive
                  ? 'flex-1 whitespace-pre-line font-sans text-sm leading-7 text-foreground-strong transition-colors'
                  : isFocused
                    ? 'flex-1 whitespace-pre-line font-sans text-sm leading-7 text-foreground transition-colors'
                    : isLiveOnScreen
                      ? 'flex-1 whitespace-pre-line font-sans text-sm leading-7 text-foreground-soft/75 transition-colors group-hover:text-foreground'
                      : 'flex-1 whitespace-pre-line font-sans text-sm leading-7 text-foreground-soft transition-colors group-hover:text-foreground'
              }
            >
              {section.lines.join('\n')}
            </p>
            {isFrozenRow && <FrozenIndicatorIcon className="mt-1" />}
          </Card>
        );
      })}
    </div>
  );
}
