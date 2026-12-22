/**
 * @module slices/navigation/ui/components/TopBarEventMenu
 * @description Menu suspenso e editor inline do título e ações de roteiro do culto atual.
 */

import type { RefObject } from 'react';
import { Check, ChevronDown, Pencil, Download, Upload, FilePlus2 } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { ContextMenuItem, ContextMenuSeparator } from '@ui/components/ui/context-menu';
import { FileInput } from '@ui/components/ui/file-input';
import { Input } from '@ui/components/ui/input';
import { PopoverMenu } from '@ui/components/ui/popover-menu';

const ENTER_KEY = 'Enter' as const;
const ESCAPE_KEY = 'Escape' as const;

/**
 * Propriedades do menu e editor de título do culto na barra superior.
 */
interface TopBarEventMenuProps {
  eventTitle: string;
  isEditingTitle: boolean;
  draftTitle: string;
  isMenuOpen: boolean;
  menuRef: RefObject<HTMLDivElement | null>;
  importInputRef: RefObject<HTMLInputElement | null>;
  onDraftTitleChange: (value: string) => void;
  onStartEditingTitle: () => void;
  onCancelEditingTitle: () => void;
  onCommitTitle: () => void;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onExportLiturgy?: () => void;
  onImportLiturgy?: (file: File) => void;
  onNewLiturgy?: () => void;
}

/**
 * Renderiza o seletor/editor do nome do culto e as ações de exportação, importação e novo roteiro.
 */
export function TopBarEventMenu({
  eventTitle,
  isEditingTitle,
  draftTitle,
  isMenuOpen,
  menuRef,
  importInputRef,
  onDraftTitleChange,
  onStartEditingTitle,
  onCancelEditingTitle,
  onCommitTitle,
  onToggleMenu,
  onCloseMenu,
  onExportLiturgy,
  onImportLiturgy,
  onNewLiturgy,
}: TopBarEventMenuProps) {
  if (isEditingTitle) {
    return (
      <Input
        size="sm"
        value={draftTitle}
        autoFocus
        onChange={event => onDraftTitleChange(event.target.value)}
        onBlur={onCommitTitle}
        onKeyDown={event => {
          if (event.key === ENTER_KEY) onCommitTitle();
          if (event.key === ESCAPE_KEY) onCancelEditingTitle();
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
        onClick={onToggleMenu}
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
        onChange={event => {
          const file = event.target.files?.[0];
          if (file) {
            onImportLiturgy?.(file);
          }
          event.target.value = '';
        }}
      />

      {isMenuOpen && (
        <PopoverMenu align="left" width="md">
          <ContextMenuItem
            icon={<Pencil className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />}
            onClick={onStartEditingTitle}
          >
            Renomear Culto
          </ContextMenuItem>
          <ContextMenuItem
            icon={<Download className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />}
            onClick={() => {
              onCloseMenu();
              onExportLiturgy?.();
            }}
          >
            Exportar Roteiro (.json)
          </ContextMenuItem>
          <ContextMenuItem
            icon={<Upload className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />}
            onClick={() => {
              onCloseMenu();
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
              onCloseMenu();
              onNewLiturgy?.();
            }}
          >
            Novo Culto (Limpar Roteiro)
          </ContextMenuItem>
        </PopoverMenu>
      )}
    </div>
  );
}
