/**
 * @module slices/navigation/ui/components/ThemeBackgroundPicker
 * @description Seletor padronizado de camada de fundo por escopo (`WORSHIP_BG` / `BIBLE_BG`) com grade 16:9, cor sólida de reserva, abertura de pasta e importação.
 */

import type { RefObject } from 'react';
import { Check, FolderOpen, Upload, Trash2 } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import { Card } from '@ui/components/ui/card';
import { ColorInput } from '@ui/components/ui/color-input';
import { FileInput } from '@ui/components/ui/file-input';
import { Label } from '@ui/components/ui/label';
import { Surface } from '@ui/components/ui/surface';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import { MediaVideoThumb } from '@slices/media/ui/components/preview/MediaVideoThumb';
import { getMediaThumbUrl } from '@slices/media/ui/services/media-urls';
import type { ThemeBackgroundLayer } from '../../../contracts/projector-contracts';

/** Propriedades do seletor de camada de fundo do Tema Global. */
interface ThemeBackgroundPickerProps {
  label: string;
  value: ThemeBackgroundLayer;
  mediaItems: MediaItem[];
  allowNoneLabel: string;
  uploadInputRef: RefObject<HTMLInputElement | null>;
  isUploading?: boolean;
  onChange: (nextLayer: ThemeBackgroundLayer) => void;
  onUploadFiles: (files: FileList | null) => void;
  onDeleteItem: (itemId: string) => void;
  onOpenFolder: () => void;
}

/**
 * Permite selecionar fundo padrão, cor sólida ou mídia isolada (imagem/vídeo com miniatura) para o Tema Global.
 */
export function ThemeBackgroundPicker({
  label,
  value,
  mediaItems,
  allowNoneLabel,
  uploadInputRef,
  isUploading = false,
  onChange,
  onUploadFiles,
  onDeleteItem,
  onOpenFolder,
}: ThemeBackgroundPickerProps) {
  const isNoneSelected = value.type === 'none';

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label size="caption" tone="muted" uppercase>
          {label}
        </Label>
        <div className="flex flex-wrap items-center gap-1.5">
          <ColorInput
            size="sm"
            aria-label="Cor sólida de fundo"
            title="Cor sólida de fundo"
            value={value.type === 'color' && value.source ? value.source : '#0F172A'}
            onChange={event => onChange({ type: 'color', source: event.target.value, muted: true, loop: false })}
          />
          <Button size="icon-xs" variant="ghost" onClick={onOpenFolder} title="Abrir pasta de fundos no SO">
            <FolderOpen className="h-3.5 w-3.5" />
          </Button>
          <StatefulButton
            size="xs"
            variant="ghost"
            status={isUploading ? 'pending' : 'idle'}
            pendingLabel="Enviando..."
            onClick={() => uploadInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importar</span>
          </StatefulButton>
          <FileInput
            ref={uploadInputRef}
            accept="image/*,video/*"
            multiple
            onChange={event => {
              onUploadFiles(event.target.files);
              event.target.value = '';
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <Card
          variant={isNoneSelected ? 'selected' : 'default'}
          padding="none"
          className="group relative overflow-hidden text-left"
        >
          <Button
            variant="unstyled"
            size="fill"
            onClick={() => onChange({ type: 'none', source: '', muted: true, loop: false })}
            className="block w-full overflow-hidden text-left"
          >
            <Surface
              tone="canvas"
              overflow="hidden"
              className="relative flex aspect-video w-full items-center justify-center"
            >
              <span className="px-2 text-center text-2xs font-medium text-muted-foreground">{allowNoneLabel}</span>
              {isNoneSelected && (
                <Surface tone="accent-solid" radius="full" padding="2xs" className="absolute right-1.5 bottom-1.5 z-20">
                  <Check className="h-2.5 w-2.5" />
                </Surface>
              )}
            </Surface>
          </Button>
        </Card>

        {mediaItems.map(item => {
          const streamUrl = `/api/media/stream/${encodeURIComponent(item.id)}`;
          const isSelected = value.source === streamUrl && value.type !== 'none';
          return (
            <Card
              key={item.id}
              variant={isSelected ? 'selected' : 'default'}
              padding="none"
              className="group relative overflow-hidden text-left"
            >
              <Button
                variant="unstyled"
                size="fill"
                onClick={() =>
                  onChange({
                    type: item.type === 'VIDEO' ? 'video' : 'image',
                    source: streamUrl,
                    loop: item.type === 'VIDEO',
                    muted: true,
                  })
                }
                className="block w-full overflow-hidden text-left"
              >
                <Surface
                  tone="canvas"
                  overflow="hidden"
                  className="relative flex aspect-video w-full items-center justify-center"
                >
                  {item.type === 'IMAGE' ? (
                    <img src={getMediaThumbUrl(item.id)} alt={item.name} className="h-full w-full object-cover" />
                  ) : (
                    <MediaVideoThumb mediaId={item.id} alt={item.name} />
                  )}
                  {isSelected && (
                    <Surface
                      tone="accent-solid"
                      radius="full"
                      padding="2xs"
                      className="absolute right-1.5 bottom-7 z-20"
                    >
                      <Check className="h-2.5 w-2.5" />
                    </Surface>
                  )}
                  <Surface
                    tone="canvas-subtle"
                    padding="px-xs"
                    className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-6 items-center"
                  >
                    <span className="block truncate text-2xs font-medium text-foreground-strong">{item.name}</span>
                  </Surface>
                </Surface>
              </Button>
              <Button
                variant="destructive"
                size="icon-xs"
                reveal="hover"
                aria-label={`Remover fundo ${item.name}`}
                title="Remover desta biblioteca de fundos"
                onClick={() => onDeleteItem(item.id)}
                className="absolute top-1.5 right-1.5 z-20"
              >
                <Trash2 className="h-2.5 w-2.5" />
              </Button>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
