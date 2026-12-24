/**
 * @module slices/navigation/ui/components/TopBarEventMenu
 * @description Menu suspenso e editor inline do título e ações de roteiro do culto atual.
 */

import { Check, ChevronDown, Download, FilePlus2, Pencil, Upload } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { ContextMenuItem, ContextMenuSeparator } from '@ui/components/ui/context-menu';
import { FileInput } from '@ui/components/ui/file-input';
import { Input } from '@ui/components/ui/input';
import { PopoverMenu } from '@ui/components/ui/popover-menu';
import { useTopBarEventMenu } from '../hooks/useTopBarMenus';
import type { OperatorTopBarEventOptions } from '../types/topbar-types';

const ENTER_KEY = 'Enter' as const;
const ESCAPE_KEY = 'Escape' as const;

/**
 * Propriedades do menu e editor de título do culto na barra superior.
 */
interface TopBarEventMenuProps {
  event: OperatorTopBarEventOptions;
}

/**
 * Renderiza o seletor/editor do nome do culto e as ações de exportação, importação e novo roteiro.
 */
export function TopBarEventMenu({ event }: TopBarEventMenuProps) {
  const {
    isEditingTitle,
    draftTitle,
    isMenuOpen,
    menuRef,
    importInputRef,
    setDraftTitle,
    startEditingTitle,
    cancelEditingTitle,
    commitTitle,
    toggleMenu,
    closeMenu,
  } = useTopBarEventMenu(event);
  const eventTitle = event.eventTitle ?? 'Culto de Celebração';

  if (isEditingTitle) {
    return (
      <Input
        size="sm"
        value={draftTitle}
        autoFocus
        onChange={changeEvent => setDraftTitle(changeEvent.target.value)}
        onBlur={commitTitle}
        onKeyDown={keyEvent => {
          if (keyEvent.key === ENTER_KEY) commitTitle();
          if (keyEvent.key === ESCAPE_KEY) cancelEditingTitle();
        }}
        className="w-48"
      />
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <Button
        variant="ghost"
        size="sm"
        onClick={toggleMenu}
        title="Gerenciar roteiro do culto atual (Renomear, Exportar, Importar, Novo)"
        className="max-w-60"
      >
        <span className="truncate font-semibold text-foreground">{eventTitle}</span>
        <span className="shrink-0 text-subtle-foreground" title="Roteiro salvo automaticamente">
          <Check className="h-3 w-3" />
        </span>
        <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" />
      </Button>

      <FileInput
        ref={importInputRef}
        accept=".json,application/json"
        onChange={fileEvent => {
          const file = fileEvent.target.files?.[0];
          if (file) {
            event.onImportLiturgy?.(file);
          }
          fileEvent.target.value = '';
        }}
      />

      {isMenuOpen && (
        <PopoverMenu align="left" width="md">
          <ContextMenuItem
            icon={<Pencil className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />}
            onClick={startEditingTitle}
          >
            Renomear Culto
          </ContextMenuItem>
          <ContextMenuItem
            icon={<Download className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />}
            onClick={() => {
              closeMenu();
              event.onExportLiturgy?.();
            }}
          >
            Exportar Roteiro (.json)
          </ContextMenuItem>
          <ContextMenuItem
            icon={<Upload className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />}
            onClick={() => {
              closeMenu();
              importInputRef.current?.click();
            }}
          >
            Importar Roteiro (.json)
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem
            destructive
            icon={<FilePlus2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
            onClick={() => {
              closeMenu();
              event.onNewLiturgy?.();
            }}
          >
            Novo Culto (Limpar Roteiro)
          </ContextMenuItem>
        </PopoverMenu>
      )}
    </div>
  );
}
