/**
 * @module slices/navigation/ui/components/ThemeBackgroundPicker
 * @description Seletor de camada de fundo isolado por escopo (`WORSHIP_BG` / `BIBLE_BG`) com importação, abertura de pasta, exclusão e presets escuros.
 */

import type { RefObject } from 'react';
import { Film, Image, Check, FolderOpen, Upload, Trash2 } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { ColorInput } from '@ui/components/ui/color-input';
import { FileInput } from '@ui/components/ui/file-input';
import { Label } from '@ui/components/ui/label';
import { Surface } from '@ui/components/ui/surface';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import { getMediaThumbUrl } from '@slices/media/ui/services/media-urls';
import type { ThemeBackgroundLayer } from '../../contracts/projector-contracts';

const STUDIO_COLOR_PRESETS: readonly { label: string; hex: string }[] = [
  { label: 'Preto', hex: '#09090B' },
  { label: 'Ardósia', hex: '#0F172A' },
  { label: 'Marinho', hex: '#10203A' },
  { label: 'Índigo', hex: '#1E1B4B' },
  { label: 'Floresta', hex: '#0C241E' },
  { label: 'Vinho', hex: '#2A1215' },
];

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
 * Permite selecionar fundo padrão, cor sólida, preset escuro ou mídia isolada para o Tema Global.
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
  return (
    <Surface tone="base-subtle" border="all" radius="lg" padding="md" gap="sm" className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label size="caption" tone="default" uppercase>
          {label}
        </Label>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="xs"
            variant={value.type === 'none' ? 'accent' : 'secondary'}
            onClick={() => onChange({ type: 'none', source: '', muted: true, loop: false })}
          >
            {allowNoneLabel}
          </Button>
          <div className="flex items-center gap-1.5">
            <Label size="2xs" tone="muted">
              Cor
            </Label>
            <ColorInput
              size="sm"
              aria-label="Cor sólida de fundo"
              value={value.type === 'color' && value.source ? value.source : '#0F172A'}
              onChange={event => onChange({ type: 'color', source: event.target.value, muted: true, loop: false })}
            />
          </div>
          <Button size="icon-xs" variant="secondary" onClick={onOpenFolder} title="Abrir pasta de fundos no SO">
            <FolderOpen className="h-3 w-3" strokeWidth={1.75} />
          </Button>
          <Button
            size="xs"
            variant="secondary"
            disabled={isUploading}
            onClick={() => uploadInputRef.current?.click()}
            title="Importar imagem ou vídeo de fundo para esta biblioteca"
          >
            <Upload className="h-3 w-3" strokeWidth={1.75} />
            <span>{isUploading ? 'Enviando...' : 'Importar Fundo'}</span>
          </Button>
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

      <div className="flex flex-wrap items-center gap-1">
        <span className="mr-1 text-2xs text-subtle-foreground">Presets:</span>
        {STUDIO_COLOR_PRESETS.map(preset => {
          const isSelected = value.type === 'color' && value.source.toUpperCase() === preset.hex.toUpperCase();
          return (
            <Button
              key={preset.hex}
              size="xs"
              variant={isSelected ? 'accent' : 'ghost'}
              onClick={() => onChange({ type: 'color', source: preset.hex, muted: true, loop: false })}
            >
              {preset.label}
            </Button>
          );
        })}
      </div>

      {mediaItems.length === 0 ? (
        <p className="py-2 text-caption italic text-subtle-foreground">
          Nenhum fundo importado nesta biblioteca. Use &quot;Importar Fundo&quot; ou copie uma imagem da aba lateral.
        </p>
      ) : (
        <div className="grid max-h-56 grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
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
                      <Film className="h-5 w-5 text-muted-foreground" />
                    )}
                    <Surface
                      tone="canvas-subtle"
                      radius="md"
                      padding="xs"
                      className="pointer-events-none absolute top-1.5 left-1.5 z-10 flex items-center justify-center"
                      aria-hidden="true"
                    >
                      {item.type === 'VIDEO' ? (
                        <Film className="h-3 w-3 text-foreground" />
                      ) : (
                        <Image className="h-3 w-3 text-foreground" />
                      )}
                    </Surface>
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
      )}
    </Surface>
  );
}
