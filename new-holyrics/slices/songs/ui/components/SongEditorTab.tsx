/**
 * @module slices/songs/ui/components/SongEditorTab
 * @description Aba de edição visual lado a lado de músicas com pré-visualização 16:9 em tempo real.
 */

import { Music, Save } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Input } from '@ui/components/ui/input';
import { Field, Label } from '@ui/components/ui/label';
import { Select } from '@ui/components/ui/select';
import { Surface } from '@ui/components/ui/surface';
import { Textarea } from '@ui/components/ui/textarea';
import { SlidePreviewCard } from '@slices/navigation/ui/components/SlidePreviewCard';
import type { MediaItem } from '@slices/media/contracts/media-contracts';

/**
 * Propriedades da aba de edição visual de músicas.
 */
interface SongEditorTabProps {
  title: string;
  artist: string;
  rawLyrics: string;
  selectedBgId: string;
  mediaItems: MediaItem[];
  liveSlides: string[][];
  selectedMediaBg: MediaItem | null;
  isSaving: boolean;
  isEditing: boolean;
  onChangeTitle: (value: string) => void;
  onChangeArtist: (value: string) => void;
  onChangeLyrics: (value: string) => void;
  onChangeSelectedBgId: (value: string) => void;
  onSave: () => void;
}

/**
 * Editor de letra e metadados com grade de pré-visualização de slides 16:9.
 */
export function SongEditorTab({
  title,
  artist,
  rawLyrics,
  selectedBgId,
  mediaItems,
  liveSlides,
  selectedMediaBg,
  isSaving,
  isEditing,
  onChangeTitle,
  onChangeArtist,
  onChangeLyrics,
  onChangeSelectedBgId,
  onSave,
}: SongEditorTabProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2">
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
          <Select value={selectedBgId} onChange={event => onChangeSelectedBgId(event.target.value)}>
            <option value="">Nenhum (manter fundo atual do telão)</option>
            {mediaItems.map(media => (
              <option key={media.id} value={media.id}>
                [{media.type === 'VIDEO' ? 'Vídeo' : 'Imagem'}] {media.name}
              </option>
            ))}
          </Select>
        </Field>

        <div className="flex flex-1 flex-col gap-1">
          <div className="flex items-center justify-between">
            <Label size="xs" tone="muted">
              Letra da Música
            </Label>
            <span className="text-2xs text-subtle-foreground">Linha em branco (Enter duplo) = novo slide</span>
          </div>
          <Textarea
            rows={12}
            value={rawLyrics}
            onChange={event => onChangeLyrics(event.target.value)}
            placeholder={`Te amo, ó Deus\nTua graça nunca falha\n\nMinha vida está em Tuas mãos`}
            className="flex-1"
          />
        </div>

        <Button disabled={isSaving || !title.trim() || liveSlides.length === 0} onClick={onSave}>
          <Save className="h-3.5 w-3.5" />
          <span>{isSaving ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Salvar Música no Acervo'}</span>
        </Button>
      </div>

      <Surface tone="canvas-subtle" border="all" radius="xl" padding="sm" className="flex flex-col">
        <div className="mb-2.5 flex items-center justify-between">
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
          <div className="grid max-h-96 auto-rows-max grid-cols-2 content-start gap-3 overflow-y-auto pr-1.5">
            {liveSlides.map((lines, idx) => (
              <SlidePreviewCard
                key={idx}
                slideNumber={idx + 1}
                lines={lines}
                backgroundThumbUrl={
                  selectedMediaBg && selectedMediaBg.type !== 'AUDIO'
                    ? `/api/media/thumb/${encodeURIComponent(selectedMediaBg.id)}`
                    : undefined
                }
              />
            ))}
          </div>
        )}
      </Surface>
    </div>
  );
}
