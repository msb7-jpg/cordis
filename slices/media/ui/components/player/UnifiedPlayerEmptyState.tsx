/**
 * @module slices/media/ui/components/UnifiedPlayerEmptyState
 * @description Estado vazio discreto com waveform apagada para o player de áudio quando nenhuma faixa está carregada.
 */

import { Music } from '@ui/components/ui/icons';
import { Surface } from '@ui/components/ui/surface';

const WAVEFORM_HEIGHT_CLASSES = [
  'h-1.5',
  'h-3',
  'h-2',
  'h-4',
  'h-2.5',
  'h-5',
  'h-3',
  'h-4',
  'h-2',
  'h-3.5',
  'h-2',
  'h-4',
  'h-3',
  'h-1.5',
  'h-3.5',
  'h-2.5',
  'h-4.5',
  'h-2',
  'h-3',
  'h-1.5',
] as const;

/**
 * Exibe uma waveform sutil e texto informativo quando não há áudio nem vídeo ativo no player.
 */
export function UnifiedPlayerEmptyState() {
  return (
    <Surface
      tone="transparent"
      border="dashed"
      radius="md"
      padding="x-sm"
      gap="md"
      data-testid="unified-player-empty-state"
      className="flex items-center"
    >
      <Music className="h-3.5 w-3.5 shrink-0 text-subtle-foreground" />
      <div aria-hidden="true" className="flex h-5 flex-1 items-center justify-between gap-0.5 opacity-45">
        {WAVEFORM_HEIGHT_CLASSES.map((heightClass, index) => (
          <div key={index} className={`w-0.5 ${heightClass}`}>
            <Surface tone="hover-muted" radius="full" className="h-full w-full" />
          </div>
        ))}
      </div>
      <span className="shrink-0 text-2xs text-subtle-foreground">Sem faixa</span>
    </Surface>
  );
}
