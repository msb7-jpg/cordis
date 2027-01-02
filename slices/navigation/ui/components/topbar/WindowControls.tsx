/**
 * @module slices/navigation/ui/components/WindowControls
 * @description Botões nativos customizados de minimizar, maximizar/restaurar e fechar para a barra superior no desktop Tauri.
 */

import { Copy, Minus, Square, X } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Separator } from '@ui/components/ui/separator';
import { useWindowControls } from '../../hooks/useWindowControls';

/**
 * Renderiza os controles de janela no canto direito da barra superior apenas no runtime Tauri.
 */
export function WindowControls() {
  const controls = useWindowControls();

  if (!controls.isTauri) {
    return null;
  }

  return (
    <div className="flex shrink-0 items-center gap-0.5 pl-1">
      <Separator orientation="vertical" className="mr-1.5 h-4" />
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Minimizar janela"
        title="Minimizar"
        onClick={controls.minimize}
      >
        <Minus className="h-3.5 w-3.5" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={controls.isMaximized ? 'Restaurar janela' : 'Maximizar janela'}
        title={controls.isMaximized ? 'Restaurar' : 'Maximizar'}
        onClick={controls.toggleMaximize}
      >
        {controls.isMaximized ? <Copy className="h-3 w-3" /> : <Square className="h-3 w-3" />}
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="Fechar janela" title="Fechar" onClick={controls.close}>
        <X className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
