/**
 * @module slices/navigation/ui/components/ThemeBackgroundPicker
 * @description Seletor de camada de fundo (nenhum, cor sólida ou mídia visual) para o Tema Global.
 */

import { Film, Check } from 'lucide-react';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { ColorInput } from '@ui/components/ui/color-input';
import { Label } from '@ui/components/ui/label';
import { Surface } from '@ui/components/ui/surface';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import type { ThemeBackgroundLayer } from '../../contracts/projector-contracts';

/**
 * Propriedades do seletor de camada de fundo do Tema Global.
 */
interface ThemeBackgroundPickerProps {
  label: string;
  value: ThemeBackgroundLayer;
  mediaItems: MediaItem[];
  allowNoneLabel: string;
  onChange: (nextLayer: ThemeBackgroundLayer) => void;
}

/**
 * Permite selecionar fundo padrão, cor sólida ou mídia visual da biblioteca para o Tema Global.
 */
export function ThemeBackgroundPicker({
  label,
  value,
  mediaItems,
  allowNoneLabel,
  onChange,
}: ThemeBackgroundPickerProps) {
  return (
    <Surface tone="base-subtle" border="all" radius="lg" padding="md" gap="sm" className="flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <Label size="caption" tone="default" uppercase>
          {label}
        </Label>
        <div className="flex items-center gap-1.5">
          <Button
            size="xs"
            variant={value.type === 'none' ? 'accent' : 'secondary'}
            onClick={() => onChange({ type: 'none', source: '', muted: true, loop: false })}
          >
            {allowNoneLabel}
          </Button>
          <div className="flex items-center gap-1.5">
            <Label size="2xs" tone="muted">
              Cor Sólida
            </Label>
            <ColorInput
              size="sm"
              aria-label="Cor sólida de fundo"
              value={value.type === 'color' && value.source ? value.source : '#0F172A'}
              onChange={event =>
                onChange({
                  type: 'color',
                  source: event.target.value,
                  muted: true,
                  loop: false,
                })
              }
            />
          </div>
        </div>
      </div>

      {mediaItems.length === 0 ? (
        <p className="py-2 text-caption italic text-subtle-foreground">
          Importe imagens ou vídeos nas abas laterais para selecioná-los aqui.
        </p>
      ) : (
        <div className="grid max-h-36 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
          {mediaItems.map(item => {
            const streamUrl = `/api/media/stream/${encodeURIComponent(item.id)}`;
            const isSelected = value.source === streamUrl && value.type !== 'none';
            return (
              <Card
                key={item.id}
                variant={isSelected ? 'selected' : 'default'}
                padding="none"
                interactive
                onClick={() =>
                  onChange({
                    type: item.type === 'VIDEO' ? 'video' : 'image',
                    source: streamUrl,
                    loop: item.type === 'VIDEO',
                    muted: true,
                  })
                }
                className="relative flex flex-col overflow-hidden text-left"
              >
                <Surface
                  tone="canvas"
                  overflow="hidden"
                  className="relative flex h-12 w-full items-center justify-center"
                >
                  {item.type === 'IMAGE' ? (
                    <img
                      src={`/api/media/thumb/${encodeURIComponent(item.id)}`}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Film className="h-4 w-4 text-muted-foreground" />
                  )}
                  <Badge variant="default" size="xs" className="absolute top-1 left-1">
                    {item.type === 'VIDEO' ? 'VÍDEO' : 'IMG'}
                  </Badge>
                  {isSelected && (
                    <Surface tone="accent-solid" radius="full" padding="2xs" className="absolute right-1 bottom-1">
                      <Check className="h-2.5 w-2.5" />
                    </Surface>
                  )}
                </Surface>
                <span className="truncate px-1.5 py-1 text-2xs text-foreground-soft">{item.name}</span>
              </Card>
            );
          })}
        </div>
      )}
    </Surface>
  );
}
