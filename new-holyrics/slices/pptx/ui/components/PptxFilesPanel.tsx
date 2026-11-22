/**
 * @module @slices/pptx/ui/components/PptxFilesPanel
 * @description Painel padronizado de Apresentações e PDFs com busca, pastas reais em disco, seleção em lote (Marquee), menu de contexto rico e abertura no SO (FEAT-006..008).
 */

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import {
  Search,
  FolderPlus,
  FolderOpen,
  RefreshCw,
  Upload,
  Folder,
  Presentation,
  Trash2,
  ChevronRight,
} from 'lucide-react'
import type { PptxPresentation } from '../../contracts/pptx-contracts'
import { pptxService, encodeFileToBase64 } from '../services/pptx-service'
import { renderPdfFileToPresentation } from '../utils/pdf-renderer'
import { useMarqueeSelection } from '@slices/media/ui/hooks/useMarqueeSelection'
import {
  MediaContextMenu,
  type MediaContextMenuMode,
} from '@slices/media/ui/components/MediaContextMenu'

export interface PptxFilesPanelProps {
  onSelectDeck?: (deck: PptxPresentation) => void
  onAddToLiturgy?: (deck: PptxPresentation) => void
}

interface PptxContextMenuState {
  mode: MediaContextMenuMode
  posX: number
  posY: number
  deck?: PptxPresentation
  folderPath?: string
}

/**
 * Painel de arquivos (.pptx / .pdf) padronizado com persistência real em `assets/media/files/`.
 *
 * @param props - Propriedades do painel.
 * @returns Elemento JSX do painel de arquivos.
 */
