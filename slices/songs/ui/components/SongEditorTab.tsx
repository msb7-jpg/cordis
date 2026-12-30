/**
 * @module slices/songs/ui/components/SongEditorTab
 * @description Aba de edição visual lado a lado de músicas com pré-visualização 16:9 em tempo real.
 */

import { useSignal } from '@preact/signals-react';
import { Ban, Film, Image, Music } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Input } from '@ui/components/ui/input';
import { Field, Label } from '@ui/components/ui/label';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import { Textarea } from '@ui/components/ui/textarea';
import { SlidePreviewCard } from '@slices/navigation/ui/components/SlidePreviewCard';
import { getMediaThumbUrl } from '@slices/media/ui/services/media-urls';
import type { SongEditorFormActions, SongEditorFormData } from '../types/song-editor-types';
import { SongBackgroundPickerModal } from './SongBackgroundPickerModal';

/**
 * Propriedades da aba de edição visual de músicas.
 */
interface SongEditorTabProps {
  data: SongEditorFormData;
  actions: SongEditorFormActions;
  isSaving: boolean;
}

/**
 * Editor de letra e metadados com grade de pré-visualização de slides 16:9.
 */
export function SongEditorTab({ data, actions }: SongEditorTabProps) {
  const isBgPickerOpen = useSignal(false);
  const { title, artist, rawLyrics, selectedBgId, defaultThemeBgId, mediaItems, liveSlides, selectedMediaBg } = data;
  const { onChangeTitle, onChangeArtist, onChangeLyrics, onChangeSelectedBgId } = actions;
  const previewBgId = selectedMediaBg && selectedMediaBg.type !== 'AUDIO' ? selectedMediaBg.id : defaultThemeBgId;
  const selectedBgLabel = selectedMediaBg
    ? selectedMediaBg.name
    : defaultThemeBgId
      ? 'Padrão do Tema'
      : 'Sem fundo próprio';
  const selectedBgMeta = selectedMediaBg
    ? `${selectedMediaBg.type === 'VIDEO' ? 'Vídeo em loop' : 'Imagem'}${selectedMediaBg.folder ? ` · ${selectedMediaBg.folder}` : ''}`
    : defaultThemeBgId
      ? 'Usa o fundo global de louvor'
      : 'Nenhum fundo associado';

  return (
    <div className="grid h-full min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
      <div className="flex min-h-0 flex-col gap-3 px-5 pt-2 pb-4 lg:col-span-5">
        <div className="grid shrink-0 grid-cols-2 gap-2.5">
          <Field label="Título do Louvor">
            <Input
              value={title}
              onChange={event => onChangeTitle(event.target.value)}
              placeholder="Ex: Bondade de Deus"
            />
          </Field>
          <Field label="Artista / Ministério">
            <Input
              value={artist}
              onChange={event => onChangeArtist(event.target.value)}
              placeholder="Ex: Isaías Saad"
            />
          </Field>
        </div>

        <Field
          label="Fundo Associado (Opcional)"
          hint={mediaItems.length === 0 ? 'Adicione fundos em Tema → Fundo Padrão Global (Louvor).' : undefined}
        >
          <Surface tone="well" border="all" radius="lg" padding="xs" gap="md" className="flex items-center">
            <Surface
              tone="canvas"
              radius="md"
              overflow="hidden"
              className="relative flex aspect-video w-20 shrink-0 items-center justify-center"
            >
              {previewBgId ? (
                <img
                  src={getMediaThumbUrl(previewBgId)}
                  alt={selectedBgLabel}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Ban className="h-4 w-4 text-subtle-foreground" />
              )}
              {selectedMediaBg?.type === 'VIDEO' && (
                <Surface
                  tone="scrim-soft"
                  radius="full"
                  padding="2xs"
                  className="absolute right-1 bottom-1 inline-flex items-center justify-center"
                >
                  <Film className="h-2.5 w-2.5 text-foreground-strong" />
                </Surface>
              )}
            </Surface>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-xs font-medium text-foreground-soft">{selectedBgLabel}</span>
              <span className="truncate text-2xs text-muted-foreground">{selectedBgMeta}</span>
            </div>
            <Button
              size="xs"
              variant="secondary"
              onClick={() => {
                isBgPickerOpen.value = true;
              }}
            >
              <Image className="h-3.5 w-3.5" />
              <span>Escolher</span>
            </Button>
          </Surface>
        </Field>

        <div className="flex min-h-0 flex-1 flex-col gap-1.5">
          <div className="flex shrink-0 items-center justify-between">
            <Label size="xs" tone="muted">
              Letra da Música
            </Label>
            <span className="text-2xs text-subtle-foreground">Linha em branco = novo slide</span>
          </div>
          <Textarea
            value={rawLyrics}
            onChange={event => onChangeLyrics(event.target.value)}
            placeholder={`Te amo, ó Deus\nTua graça nunca falha\n\nMinha vida está em Tuas mãos`}
            className="min-h-0 flex-1 resize-none"
          />
        </div>
      </div>

      <Surface tone="well" border="left" className="flex h-full min-h-0 flex-col lg:col-span-7">
        <div className="flex h-full min-h-0 flex-col px-5 pt-2.5 pb-4">
          <div className="mb-3 flex h-5 shrink-0 items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Slides ({liveSlides.length})</span>
            <span className="font-mono text-2xs text-subtle-foreground">16:9</span>
          </div>

          {liveSlides.length === 0 ? (
            <EmptyState
              size="lg"
              icon={<Music className="h-7 w-7 opacity-40" />}
              title="Digite ou cole a letra à esquerda para visualizar os slides."
              className="flex-1"
            />
          ) : (
            <ScrollArea className="min-h-0 flex-1">
              <div className="grid auto-rows-max grid-cols-2 content-start gap-3 pr-2">
                {liveSlides.map((lines, idx) => (
                  <SlidePreviewCard
                    key={idx}
                    slideNumber={idx + 1}
                    lines={lines}
                    backgroundThumbUrl={previewBgId ? getMediaThumbUrl(previewBgId) : undefined}
                  />
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </Surface>

      {isBgPickerOpen.value && (
        <SongBackgroundPickerModal
          isOpen
          mediaItems={mediaItems}
          selectedBgId={selectedBgId}
          defaultThemeBgId={defaultThemeBgId}
          previewLines={liveSlides[0]}
          onClose={() => {
            isBgPickerOpen.value = false;
          }}
          onSelectBgId={onChangeSelectedBgId}
        />
      )}
    </div>
  );
}
