/**
 * @module slices/songs/ui/components/SongEditorTab
 * @description Aba de edição visual lado a lado de músicas com pré-visualização 16:9 em tempo real.
 */

import { Music, Save } from '@ui/components/ui/icons';
import { EmptyState } from '@ui/components/ui/empty-state';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import { Input } from '@ui/components/ui/input';
import { Field, Label } from '@ui/components/ui/label';
import { Surface } from '@ui/components/ui/surface';
import { Textarea } from '@ui/components/ui/textarea';
import { SlidePreviewCard } from '@slices/navigation/ui/components/SlidePreviewCard';
import { getMediaThumbUrl } from '@slices/media/ui/services/media-urls';
import type { SongEditorFormActions, SongEditorFormData } from '../types/song-editor-types';
import { SongBackgroundCarousel } from './SongBackgroundCarousel';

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
export function SongEditorTab({ data, actions, isSaving }: SongEditorTabProps) {
  const {
    title,
    artist,
    rawLyrics,
    selectedBgId,
    defaultThemeBgId,
    mediaItems,
    liveSlides,
    selectedMediaBg,
    isEditing,
  } = data;
  const { onChangeTitle, onChangeArtist, onChangeLyrics, onChangeSelectedBgId, onSave } = actions;
  const previewBgId = selectedMediaBg && selectedMediaBg.type !== 'AUDIO' ? selectedMediaBg.id : defaultThemeBgId;
  return (
    <div className="grid h-full min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="flex min-h-0 flex-col gap-3">
        <div className="grid shrink-0 grid-cols-2 gap-2">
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
          label="Fundo Associado à Música (Opcional)"
          hint={mediaItems.length === 0 ? 'Adicione fundos em Tema → Fundo Padrão Global (Louvor).' : undefined}
        >
          <SongBackgroundCarousel
            mediaItems={mediaItems}
            selectedBgId={selectedBgId}
            defaultThemeBgId={defaultThemeBgId}
            onSelectBgId={onChangeSelectedBgId}
          />
        </Field>

        <div className="flex min-h-0 flex-1 flex-col gap-1">
          <div className="flex shrink-0 items-center justify-between">
            <Label size="xs" tone="muted">
              Letra da Música
            </Label>
            <span className="text-2xs text-subtle-foreground">Linha em branco (Enter duplo) = novo slide</span>
          </div>
          <Textarea
            value={rawLyrics}
            onChange={event => onChangeLyrics(event.target.value)}
            placeholder={`Te amo, ó Deus\nTua graça nunca falha\n\nMinha vida está em Tuas mãos`}
            className="min-h-0 flex-1 resize-none"
          />
        </div>

        <StatefulButton
          className="shrink-0"
          status={isSaving ? 'pending' : 'idle'}
          pendingLabel="Salvando..."
          disabled={!title.trim() || liveSlides.length === 0}
          onClick={onSave}
        >
          <Save className="h-3.5 w-3.5" />
          <span>{isEditing ? 'Salvar Alterações' : 'Salvar Música no Acervo'}</span>
        </StatefulButton>
      </div>

      <Surface tone="canvas-subtle" border="all" radius="xl" padding="sm" className="flex h-full min-h-0 flex-col">
        <div className="mb-2.5 flex shrink-0 items-center justify-between">
          <span className="font-semibold text-foreground-soft">Pré-visualização dos Slides ({liveSlides.length})</span>
          <span className="text-2xs text-subtle-foreground">Proporção 16:9</span>
        </div>

        {liveSlides.length === 0 ? (
          <EmptyState
            size="lg"
            icon={<Music className="h-7 w-7 opacity-40" />}
            title="Digite ou cole a letra à esquerda para visualizar os slides ao vivo."
            className="flex-1"
          />
        ) : (
          <div className="grid min-h-0 flex-1 auto-rows-max grid-cols-2 content-start gap-3 overflow-y-auto pr-1.5">
            {liveSlides.map((lines, idx) => (
              <SlidePreviewCard
                key={idx}
                slideNumber={idx + 1}
                lines={lines}
                backgroundThumbUrl={previewBgId ? getMediaThumbUrl(previewBgId) : undefined}
              />
            ))}
          </div>
        )}
      </Surface>
    </div>
  );
}