export function PptxFilesPanel({ onSelectDeck, onAddToLiturgy }: PptxFilesPanelProps) {
  const [decks, setDecks] = useState<PptxPresentation[]>([])
  const [folders, setFolders] = useState<string[]>([])
  const [currentFolder, setCurrentFolder] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [contextMenu, setContextMenu] = useState<PptxContextMenuState | null>(null)
  const [dropTargetFolder, setDropTargetFolder] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)

  const loadCatalog = useCallback(() => {
    Promise.all([pptxService.listAll(), pptxService.listFolders()])
      .then(([loadedDecks, loadedFolders]) => {
        setDecks(loadedDecks)
        setFolders(loadedFolders)
      })
      .catch(() => {
        setDecks([])
        setFolders([])
      })
  }, [])

  useEffect(() => {
    loadCatalog()
  }, [loadCatalog])

  useEffect(() => {
    const close = () => setContextMenu(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [])

  const immediateChildFolders = useMemo(() => {
    const prefix = currentFolder ? `${currentFolder}/` : ''
    const children = new Set<string>()
    for (const folder of folders) {
      if (!folder.startsWith(prefix)) continue
      const rest = folder.slice(prefix.length)
      if (!rest || rest.includes('/')) continue
      children.add(folder)
    }
    return Array.from(children).sort()
  }, [folders, currentFolder])

  const filteredDecks = useMemo(() => {
    return decks.filter((deck) => {
      const deckFolder = deck.folder || ''
      if (!searchQuery && deckFolder !== currentFolder) return false
      if (searchQuery) {
        return (
          deck.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          deck.filename.toLowerCase().includes(searchQuery.toLowerCase())
        )
      }
      return true
    })
  }, [decks, currentFolder, searchQuery])

  const orderedDeckIds = useMemo(
    () => filteredDecks.map((deck) => deck.id),
    [filteredDecks],
  )

  const handleDeleteBatch = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return
      if (ids.length > 1 && !window.confirm(`Excluir ${ids.length} apresentações selecionadas?`)) {
        return
      }
      const remaining =
        ids.length === 1
          ? await pptxService.deletePresentation(ids[0])
          : await pptxService.deleteBatch(ids)
      setDecks(remaining)
    },
    [],
  )

  const {
    selectedIds,
    marqueeRect,
    isMarqueeActive,
    clearSelection,
    isSelected,
    handleItemClick,
    handlePointerDown,
  } = useMarqueeSelection({
    containerRef: scrollContainerRef,
    orderedIds: orderedDeckIds,
    onDeleteSelected: (ids) => {
      void handleDeleteBatch(ids).then(clearSelection)
    },
  })

  useEffect(() => {
    clearSelection()
  }, [currentFolder, clearSelection])

  const handleUploadFiles = async (files: FileList | File[]) => {
    setIsUploading(true)
    try {
      for (const file of Array.from(files)) {
        const base64Data = await encodeFileToBase64(file)
        let created: PptxPresentation
        if (file.name.toLowerCase().endsWith('.pdf')) {
          try {
            const rendered = await renderPdfFileToPresentation(file, currentFolder || undefined)
            created = await pptxService.ingestPresentation(rendered, base64Data)
          } catch {
            created = await pptxService.ingestFile(
              file.name,
              base64Data,
              currentFolder || undefined,
            )
          }
        } else {
          created = await pptxService.ingestFile(
            file.name,
            base64Data,
            currentFolder || undefined,
          )
        }
        setDecks((prev) => [created, ...prev.filter((entry) => entry.id !== created.id)])
      }
      const refreshedFolders = await pptxService.listFolders()
      setFolders(refreshedFolders)
    } finally {
      setIsUploading(false)
    }
  }

  const handleCreateFolder = async () => {
    const name = window.prompt('Nome da nova pasta:')
    if (!name?.trim()) return
    const nextPath = currentFolder ? `${currentFolder}/${name.trim()}` : name.trim()
    await pptxService.createFolder(nextPath)
    loadCatalog()
  }

  const handleRenameDeck = async (deck: PptxPresentation) => {
    const nextTitle = window.prompt('Novo nome da apresentação:', deck.title)
    if (!nextTitle?.trim() || nextTitle.trim() === deck.title) return
    await pptxService.renamePresentation(deck.id, nextTitle.trim())
    loadCatalog()
  }

  const handleRenameFolder = async (folderPath: string) => {
    const base = folderPath.split('/').pop() || folderPath
    const nextName = window.prompt('Novo nome da pasta:', base)
    if (!nextName?.trim() || nextName.trim() === base) return
    await pptxService.renameFolder(folderPath, nextName.trim())
    if (currentFolder === folderPath) {
      const parent = folderPath.includes('/')
        ? folderPath.slice(0, folderPath.lastIndexOf('/'))
        : ''
      setCurrentFolder(parent ? `${parent}/${nextName.trim()}` : nextName.trim())
    }
    loadCatalog()
  }

  const handleDeleteDeck = async (deckId: string) => {
    const remaining = await pptxService.deletePresentation(deckId)
    setDecks(remaining)
    clearSelection()
  }

  const handleDeleteFolder = async (folderPath: string) => {
    if (!window.confirm(`Remover a pasta "${folderPath}" e todo o seu conteúdo?`)) return
    await pptxService.deleteFolder(folderPath)
    if (currentFolder === folderPath || currentFolder.startsWith(`${folderPath}/`)) {
      setCurrentFolder('')
    }
    loadCatalog()
  }

  const handleMoveDecks = async (ids: string[], targetFolder: string) => {
    if (ids.length === 0) return
    const updated = await pptxService.moveItems(ids, targetFolder)
    setDecks(updated)
    clearSelection()
  }

  const handleRescan = async () => {
    const refreshed = await pptxService.rescan()
    setDecks(refreshed.decks)
    setFolders(refreshed.folders)
  }

  const handleOpenLocalFolder = async (folderOverride?: string) => {
    await pptxService.openLocalFolder(folderOverride ?? (currentFolder || undefined))
  }

  const handleRevealFile = async (deckId: string) => {
    await pptxService.revealFile(deckId)
  }

  const handleFolderDropMove = (event: React.DragEvent, targetFolder: string) => {
    const rawMove = event.dataTransfer.getData('application/lumen-move-ids')
    if (!rawMove) return
    try {
      const parsed = JSON.parse(rawMove) as { kind?: string; ids?: string[] }
      if (parsed.kind === 'PPTX' && Array.isArray(parsed.ids) && parsed.ids.length > 0) {
        event.preventDefault()
        event.stopPropagation()
        void handleMoveDecks(parsed.ids, targetFolder)
      }
    } catch {
      // Ignora payload inválido
    } finally {
      setDropTargetFolder(null)
    }
  }

  const breadcrumbs = currentFolder ? currentFolder.split('/') : []

  return (
    <div
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
          event.preventDefault()
          void handleUploadFiles(event.dataTransfer.files)
        }
      }}
      className="flex flex-1 min-h-0 flex-col rounded-md bg-zinc-950 text-zinc-200 select-none overflow-hidden relative"
    >
      {/* Barra Padronizada: Busca, Pastas, Abrir Local, Reescanear, Importar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-zinc-800/80 bg-zinc-950 p-2 shrink-0">
        <div className="relative flex-1 min-w-[90px]">
          <Search className="absolute left-2 top-1.5 h-3 w-3 text-zinc-400" />
          <input
            type="text"
            placeholder="Filtrar..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="w-full rounded-md bg-zinc-900 border border-zinc-800 pl-6 pr-2 py-1 text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-600"
          />
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void handleCreateFolder()}
            title="Nova Pasta"
            className="rounded-md bg-zinc-900 border border-zinc-800 p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition"
          >
            <FolderPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => void handleOpenLocalFolder()}
            title="Abrir Pasta Local no Explorador do Computador"
            className="rounded-md bg-zinc-900 border border-zinc-800 p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition"
          >
            <FolderOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => void handleRescan()}
            title="Atualizar / Reescanear Pasta"
            className="rounded-md bg-zinc-900 border border-zinc-800 p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pptx,.pdf"
            multiple
            className="hidden"
            onChange={(event) => {
              if (event.target.files && event.target.files.length > 0) {
                void handleUploadFiles(event.target.files)
                event.target.value = ''
              }
            }}
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            title="Importar arquivos .pptx ou .pdf"
            className="flex items-center gap-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition shrink-0"
          >
            <Upload className="h-3 w-3 text-zinc-400" strokeWidth={1.75} />
            <span>{isUploading ? 'Enviando...' : 'Importar'}</span>
          </button>
        </div>
      </div>

      {/* Breadcrumb de Pastas */}
      {(currentFolder || immediateChildFolders.length > 0 || selectedIds.size > 0) && (
        <div className="flex items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-900/50 px-2.5 py-1 text-[10px] text-zinc-400 shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setCurrentFolder('')}
              onDragOver={(event) => {
                if (event.dataTransfer.types.includes('application/lumen-move-ids')) {
                  event.preventDefault()
                  setDropTargetFolder('')
                }
              }}
              onDragLeave={() => setDropTargetFolder(null)}
              onDrop={(event) => handleFolderDropMove(event, '')}
              className={`rounded px-1 hover:text-zinc-100 transition ${
                dropTargetFolder === ''
                  ? 'ring-1 ring-sky-400 bg-zinc-800 text-zinc-100'
                  : !currentFolder
                    ? 'text-zinc-100 font-semibold'
                    : ''
              }`}
            >
              Raiz
            </button>
            {breadcrumbs.map((segment, index) => {
              const path = breadcrumbs.slice(0, index + 1).join('/')
              return (
                <span key={path} className="flex items-center gap-1 shrink-0">
                  <ChevronRight className="h-2.5 w-2.5 text-zinc-600" />
                  <button
                    type="button"
                    onClick={() => setCurrentFolder(path)}
                    onDragOver={(event) => {
                      if (event.dataTransfer.types.includes('application/lumen-move-ids')) {
                        event.preventDefault()
                        setDropTargetFolder(path)
                      }
                    }}
                    onDragLeave={() => setDropTargetFolder(null)}
                    onDrop={(event) => handleFolderDropMove(event, path)}
                    className={`rounded px-1 hover:text-zinc-100 transition ${
                      dropTargetFolder === path
                        ? 'ring-1 ring-sky-400 bg-zinc-800 text-zinc-100'
                        : path === currentFolder
                          ? 'text-zinc-100 font-semibold'
                          : ''
                    }`}
                  >
                    {segment}
                  </button>
                </span>
              )
            })}
          </div>
          {selectedIds.size > 0 && (
            <span className="shrink-0 font-mono text-[10px] text-sky-400">
              {selectedIds.size} sel.
            </span>
          )}
        </div>
      )}

      {/* Lista Rolável de Pastas e Apresentações com Seleção Marquee */}
      <div
        ref={scrollContainerRef}
        data-testid="pptx-files-scroll-canvas"
        onPointerDown={handlePointerDown}
        onContextMenu={(event) => {
          event.preventDefault()
          event.stopPropagation()
          setContextMenu({
            mode: selectedIds.size > 1 ? 'batch' : 'canvas',
            posX: event.clientX,
            posY: event.clientY,
          })
        }}
        className="flex-1 min-h-0 overflow-y-auto p-2.5 relative"
      >
        {immediateChildFolders.length === 0 && filteredDecks.length === 0 ? (
          <div
            data-no-marquee="true"
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 py-8 px-3 text-center cursor-pointer hover:border-zinc-700 transition"
          >
            <Presentation className="h-6 w-6 text-zinc-500 mb-1.5" />
            <p className="text-xs font-medium text-zinc-300">Nenhum arquivo nesta pasta</p>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Arraste arquivos .pptx ou .pdf aqui ou clique para importar
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {!searchQuery &&
              immediateChildFolders.map((folderPath) => {
                const folderName = folderPath.split('/').pop() || folderPath
                return (
                  <div
                    key={folderPath}
                    onClick={() => setCurrentFolder(folderPath)}
                    onDragOver={(event) => {
                      if (event.dataTransfer.types.includes('application/lumen-move-ids')) {
                        event.preventDefault()
                        event.stopPropagation()
                        setDropTargetFolder(folderPath)
                      }
                    }}
                    onDragLeave={() => setDropTargetFolder(null)}
                    onDrop={(event) => handleFolderDropMove(event, folderPath)}
                    onContextMenu={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      setContextMenu({
                        mode: 'folder',
                        posX: event.clientX,
                        posY: event.clientY,
                        folderPath,
                      })
                    }}
                    className={`flex items-center gap-2 rounded-md p-2 cursor-pointer border transition ${
                      dropTargetFolder === folderPath
                        ? 'bg-sky-950/40 border-sky-400 ring-1 ring-sky-400'
                        : 'bg-zinc-900/60 hover:bg-zinc-900 border-zinc-800/80'
                    }`}
                  >
                    <Folder className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={1.75} />
                    <span className="truncate text-xs font-medium text-zinc-200">{folderName}</span>
                  </div>
                )
              })}

            {filteredDecks.map((deck) => {
              const isDeckSelected = isSelected(deck.id)
              return (
                <div
                  key={deck.id}
                  data-selectable-id={deck.id}
                  draggable
                  onDragStart={(event) => {
                    const dragDecks =
                      isDeckSelected && selectedIds.size > 1
                        ? filteredDecks.filter((entry) => selectedIds.has(entry.id))
                        : [deck]
                    event.dataTransfer.effectAllowed = 'copyMove'
                    event.dataTransfer.setData(
                      'application/lumen-items',
                      JSON.stringify(
                        dragDecks.map((entry) => ({
                          type: 'PPTX',
                          title: entry.title,
                          fileSrc: entry.id,
                          slidesCount: entry.slides.length,
                        })),
                      ),
                    )
                    event.dataTransfer.setData(
                      'application/lumen-item',
                      JSON.stringify({
                        type: 'PPTX',
                        title: deck.title,
                        fileSrc: deck.id,
                        slidesCount: deck.slides.length,
                      }),
                    )
                    event.dataTransfer.setData(
                      'application/lumen-move-ids',
                      JSON.stringify({
                        kind: 'PPTX',
                        ids: dragDecks.map((entry) => entry.id),
                      }),
                    )
                  }}
                  onClick={(event) => {
                    if (isMarqueeActive) return
                    const { handledAsMultiSelect } = handleItemClick(deck.id, event)
                    if (handledAsMultiSelect) return
                    onSelectDeck?.(deck)
                  }}
                  onContextMenu={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    if (isDeckSelected && selectedIds.size > 1) {
                      setContextMenu({
                        mode: 'batch',
                        posX: event.clientX,
                        posY: event.clientY,
                      })
                      return
                    }
                    setContextMenu({
                      mode: 'item',
                      posX: event.clientX,
                      posY: event.clientY,
                      deck,
                    })
                  }}
                  className={`group flex items-center justify-between rounded-md border p-2.5 cursor-pointer transition ${
                    isDeckSelected
                      ? 'border-sky-400/80 ring-2 ring-sky-400/70 bg-sky-950/25'
                      : 'bg-zinc-900/60 hover:bg-zinc-900 border-zinc-800/80'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-medium text-zinc-100 truncate">{deck.title}</p>
                    <p className="text-[11px] text-zinc-400">
                      {deck.slides.length} slides • {deck.format}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        onAddToLiturgy?.(deck)
                      }}
                      title="Adicionar ao Roteiro"
                      className="rounded-md bg-zinc-800/80 hover:bg-zinc-800 border border-zinc-700/60 px-2 py-0.5 text-[11px] font-medium text-zinc-200 transition"
                    >
                      + Roteiro
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        void handleDeleteDeck(deck.id)
                      }}
                      title="Excluir apresentação"
                      className="rounded p-1 text-zinc-500 hover:text-red-400 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Retângulo de Seleção por Arraste (Marquee) */}
        {marqueeRect && (
          <div
            data-testid="marquee-selection-box"
            style={{
              left: marqueeRect.left,
              top: marqueeRect.top,
              width: marqueeRect.width,
              height: marqueeRect.height,
            }}
            className="pointer-events-none absolute z-40 rounded-xs border border-sky-400 bg-sky-400/15"
          />
        )}
      </div>

      {/* Menu de Contexto Rico */}
      {contextMenu && (
        <MediaContextMenu
          mode={contextMenu.mode}
          posX={contextMenu.posX}
          posY={contextMenu.posY}
          currentFolder={currentFolder}
          availableFolders={folders}
          selectedCount={selectedIds.size}
          folderPath={contextMenu.folderPath}
          itemLabel={contextMenu.deck?.title}
          onClose={() => setContextMenu(null)}
          onCreateFolder={() => void handleCreateFolder()}
          onOpenLocalFolder={(folderOverride) => void handleOpenLocalFolder(folderOverride)}
          onImportFiles={() => fileInputRef.current?.click()}
          onRescan={() => void handleRescan()}
          onMoveBatch={(targetFolder) =>
            void handleMoveDecks(Array.from(selectedIds), targetFolder)
          }
          onDeleteBatch={() =>
            void handleDeleteBatch(Array.from(selectedIds)).then(clearSelection)
          }
          onAddToLiturgy={
            contextMenu.deck ? () => onAddToLiturgy?.(contextMenu.deck!) : undefined
          }
          onRevealFile={
            contextMenu.deck ? () => void handleRevealFile(contextMenu.deck!.id) : undefined
          }
          onRenameItem={
            contextMenu.deck ? () => void handleRenameDeck(contextMenu.deck!) : undefined
          }
          onDeleteItem={
            contextMenu.deck ? () => void handleDeleteDeck(contextMenu.deck!.id) : undefined
          }
          onRenameFolder={(path) => void handleRenameFolder(path)}
          onDeleteFolder={(path) => void handleDeleteFolder(path)}
        />
      )}
    </div>
  )
}
