/**
 * @module @slices/media/ui/components/MediaContextMenu
 * @description Menu de contexto rico compartilhado para espaço vazio, pastas, itens unitários e seleção em lote (FEAT-006, FEAT-007).
 */

import {
  FolderPlus,
  FolderOpen,
  Upload,
  RefreshCw,
  FolderInput,
  Trash2,
  Presentation,
  Image as ImageIcon,
  Headphones,
  Eye,
  Pencil,
  ExternalLink,
  Plus,
} from 'lucide-react'

export type MediaContextMenuMode = 'canvas' | 'batch' | 'item' | 'folder'

export interface MediaContextMenuProps {
  mode: MediaContextMenuMode
  posX: number
  posY: number
  currentFolder: string
  availableFolders: string[]
  selectedCount?: number
  folderPath?: string
  itemLabel?: string
  isAudioItem?: boolean
  primaryActionLabel?: string
  onClose: () => void
  onCreateFolder: () => void
  onOpenLocalFolder: (folder?: string) => void
  onImportFiles: () => void
  onRescan: () => void
  onMoveBatch?: (targetFolder: string) => void
  onDeleteBatch?: () => void
  onProjectFullscreen?: () => void
  onPrimaryAction?: () => void
  onPreviewItem?: () => void
  onAddToLiturgy?: () => void
  onRevealFile?: () => void
  onRenameItem?: () => void
  onDeleteItem?: () => void
  onRenameFolder?: (folderPath: string) => void
  onDeleteFolder?: (folderPath: string) => void
}

/**
 * Menu de contexto flutuante para operações em grade/lista de mídias e arquivos.
 *
 * @param props - Propriedades do menu e manipuladores contextuais.
 * @returns Elemento JSX posicionado no cursor com clamping de viewport.
 */
