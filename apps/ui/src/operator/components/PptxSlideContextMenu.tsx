/**
 * @module ui/operator/components/PptxSlideContextMenu
 * @description Menu de contexto de slide PPTX/PDF no Workspace central com projeção direta e definição como papel de parede.
 */

import { displayService } from '@slices/navigation/ui/services/display-service';
import { ContextMenu, ContextMenuItem, ContextMenuLabel, ContextMenuSeparator } from '@ui/components/ui/context-menu';
import { Image as ImageIcon, Tv } from '@ui/components/ui/icons';
import { toast } from '@ui/components/ui/sonner';

/**
 * Propriedades do menu de contexto de um slide PPTX/PDF no Workspace.
 */
interface PptxSlideContextMenuProps {
  posX: number;
  posY: number;
  slideIndex: number;
  deckTitle: string;
  imageUrl?: string;
  onProject: () => void;
  onClose: () => void;
}

function computeSafePosition(posX: number, posY: number) {
  if (typeof window === 'undefined') return { left: posX, top: posY };
  return {
    left: Math.min(posX, Math.max(8, window.innerWidth - 260)),
    top: Math.min(posY, Math.max(8, window.innerHeight - 160)),
  };
}

function applySlideAsWallpaper(imageUrl: string, slideNumberLabel: string, deckTitle: string) {
  const nextWallpaper = {
    type: 'image' as const,
    source: imageUrl,
    loop: false,
    muted: true,
  };
  void displayService
    .getGlobalTheme()
    .then(currentTheme => displayService.saveGlobalTheme({ ...currentTheme, wallpaper: nextWallpaper }))
    .then(() => {
      toast.success(`Slide ${slideNumberLabel} de "${deckTitle}" definido como papel de parede.`);
    })
    .catch(error => {
      const message = error instanceof Error ? error.message : 'Erro desconhecido';
      toast.error(`Falha ao definir papel de parede: ${message}`);
    });
}

/**
 * Menu de contexto flutuante para ações rápidas em slides PPTX/PDF no Workspace.
 */
export function PptxSlideContextMenu({
  posX,
  posY,
  slideIndex,
  deckTitle,
  imageUrl,
  onProject,
  onClose,
}: PptxSlideContextMenuProps) {
  const position = computeSafePosition(posX, posY);
  const slideNumberLabel = String(slideIndex + 1).padStart(2, '0');

  return (
    <ContextMenu testId="pptx-slide-context-menu" width="lg" left={position.left} top={position.top} onClose={onClose}>
      <ContextMenuLabel>{`Slide ${slideNumberLabel}`}</ContextMenuLabel>
      <ContextMenuSeparator />
      <ContextMenuItem
        icon={<Tv className="h-3.5 w-3.5 text-live-foreground" strokeWidth={1.75} />}
        onClick={() => {
          onClose();
          onProject();
        }}
      >
        Projetar Slide
      </ContextMenuItem>
      {imageUrl && (
        <ContextMenuItem
          icon={<ImageIcon className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />}
          onClick={() => {
            onClose();
            applySlideAsWallpaper(imageUrl, slideNumberLabel, deckTitle);
          }}
        >
          Definir como Papel de Parede
        </ContextMenuItem>
      )}
    </ContextMenu>
  );
}
