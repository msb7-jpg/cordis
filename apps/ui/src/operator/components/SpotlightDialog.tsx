/**
 * @module ui/operator/components/SpotlightDialog
 * @description Command Palette / Spotlight universal do Cordis construído sobre cmdk e TanStack Query v5.
 */

import { Command } from 'cmdk';
import { Search, Loader2 } from '@ui/components/ui/icons';
import { Kbd } from '@ui/components/ui/kbd';
import { Modal } from '@ui/components/ui/modal';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import { useSpotlightController } from '../spotlight/useSpotlightController';
import { SpotlightQuickActions } from '../spotlight/SpotlightQuickActions';
import { SpotlightToolActions } from '../spotlight/SpotlightToolActions';
import { buildSpotlightToolEntries, matchesSpotlightTool } from '../spotlight/spotlight-tool-actions';
import type { SpotlightToolActions as SpotlightToolActionSet } from '../spotlight/operator-tool-actions';
import { SpotlightBibleResults } from '../spotlight/SpotlightBibleResults';
import { SpotlightSongResults } from '../spotlight/SpotlightSongResults';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';

/**
 * Propriedades do diálogo modal de Command Palette (Spotlight).
 */
interface SpotlightDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSong: (songId: string) => void;
  onSelectBible: (lookup: BibleLookupResponse) => void;
  onToggleOutputControl?: (target: 'blackout' | 'clearText' | 'showWallpaper' | 'freeze') => void;
  toolActions?: SpotlightToolActionSet;
}

const QUICK_ACTION_KEYWORDS = [
  'blackout',
  'ocultar',
  'papel',
  'wallpaper',
  'congelar',
  'tela',
  'limpar',
  'f1',
  'f2',
  'f3',
  'f4',
] as const;

/**
 * Diálogo modal de Command Palette limpo e desacoplado.
 */
export function SpotlightDialog({
  isOpen,
  onClose,
  onSelectSong,
  onSelectBible,
  onToggleOutputControl,
  toolActions,
}: SpotlightDialogProps) {
  const {
    searchTerm,
    setSearchTerm,
    isLoading,
    bibleLookup,
    songResults,
    bibleResults,
    handleExecuteBibleLookup,
    handleSelectSongItem,
    handleSelectBibleSearchItem,
    handleExecuteOutputControl,
    handleExecuteAction,
  } = useSpotlightController({
    isOpen,
    onClose,
    onSelectSong,
    onSelectBible,
    onToggleOutputControl,
  });

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const isQuickActionsVisible =
    !normalizedSearch || QUICK_ACTION_KEYWORDS.some(keyword => keyword.includes(normalizedSearch));
  const matchingTools = buildSpotlightToolEntries(toolActions).filter(entry =>
    matchesSpotlightTool(entry, normalizedSearch),
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} align="top" size="spotlight" testId="spotlight-dialog">
      <Command shouldFilter={false} label="Spotlight Command Menu" className="flex min-h-0 flex-col overflow-hidden">
        <Surface tone="base-subtle" border="bottom" padding="bar-md" className="relative flex items-center">
          <Search className="mr-3 h-4 w-4 shrink-0 text-muted-foreground" />
          <Command.Input
            autoFocus
            value={searchTerm}
            onValueChange={setSearchTerm}
            placeholder="Digite para buscar músicas, versículos (jo 3 16) ou ações (blackout)..."
            className="flex-1 bg-transparent py-1.5 text-sm text-foreground placeholder:text-subtle-foreground focus:outline-none"
          />
          {isLoading && <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin text-muted-foreground" />}
          <Kbd>ESC</Kbd>
        </Surface>

        <ScrollArea className="h-80 min-h-0">
          <Command.List className="p-2 scroll-py-2">
            <Command.Empty className="py-8 text-center text-xs text-subtle-foreground">
              Nenhum resultado encontrado para &quot;{searchTerm}&quot;
            </Command.Empty>

            {isQuickActionsVisible && <SpotlightQuickActions onExecuteOutputControl={handleExecuteOutputControl} />}

            <SpotlightToolActions entries={matchingTools} onExecute={handleExecuteAction} />

            <SpotlightBibleResults
              bibleLookup={bibleLookup}
              bibleResults={bibleResults}
              onExecuteBibleLookup={handleExecuteBibleLookup}
              onSelectBibleSearchItem={handleSelectBibleSearchItem}
            />

            <SpotlightSongResults songs={songResults} onSelectSong={handleSelectSongItem} />
          </Command.List>
        </ScrollArea>

        <Surface
          as="footer"
          tone="canvas"
          border="top"
          padding="bar-md"
          textSize="caption"
          textTone="muted"
          className="flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <span>
              <Kbd>↑↓</Kbd> Navegar
            </span>
            <span>
              <Kbd>↵ Enter</Kbd> Abrir / Executar
            </span>
          </div>
        </Surface>
      </Command>
    </Modal>
  );
}