export function MediaContextMenu({
  mode,
  posX,
  posY,
  currentFolder,
  availableFolders,
  selectedCount = 0,
  folderPath = '',
  itemLabel,
  isAudioItem = false,
  primaryActionLabel,
  onClose,
  onCreateFolder,
  onOpenLocalFolder,
  onImportFiles,
  onRescan,
  onMoveBatch,
  onDeleteBatch,
  onProjectFullscreen,
  onPrimaryAction,
  onPreviewItem,
  onAddToLiturgy,
  onRevealFile,
  onRenameItem,
  onDeleteItem,
  onRenameFolder,
  onDeleteFolder,
}: MediaContextMenuProps) {
  const safeLeft =
    typeof window !== 'undefined' ? Math.min(posX, Math.max(8, window.innerWidth - 260)) : posX
  const safeTop =
    typeof window !== 'undefined' ? Math.min(posY, Math.max(8, window.innerHeight - 280)) : posY

  const targetFolders = availableFolders.filter((entry) => entry !== currentFolder)

  return (
    <div
      data-testid="media-context-menu"
      style={{ left: safeLeft, top: safeTop }}
      onClick={(event) => event.stopPropagation()}
      className="fixed z-50 w-60 rounded-lg border border-zinc-800 bg-zinc-950 py-1 text-xs shadow-2xl"
    >
      {mode === 'canvas' && (
        <>
          <button
            type="button"
            onClick={() => {
              onClose()
              onCreateFolder()
            }}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
          >
            <FolderPlus className="h-3.5 w-3.5 text-sky-400" strokeWidth={1.75} />
            <span>Nova Pasta (+ Pasta)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose()
              onOpenLocalFolder(currentFolder || undefined)
            }}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
          >
            <FolderOpen className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
            <span>Abrir Pasta Local no Explorador do SO</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose()
              onImportFiles()
            }}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
          >
            <Upload className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
            <span>Importar Arquivos</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose()
              onRescan()
            }}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
          >
            <RefreshCw className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
            <span>Reescanear Diretório</span>
          </button>
        </>
      )}

      {mode === 'batch' && (
        <>
          <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500 border-b border-zinc-800/80">
            {selectedCount} itens selecionados
          </div>
          {onMoveBatch && (
            <div className="max-h-40 overflow-y-auto py-0.5 border-b border-zinc-800/80">
              <div className="px-3 py-1 text-[10px] text-zinc-400 flex items-center gap-1.5">
                <FolderInput className="h-3 w-3 text-sky-400" />
                <span>Mover {selectedCount} itens para...</span>
              </div>
              {currentFolder !== '' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onMoveBatch('')
                  }}
                  className="flex w-full items-center gap-2 px-5 py-1 text-left text-zinc-200 hover:bg-zinc-900"
                >
                  <span>Raiz</span>
                </button>
              )}
              {targetFolders.map((folder) => (
                <button
                  key={folder}
                  type="button"
                  onClick={() => {
                    onClose()
                    onMoveBatch(folder)
                  }}
                  className="flex w-full items-center gap-2 px-5 py-1 text-left text-zinc-200 hover:bg-zinc-900 truncate"
                >
                  <span className="truncate">{folder}</span>
                </button>
              ))}
              {currentFolder === '' && targetFolders.length === 0 && (
                <div className="px-5 py-1 text-[10px] text-zinc-500 italic">
                  Crie uma subpasta para mover
                </div>
              )}
            </div>
          )}
          {onDeleteBatch && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onDeleteBatch()
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-rose-300 hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-400" strokeWidth={1.75} />
              <span>Excluir {selectedCount} itens</span>
            </button>
          )}
        </>
      )}

      {mode === 'item' && (
        <>
          {itemLabel && (
            <div className="px-3 py-1 text-[10px] font-medium text-zinc-400 truncate border-b border-zinc-800/80">
              {itemLabel}
            </div>
          )}
          {onProjectFullscreen && !isAudioItem && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onProjectFullscreen()
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-800"
            >
              <Presentation className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.75} />
              <span>Projetar em Tela Cheia</span>
            </button>
          )}
          {onPrimaryAction && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onPrimaryAction()
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
            >
              {isAudioItem ? (
                <Headphones className="h-3.5 w-3.5 text-sky-400" strokeWidth={1.75} />
              ) : (
                <ImageIcon className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
              )}
              <span>
                {primaryActionLabel || (isAudioItem ? 'Reproduzir Áudio' : 'Definir como Fundo de Louvor')}
              </span>
            </button>
          )}
          {onAddToLiturgy && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onAddToLiturgy()
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
            >
              <Plus className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
              <span>Adicionar ao Roteiro</span>
            </button>
          )}
          {onPreviewItem && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onPreviewItem()
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
            >
              <Eye className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
              <span>Visualizar Preview</span>
            </button>
          )}
          {onRevealFile && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onRevealFile()
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
            >
              <ExternalLink className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
              <span>Abrir Local do Arquivo no Explorador do SO</span>
            </button>
          )}
          {onRenameItem && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onRenameItem()
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
            >
              <Pencil className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.75} />
              <span>Renomear</span>
            </button>
          )}
          {onDeleteItem && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onDeleteItem()
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-rose-300 hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-400" strokeWidth={1.75} />
              <span>Excluir</span>
            </button>
          )}
        </>
      )}

      {mode === 'folder' && (
        <>
          <button
            type="button"
            onClick={() => {
              onClose()
              onOpenLocalFolder(folderPath)
            }}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
          >
            <FolderOpen className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
            <span>Abrir Pasta no Explorador do SO</span>
          </button>
          {onRenameFolder && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onRenameFolder(folderPath)
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
            >
              <Pencil className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.75} />
              <span>Renomear Pasta</span>
            </button>
          )}
          {onDeleteFolder && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onDeleteFolder(folderPath)
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-rose-300 hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-400" strokeWidth={1.75} />
              <span>Excluir Pasta</span>
            </button>
          )}
        </>
      )}
    </div>
  )
}
