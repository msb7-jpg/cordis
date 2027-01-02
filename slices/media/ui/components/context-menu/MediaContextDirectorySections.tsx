/**
 * @module slices/media/ui/components/MediaContextDirectorySections
 * @description Seções de ações de espaço vazio (canvas) e pasta do menu de contexto de mídias.
 */

import { FolderPlus, FolderOpen, Upload, RefreshCw, Trash2, Pencil, Layers } from '@ui/components/ui/icons';
import { ContextMenuItem } from '@ui/components/ui/context-menu';

/** Propriedades da seção de ações no espaço vazio (canvas) do menu de contexto. */
interface MediaContextCanvasSectionProps {
  currentFolder: string;
  onClose: () => void;
  onCreateFolder: () => void;
  onOpenLocalFolder: (folder?: string) => void;
  onImportFiles: () => void;
  onRescan: () => void;
  onRerenderAll?: () => void;
}

/**
 * Renderiza ações de diretório para clique com botão direito no espaço vazio da grade.
 */
export function MediaContextCanvasSection({
  currentFolder,
  onClose,
  onCreateFolder,
  onOpenLocalFolder,
  onImportFiles,
  onRescan,
  onRerenderAll,
}: MediaContextCanvasSectionProps) {
  return (
    <>
      <ContextMenuItem
        icon={<FolderPlus className="h-3.5 w-3.5 text-muted-foreground" />}
        onClick={() => {
          onClose();
          onCreateFolder();
        }}
      >
        Nova Pasta (+ Pasta)
      </ContextMenuItem>
      <ContextMenuItem
        icon={<FolderOpen className="h-3.5 w-3.5 text-muted-foreground" />}
        onClick={() => {
          onClose();
          onOpenLocalFolder(currentFolder || undefined);
        }}
      >
        Abrir Pasta Local
      </ContextMenuItem>
      <ContextMenuItem
        icon={<Upload className="h-3.5 w-3.5 text-muted-foreground" />}
        onClick={() => {
          onClose();
          onImportFiles();
        }}
      >
        Importar Arquivos
      </ContextMenuItem>
      <ContextMenuItem
        icon={<RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />}
        onClick={() => {
          onClose();
          onRescan();
        }}
      >
        Reescanear Diretório
      </ContextMenuItem>
      {onRerenderAll && (
        <ContextMenuItem
          icon={<Layers className="h-3.5 w-3.5 text-muted-foreground" />}
          onClick={() => {
            onClose();
            onRerenderAll();
          }}
        >
          Reprocessar Tudo
        </ContextMenuItem>
      )}
    </>
  );
}

/** Propriedades da seção de ações de pasta no menu de contexto. */
interface MediaContextFolderSectionProps {
  folderPath: string;
  onClose: () => void;
  onOpenLocalFolder: (folder?: string) => void;
  onRenameFolder?: (folderPath: string) => void;
  onDeleteFolder?: (folderPath: string) => void;
}

/**
 * Renderiza ações contextuais para uma subpasta (abrir no SO, renomear, excluir).
 */
export function MediaContextFolderSection({
  folderPath,
  onClose,
  onOpenLocalFolder,
  onRenameFolder,
  onDeleteFolder,
}: MediaContextFolderSectionProps) {
  return (
    <>
      <ContextMenuItem
        icon={<FolderOpen className="h-3.5 w-3.5 text-muted-foreground" />}
        onClick={() => {
          onClose();
          onOpenLocalFolder(folderPath);
        }}
      >
        Abrir Pasta Local
      </ContextMenuItem>
      {onRenameFolder && (
        <ContextMenuItem
          icon={<Pencil className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />}
          onClick={() => {
            onClose();
            onRenameFolder(folderPath);
          }}
        >
          Renomear Pasta
        </ContextMenuItem>
      )}
      {onDeleteFolder && (
        <ContextMenuItem
          destructive
          icon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
          onClick={() => {
            onClose();
            onDeleteFolder(folderPath);
          }}
        >
          Excluir Pasta
        </ContextMenuItem>
      )}
    </>
  );
}
