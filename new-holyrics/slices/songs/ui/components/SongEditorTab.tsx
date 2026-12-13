/**
 * @module slices/songs/ui/components/SongEditorTab
 * @description Aba de edição visual lado a lado de músicas com pré-visualização 16:9 em tempo real.
 */

import { Music, Image as ImageIcon, Save } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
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
 *
 * @param props - Propriedades do editor de música.
 * @returns Elemento JSX da aba de edição.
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
          <div>
            <label className="mb-1 block text-zinc-400">Título do Louvor</label>
            <Input
              value={title}
              onChange={event => onChangeTitle(event.target.value)}
              placeholder="Ex: Bondade de Deus"
            />
          </div>
          <div>
            <label className="mb-1 block text-zinc-400">Artista / Ministério</label>
            <Input
              value={artist}
              onChange={event => onChangeArtist(event.target.value)}
              placeholder="Ex: Isaías Saad"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-zinc-400">
            <ImageIcon className="h-3.5 w-3.5 text-zinc-400" />
            <span>Fundo Associado à Música (Opcional)</span>
          </label>
          <select
            value={selectedBgId}
            onChange={event => onChangeSelectedBgId(event.target.value)}
            className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-600"
          >
            <option value="">Nenhum (manter fundo atual do telão)</option>
            {mediaItems.map(media => (
              <option key={media.id} value={media.id}>
                [{media.type === 'VIDEO' ? 'Vídeo' : 'Imagem'}] {media.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-1 flex-col">
          <label className="mb-1 flex items-center justify-between text-zinc-400">
            <span>Letra da Música</span>
            <span className="text-[10px] text-zinc-500">Linha em branco (Enter duplo) = novo slide</span>
          </label>
          <Textarea
            rows={12}
            value={rawLyrics}
            onChange={event => onChangeLyrics(event.target.value)}
            placeholder={`Te amo, ó Deus\nTua graça nunca falha\n\nMinha vida está em Tuas mãos`}
            className="flex-1 font-mono text-xs leading-relaxed"
          />
        </div>

        <Button disabled={isSaving || !title.trim() || liveSlides.length === 0} onClick={onSave}>
          <Save className="h-3.5 w-3.5" />
          <span>{isSaving ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Salvar Música no Acervo'}</span>
        </Button>
      </div>

      <div className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="font-semibold text-zinc-300">Pré-visualização dos Slides ({liveSlides.length})</span>
          <span className="text-[10px] text-zinc-500">Proporção 16:9</span>
        </div>

        {liveSlides.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-16 text-center text-zinc-500">
            <Music className="h-7 w-7 mb-2 opacity-40" />
            <p>Digite ou cole a letra à esquerda para visualizar os slides ao vivo.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 auto-rows-max content-start gap-3 overflow-y-auto max-h-[420px] pr-1.5">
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
      </div>
    </div>
  );
}
