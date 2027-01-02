/**
 * @module slices/liturgy/ui/components/LiturgyLettersTab
 * @description Aba de Letras e Busca Bíblica Rápida da Coluna 1 do operador.
 */

import { Loader2, Upload, History } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { SearchInput } from '@ui/components/ui/input';
import { PresencePanel, type PresenceDirection } from '@ui/components/ui/motion/presence-primitives';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import { SongSearchList } from '@slices/songs/ui/components/editor/SongSearchList';
import { useScrollViewportRef } from '@ui/core/hooks/useScrollViewportRef';
import { useLiturgyTabContext } from '../../context/LiturgyTabContext';

/**
 * Propriedades da aba de letras e busca bíblica rápida.
 */
interface LiturgyLettersTabProps {
  liveSongId?: string | null;
  contentDirection?: PresenceDirection;
}

/**
 * Renderiza o buscador instantâneo de músicas e referências bíblicas com atalhos de histórico e importação.
 */
export function LiturgyLettersTab({ liveSongId = null, contentDirection = 'none' }: LiturgyLettersTabProps) {
  const scrollContainerRef = useScrollViewportRef();
  const { songs } = useLiturgyTabContext();
  const {
    songs: songList = [],
    songQuery = '',
    isLoadingSongs = false,
    selectedSongId,
    onChangeSongQuery,
    onSelectSong,
    onProjectSong,
    onOpenSongImporter,
    onOpenSongHistory,
  } = songs;

  return (
    <Surface tone="canvas" radius="md" overflow="hidden" className="flex flex-1 min-h-0 flex-col">
      <Surface
        tone="canvas"
        border="bottom"
        padding="bar-sm"
        gap="xs"
        className="flex items-center justify-between shrink-0"
      >
        <SearchInput
          size="sm"
          containerClassName="flex-1 min-w-22"
          placeholder="Filtrar..."
          value={songQuery}
          onChange={event => onChangeSongQuery?.(event.target.value)}
          trailing={isLoadingSongs ? <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" /> : undefined}
        />

        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={onOpenSongHistory}
            title="Histórico e músicas mais cantadas"
            aria-label="Histórico"
          >
            <History className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenSongImporter}
            title="Importar ou cadastrar música"
            className="shrink-0"
          >
            <Upload className="h-3 w-3" />
            <span>Importar</span>
          </Button>
        </div>
      </Surface>

      <ScrollArea viewportRef={scrollContainerRef} className="flex flex-1 min-h-0 flex-col">
        <div className="p-2.5 text-xs">
          <PresencePanel contentKey="LETRAS" direction={contentDirection} distance={12} speed="fast" mode="enter-only">
            <SongSearchList
              songs={songList}
              isLoading={isLoadingSongs}
              selectedSongId={selectedSongId}
              liveSongId={liveSongId}
              scrollContainerRef={scrollContainerRef}
              onSelectSong={songId => onSelectSong?.(songId)}
              onProjectSong={onProjectSong}
            />
          </PresencePanel>
        </div>
      </ScrollArea>
    </Surface>
  );
}
