/**
 * @module slices/songs/ui/components/SongBackgroundPickerModal
 * @description Modal dedicado com grade 16:9, busca, filtro por tipo/pasta e prévia com letra real para escolher o fundo da música.
 */

import { useComputed, useSignal } from '@preact/signals-react';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import { getMediaThumbUrl } from '@slices/media/ui/services/media-urls';
import { SlidePreviewCard } from '@slices/navigation/ui/components/SlidePreviewCard';
import { Button } from '@ui/components/ui/button';
import { Image } from '@ui/components/ui/icons';
import { SearchInput } from '@ui/components/ui/input';
import { Label } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Surface } from '@ui/components/ui/surface';
import { SongBackgroundPickerGrid } from './SongBackgroundPickerGrid';

type BgTypeFilter = 'ALL' | 'IMAGE' | 'VIDEO';

/**
 * Propriedades do modal de seleção de fundo da música.
 */
interface SongBackgroundPickerModalProps {
  isOpen: boolean;
  mediaItems: MediaItem[];
  selectedBgId: string;
  defaultThemeBgId?: string | null;
  previewLines?: string[];
  onClose: () => void;
  onSelectBgId: (mediaId: string) => void;
}

const DEFAULT_PREVIEW_LINES = ['Santo é o Senhor dos Exércitos', 'Toda a terra está cheia da Tua glória'];

/**
 * Abre uma grade visual 16:9 filtrável para comparar e aplicar fundos `WORSHIP_BG` na música editada.
 */
export function SongBackgroundPickerModal({
  isOpen,
  mediaItems,
  selectedBgId,
  defaultThemeBgId = null,
  previewLines = [],
  onClose,
  onSelectBgId,
}: SongBackgroundPickerModalProps) {
  const searchQuery = useSignal('');
  const typeFilter = useSignal<BgTypeFilter>('ALL');
  const folderFilter = useSignal<string | null>(null);
  const draftBgId = useSignal<string>(selectedBgId);

  const folders = useComputed(() => {
    const unique = new Set<string>();
    for (const item of mediaItems) {
      if (item.folder && item.folder.trim().length > 0) unique.add(item.folder.trim());
    }
    return [...unique].sort((left, right) => left.localeCompare(right));
  });

  const filteredItems = useComputed(() => {
    const query = searchQuery.value.trim().toLowerCase();
    return mediaItems.filter(item => {
      if (typeFilter.value !== 'ALL' && item.type !== typeFilter.value) return false;
      if (folderFilter.value !== null && (item.folder?.trim() ?? '') !== folderFilter.value) return false;
      if (query.length > 0 && !item.name.toLowerCase().includes(query)) return false;
      return true;
    });
  });

  const activePreviewId = draftBgId.value || defaultThemeBgId || null;
  const draftMediaItem = draftBgId.value ? mediaItems.find(item => item.id === draftBgId.value) : undefined;
  const defaultLabel = defaultThemeBgId ? 'Padrão do Tema' : 'Sem fundo próprio';
  const sampleLines = previewLines.length > 0 ? previewLines : DEFAULT_PREVIEW_LINES;

  const handleApply = (bgId: string) => {
    onSelectBgId(bgId);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" height="fixed-lg" align="top" testId="song-bg-picker-modal">
      <ModalHeader icon={<Image className="h-4 w-4" />} title="Escolher Fundo da Música" onClose={onClose} />

      <ModalBody padding="none" scrollable={false}>
        <div className="flex h-full min-h-0 flex-col md:flex-row">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput
                containerClassName="min-w-44 flex-1"
                value={searchQuery.value}
                onChange={event => {
                  searchQuery.value = event.target.value;
                }}
                placeholder="Buscar fundo pelo nome..."
                aria-label="Buscar fundo"
              />
              <SegmentedControl size="sm" tone="recessed">
                <SegmentedControlItem
                  size="sm"
                  active={typeFilter.value === 'ALL'}
                  onClick={() => {
                    typeFilter.value = 'ALL';
                  }}
                >
                  Todos
                </SegmentedControlItem>
                <SegmentedControlItem
                  size="sm"
                  active={typeFilter.value === 'IMAGE'}
                  onClick={() => {
                    typeFilter.value = 'IMAGE';
                  }}
                >
                  Imagens
                </SegmentedControlItem>
                <SegmentedControlItem
                  size="sm"
                  active={typeFilter.value === 'VIDEO'}
                  onClick={() => {
                    typeFilter.value = 'VIDEO';
                  }}
                >
                  Vídeos
                </SegmentedControlItem>
              </SegmentedControl>
            </div>

            {folders.value.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  size="xs"
                  variant={folderFilter.value === null ? 'secondary' : 'ghost'}
                  onClick={() => {
                    folderFilter.value = null;
                  }}
                >
                  Todas as pastas
                </Button>
                {folders.value.map(folder => (
                  <Button
                    key={folder}
                    size="xs"
                    variant={folderFilter.value === folder ? 'secondary' : 'ghost'}
                    onClick={() => {
                      folderFilter.value = folder;
                    }}
                  >
                    {folder}
                  </Button>
                ))}
              </div>
            )}

            <SongBackgroundPickerGrid
              items={filteredItems.value}
              draftBgId={draftBgId.value}
              defaultThemeBgId={defaultThemeBgId}
              defaultLabel={defaultLabel}
              onSelect={mediaId => {
                draftBgId.value = mediaId;
              }}
              onConfirm={handleApply}
            />
          </div>

          <Surface tone="base" border="left" padding="md" gap="md" className="flex w-full shrink-0 flex-col md:w-72">
            <Label uppercase tone="muted" size="caption">
              Prévia com a letra
            </Label>
            <SlidePreviewCard
              slideNumber={1}
              lines={sampleLines}
              backgroundThumbUrl={activePreviewId ? getMediaThumbUrl(activePreviewId) : undefined}
            />
            <div className="flex flex-col gap-1 text-xs">
              <span className="truncate font-semibold text-foreground-strong">
                {draftMediaItem ? draftMediaItem.name : defaultLabel}
              </span>
              <span className="text-2xs text-muted-foreground">
                {draftMediaItem
                  ? `${draftMediaItem.type === 'VIDEO' ? 'Vídeo em loop' : 'Imagem'}${draftMediaItem.folder ? ` · ${draftMediaItem.folder}` : ''}`
                  : 'Usa o fundo padrão definido em Tema da Projeção'}
              </span>
            </div>
          </Surface>
        </div>
      </ModalBody>

      <ModalFooter>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Cancelar
        </Button>
        <Button size="sm" onClick={() => handleApply(draftBgId.value)}>
          Aplicar Fundo
        </Button>
      </ModalFooter>
    </Modal>
  );
}
