/**
 * @module @slices/media/ui/components/MediaGridPanel
 * @description Catálogo visual virtualizado de mídias, áudio, pastas isoladas, seleção em lote (Marquee), preview e gerenciamento em disco (FEAT-005..008).
 */

import { useState, useEffect, useMemo, useRef, memo, useCallback, useSyncExternalStore } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import {
  Film,
  Image as ImageIcon,
  Music,
  Search,
  Radio,
  Upload,
  Trash2,
  Folder,
  FolderPlus,
  FolderOpen,
  RefreshCw,
  Eye,
  X,
  ChevronRight,
} from 'lucide-react'
import {
  RECOMMENDED_VIDEO_FORMAT_HINT,
  type MediaItem,
  type MediaType,
} from '../../contracts/media-contracts'
import type { BackgroundLayer } from '@lumen/core'
import { mediaPlaybackStore } from '../store/media-playback-store'
import { mediaService } from '../services/media-service'
import { useMarqueeSelection } from '../hooks/useMarqueeSelection'
import { MediaContextMenu, type MediaContextMenuMode } from './MediaContextMenu'

export interface MediaGridPanelProps {
  activeBackground?: BackgroundLayer
  onSelectBackground: (background: BackgroundLayer) => void
  onProjectMedia?: (item: MediaItem) => void
  filterType?: MediaType | 'ALL' | 'VISUAL'
  onDragMediaItem?: (event: React.DragEvent, item: MediaItem) => void
  className?: string
}

interface ActiveContextMenu {
  mode: MediaContextMenuMode
  posX: number
  posY: number
  item?: MediaItem
  folderPath?: string
}

const VIRTUAL_ROW_ESTIMATE_PX = 104

function MediaThumb({ item }: { item: MediaItem }) {
  const [hasError, setHasError] = useState(false)
  const thumbUrl = `/api/media/thumb/${encodeURIComponent(item.id)}`

  if (item.type === 'IMAGE' || (item.type === 'VIDEO' && !hasError)) {
    return (
      <img
        src={thumbUrl}
        alt={item.name}
        loading="lazy"
        decoding="async"
        onError={() => setHasError(true)}
        className="h-full w-full object-cover"
      />
    )
  }

  if (item.type === 'VIDEO') {
    return <Film className="h-5 w-5 text-zinc-400/75" />
  }

  return <Music className="h-5 w-5 text-zinc-400" />
}

/**
 * Painel em grade virtualizada para seleção múltipla, pastas isoladas, preview e ações de SO em mídias reais.
 *
 * @param props - Propriedades do componente.
 * @returns Elemento JSX da grade de mídias.
 */
export const MediaGridPanel = memo(function MediaGridPanel({
  activeBackground,
  onSelectBackground,
  onProjectMedia,
  filterType = 'VISUAL',
  onDragMediaItem,
  className = '',
}: MediaGridPanelProps) {
  const [mediaList, setMediaList] = useState<MediaItem[]>([])
  const [folders, setFolders] = useState<string[]>([])
  const [currentFolder, setCurrentFolder] = useState<string>('')
  const [selectedType, setSelectedType] = useState<MediaType | 'ALL' | 'VISUAL'>(filterType)
  const [searchQuery, setSearchQuery] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null)
  const [contextMenu, setContextMenu] = useState<ActiveContextMenu | null>(null)
  const [dropTargetFolder, setDropTargetFolder] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)

  const playbackSnapshot = useSyncExternalStore(
    mediaPlaybackStore.subscribe,
    mediaPlaybackStore.getSnapshot,
  )

  const activeCategory: MediaType | undefined =
    selectedType === 'IMAGE' || selectedType === 'VIDEO' || selectedType === 'AUDIO'
      ? selectedType
      : undefined

  const loadMediaCatalog = useCallback(() => {
    Promise.all([mediaService.listMedia(activeCategory), mediaService.listFolders(activeCategory)])
      .then(([items, loadedFolders]) => {
        setMediaList(items)
        setFolders(loadedFolders)
      })
      .catch(() => {
        setMediaList([])
        setFolders([])
      })
  }, [activeCategory])

  useEffect(() => {
    setSelectedType(filterType)
    setCurrentFolder('')
  }, [filterType])

  useEffect(() => {
    loadMediaCatalog()
  }, [loadMediaCatalog])

  useEffect(() => {
    const closeMenu = () => setContextMenu(null)
    window.addEventListener('click', closeMenu)
    return () => window.removeEventListener('click', closeMenu)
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

  const filteredMedia = useMemo(() => {
    return mediaList.filter((item) => {
      const itemFolder = item.folder || ''
      if (!searchQuery && itemFolder !== currentFolder) {
        return false
      }

      if (selectedType === 'VISUAL' || selectedType === 'ALL') {
        if (item.type === 'AUDIO') return false
      } else if (item.type !== selectedType) {
        return false
      }

      const matchesQuery =
        !searchQuery ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()))

      return matchesQuery
    })
  }, [mediaList, searchQuery, selectedType, currentFolder])

  const orderedMediaIds = useMemo(
    () => filteredMedia.map((entry) => entry.id),
    [filteredMedia],
  )

  const handleBatchDelete = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return
      if (ids.length > 1 && !window.confirm(`Excluir ${ids.length} itens selecionados?`)) {
        return
      }
      if (ids.length === 1) {
        await mediaService.deleteItem(ids[0])
      } else {
        await mediaService.deleteBatch(ids)
      }
      loadMediaCatalog()
    },
    [loadMediaCatalog],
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
    orderedIds: orderedMediaIds,
    onDeleteSelected: (ids) => {
      void handleBatchDelete(ids).then(clearSelection)
    },
  })

  useEffect(() => {
    clearSelection()
  }, [filterType, selectedType, currentFolder, clearSelection])

  const mediaRows = useMemo(() => {
    const pairs: MediaItem[][] = []
    for (let index = 0; index < filteredMedia.length; index += 2) {
      pairs.push(filteredMedia.slice(index, index + 2))
    }
    return pairs
  }, [filteredMedia])

  const rowVirtualizer = useVirtualizer({
    count: mediaRows.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => VIRTUAL_ROW_ESTIMATE_PX,
    overscan: 6,
  })

  const handleApplyBackground = (item: MediaItem) => {
    if (item.type === 'AUDIO') {
      const siblingAudios = filteredMedia.filter((entry) => entry.type === 'AUDIO')
      mediaPlaybackStore.loadAndPlayAudio(item, siblingAudios)
      return
    }
    const isVideo = item.type === 'VIDEO'
    const streamUrl = `/api/media/stream/${encodeURIComponent(item.id)}`
    onSelectBackground({
      type: isVideo ? 'video' : 'image',
      source: streamUrl,
      loop: isVideo,
      muted: true,
    })
  }

  const uploadFiles = async (files: FileList | File[]) => {
    setIsUploading(true)
    try {
      for (const file of Array.from(files)) {
        await mediaService.uploadFile(file, currentFolder, activeCategory)
      }
      loadMediaCatalog()
    } finally {
      setIsUploading(false)
    }
  }

  const handleDeleteMedia = async (itemId: string) => {
    await mediaService.deleteItem(itemId)
    clearSelection()
    loadMediaCatalog()
  }

  const handleCreateFolder = async () => {
    const name = window.prompt('Nome da nova pasta:')
    if (!name?.trim()) return
    const nextPath = currentFolder ? `${currentFolder}/${name.trim()}` : name.trim()
    await mediaService.createFolder(nextPath, activeCategory ?? 'IMAGE')
    loadMediaCatalog()
  }

  const handleRenameMedia = async (item: MediaItem) => {
    const nextName = window.prompt('Novo nome do arquivo:', item.name)
    if (!nextName?.trim() || nextName.trim() === item.name) return
    await mediaService.renameItem(item.id, nextName.trim())
    loadMediaCatalog()
  }

  const handleRenameFolder = async (folderPath: string) => {
    const base = folderPath.split('/').pop() || folderPath
    const nextName = window.prompt('Novo nome da pasta:', base)
    if (!nextName?.trim() || nextName.trim() === base) return
    await mediaService.renameFolder(folderPath, nextName.trim(), activeCategory ?? 'IMAGE')
    loadMediaCatalog()
  }

  const handleDeleteFolder = async (folderPath: string) => {
    if (!window.confirm(`Excluir a pasta "${folderPath}" e todo o seu conteúdo?`)) return
    await mediaService.deleteFolder(folderPath, activeCategory ?? 'IMAGE')
    if (currentFolder === folderPath || currentFolder.startsWith(`${folderPath}/`)) {
      setCurrentFolder('')
    }
    loadMediaCatalog()
  }

  const handleMoveItems = async (ids: string[], targetFolder: string) => {
    if (ids.length === 0) return
    await mediaService.moveItems(ids, targetFolder)
    clearSelection()
    loadMediaCatalog()
  }

  const handleRescan = async () => {
    const refreshed = await mediaService.rescan(activeCategory)
    setMediaList(refreshed.items)
    setFolders(refreshed.folders)
  }

  const handleOpenLocalFolder = async (folderOverride?: string) => {
    await mediaService.openLocalFolder(folderOverride ?? currentFolder, activeCategory)
  }

  const handleRevealFile = async (itemId: string) => {
    await mediaService.revealFile(itemId)
  }

  const handleFolderDropMove = (event: React.DragEvent, targetFolder: string) => {
    const rawMove = event.dataTransfer.getData('application/lumen-move-ids')
    if (!rawMove) return
    try {
      const parsed = JSON.parse(rawMove) as { kind?: string; ids?: string[] }
      if (parsed.kind === 'MEDIA' && Array.isArray(parsed.ids) && parsed.ids.length > 0) {
        event.preventDefault()
        event.stopPropagation()
        void handleMoveItems(parsed.ids, targetFolder)
      }
    } catch {
      // Ignora payload inválido
    } finally {
      setDropTargetFolder(null)
    }
  }

  const acceptTypes =
    selectedType === 'AUDIO'
      ? 'audio/*'
      : selectedType === 'IMAGE'
        ? 'image/*'
        : selectedType === 'VIDEO'
          ? 'video/*'
          : 'image/*,video/*'

  const breadcrumbs = currentFolder ? currentFolder.split('/') : []

  return (
    <div
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
          event.preventDefault()
          void uploadFiles(event.dataTransfer.files)
        }
      }}
      className={`flex flex-1 min-h-0 flex-col rounded-md bg-zinc-950 text-zinc-200 select-none overflow-hidden relative ${className}`}
    >
      {/* Barra de Filtro, Busca, Pastas e Upload */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-zinc-800/80 bg-zinc-950 p-2 shrink-0">
        {(filterType === 'ALL' || filterType === 'VISUAL') && (
          <div className="flex items-center gap-0.5 rounded-md bg-zinc-900 border border-zinc-800/80 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSelectedType('VISUAL')}
              className={`rounded-sm px-2 py-0.5 text-[10px] font-medium transition ${
                selectedType === 'VISUAL' || selectedType === 'ALL'
                  ? 'bg-zinc-100 text-zinc-900'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Todos
            </button>
            <button
              type="button"
              onClick={() => setSelectedType('VIDEO')}
              className={`flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-medium transition ${
                selectedType === 'VIDEO' ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Film className="h-3 w-3" strokeWidth={1.75} />
              <span>Vídeos</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedType('IMAGE')}
              className={`flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-medium transition ${
                selectedType === 'IMAGE' ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <ImageIcon className="h-3 w-3" strokeWidth={1.75} />
              <span>Imagens</span>
            </button>
          </div>
        )}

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
            multiple
            accept={acceptTypes}
            className="hidden"
            onChange={(event) => {
              if (event.target.files && event.target.files.length > 0) {
                void uploadFiles(event.target.files)
                event.target.value = ''
              }
            }}
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            title={
              selectedType === 'VIDEO'
                ? `Importar vídeos (${RECOMMENDED_VIDEO_FORMAT_HINT})`
                : 'Importar arquivos do computador'
            }
            className="flex items-center gap-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition shrink-0"
          >
            <Upload className="h-3 w-3 text-zinc-400" strokeWidth={1.75} />
            <span>{isUploading ? 'Enviando...' : 'Importar'}</span>
          </button>
        </div>
      </div>

      {/* Breadcrumb de Pastas + Indicador de Seleção */}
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
              className={`rounded px-1 hover:text-zinc-200 transition ${
                dropTargetFolder === ''
                  ? 'ring-1 ring-sky-400 bg-zinc-800 text-zinc-100'
                  : !currentFolder
                    ? 'text-zinc-200 font-semibold'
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
                    className={`rounded px-1 hover:text-zinc-200 transition ${
                      dropTargetFolder === path
                        ? 'ring-1 ring-sky-400 bg-zinc-800 text-zinc-100'
                        : path === currentFolder
                          ? 'text-zinc-200 font-semibold'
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

      {/* Área Rolável Virtualizada com Suporte a Arraste Marquee e Menu de Contexto no Espaço Vazio */}
      <div
        ref={scrollContainerRef}
        data-testid="media-grid-scroll-canvas"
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
        {immediateChildFolders.length === 0 && filteredMedia.length === 0 ? (
          <div
            data-no-marquee="true"
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 py-8 px-3 text-center cursor-pointer hover:border-zinc-700 transition"
          >
            <Upload className="h-6 w-6 text-zinc-500 mb-1.5" />
            <p className="text-xs font-medium text-zinc-300">Nenhuma mídia nesta pasta</p>
            <p className="text-[10px] text-zinc-500 mt-0.5">
              Arraste arquivos aqui ou clique para importar
            </p>
            {selectedType === 'VIDEO' && (
              <p className="text-[10px] text-zinc-500/80 mt-2 max-w-[260px]">
                {RECOMMENDED_VIDEO_FORMAT_HINT}
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {/* Pastas filhas (altura fixa compacta) */}
            {!searchQuery && immediateChildFolders.length > 0 && (
              <div className="grid grid-cols-2 gap-1.5">
                {immediateChildFolders.map((folderPath) => {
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
                      className={`flex h-9 items-center gap-2 rounded-md px-2.5 cursor-pointer border transition ${
                        dropTargetFolder === folderPath
                          ? 'bg-sky-950/40 border-sky-400 ring-1 ring-sky-400'
                          : 'bg-zinc-900/70 hover:bg-zinc-800/80 border-zinc-800/80'
                      }`}
                    >
                      <Folder className="h-3.5 w-3.5 text-zinc-400 shrink-0" strokeWidth={1.75} />
                      <span className="truncate text-xs font-medium text-zinc-200">{folderName}</span>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Itens de Mídia Virtualizados (2 cards por linha) */}
            <div
              style={{
                height: `${rowVirtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const pair = mediaRows[virtualRow.index] ?? []
                return (
                  <div
                    key={virtualRow.key}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                    className="grid grid-cols-2 gap-2 pb-2"
                  >
                    {pair.map((item) => {
                      const streamUrl = `/api/media/stream/${encodeURIComponent(item.id)}`
                      const isAudioActive =
                        item.type === 'AUDIO' && playbackSnapshot.currentTrack?.id === item.id
                      const isCurrentlyActive =
                        isAudioActive ||
                        activeBackground?.source === item.path ||
                        activeBackground?.source === streamUrl
                      const isCardSelected = isSelected(item.id)

                      return (
                        <div
                          key={item.id}
                          data-selectable-id={item.id}
                          draggable
                          onDragStart={(event) => {
                            const dragItems =
                              isCardSelected && selectedIds.size > 1
                                ? filteredMedia.filter((entry) => selectedIds.has(entry.id))
                                : [item]
                            event.dataTransfer.effectAllowed = 'copyMove'
                            event.dataTransfer.setData(
                              'application/lumen-items',
                              JSON.stringify(
                                dragItems.map((entry) => ({
                                  type: 'MEDIA',
                                  title: entry.name,
                                  mediaSrc: `/api/media/stream/${encodeURIComponent(entry.id)}`,
                                  mediaType: entry.type,
                                })),
                              ),
                            )
                            event.dataTransfer.setData(
                              'application/lumen-item',
                              JSON.stringify({
                                type: 'MEDIA',
                                title: item.name,
                                mediaSrc: streamUrl,
                                mediaType: item.type,
                              }),
                            )
                            event.dataTransfer.setData(
                              'application/lumen-move-ids',
                              JSON.stringify({
                                kind: 'MEDIA',
                                ids: dragItems.map((entry) => entry.id),
                              }),
                            )
                            onDragMediaItem?.(event, item)
                          }}
                          onClick={(event) => {
                            if (isMarqueeActive) return
                            const { handledAsMultiSelect } = handleItemClick(item.id, event)
                            if (handledAsMultiSelect) return
                            handleApplyBackground(item)
                          }}
                          onDoubleClick={() => onProjectMedia?.(item)}
                          onContextMenu={(event) => {
                            event.preventDefault()
                            event.stopPropagation()
                            if (isCardSelected && selectedIds.size > 1) {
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
                              item,
                            })
                          }}
                          className={`group relative flex flex-col rounded-md cursor-pointer overflow-hidden border transition ${
                            isCardSelected
                              ? 'border-sky-400/80 ring-2 ring-sky-400/70 bg-sky-950/25'
                              : isCurrentlyActive
                                ? 'border-zinc-200 ring-1 ring-zinc-200 bg-zinc-900'
                                : 'border-zinc-800/80 bg-zinc-900/50 hover:bg-zinc-900 hover:border-zinc-700'
                          }`}
                        >
                          <div className="relative h-16 w-full bg-black flex items-center justify-center overflow-hidden">
                            <MediaThumb item={item} />

                            <span className="absolute left-1 top-1 rounded bg-zinc-950/85 px-1 py-0.5 text-[9px] font-mono text-zinc-300 border border-zinc-800/80">
                              {item.type === 'VIDEO' ? 'VÍDEO' : item.type === 'AUDIO' ? 'ÁUDIO' : 'IMG'}
                            </span>

                            <div className="opacity-0 group-hover:opacity-100 absolute right-1 top-1 flex items-center gap-1 transition">
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  setPreviewItem(item)
                                }}
                                title="Visualizar Preview Ampliado"
                                className="rounded bg-black/75 p-1 text-zinc-200 hover:text-white transition"
                              >
                                <Eye className="h-2.5 w-2.5" />
                              </button>
                              {!isCurrentlyActive && (
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation()
                                    void handleDeleteMedia(item.id)
                                  }}
                                  title="Remover mídia"
                                  className="rounded bg-black/75 p-1 text-red-400 hover:text-red-300 transition"
                                >
                                  <Trash2 className="h-2.5 w-2.5" />
                                </button>
                              )}
                            </div>

                            {isCurrentlyActive && (
                              <span
                                data-testid="live-indicator"
                                aria-label="Ao vivo"
                                title="Fundo ao vivo no telão"
                                className="absolute right-1 bottom-1 inline-flex items-center justify-center rounded-full bg-zinc-950/85 p-1 text-emerald-400 border border-emerald-500/30"
                              >
                                <Radio className="h-2.5 w-2.5 animate-pulse" strokeWidth={2} />
                              </span>
                            )}
                          </div>

                          <div className="p-1.5">
                            <div className="truncate text-[11px] font-medium text-zinc-200">{item.name}</div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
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
          itemLabel={contextMenu.item?.name}
          isAudioItem={contextMenu.item?.type === 'AUDIO'}
          onClose={() => setContextMenu(null)}
          onCreateFolder={() => void handleCreateFolder()}
          onOpenLocalFolder={(folderOverride) => void handleOpenLocalFolder(folderOverride)}
          onImportFiles={() => fileInputRef.current?.click()}
          onRescan={() => void handleRescan()}
          onMoveBatch={(targetFolder) =>
            void handleMoveItems(Array.from(selectedIds), targetFolder)
          }
          onDeleteBatch={() =>
            void handleBatchDelete(Array.from(selectedIds)).then(clearSelection)
          }
          onProjectFullscreen={
            contextMenu.item && onProjectMedia
              ? () => onProjectMedia(contextMenu.item!)
              : undefined
          }
          onPrimaryAction={
            contextMenu.item
              ? () => handleApplyBackground(contextMenu.item!)
              : undefined
          }
          onPreviewItem={
            contextMenu.item ? () => setPreviewItem(contextMenu.item!) : undefined
          }
          onRevealFile={
            contextMenu.item ? () => void handleRevealFile(contextMenu.item!.id) : undefined
          }
          onRenameItem={
            contextMenu.item ? () => void handleRenameMedia(contextMenu.item!) : undefined
          }
          onDeleteItem={
            contextMenu.item ? () => void handleDeleteMedia(contextMenu.item!.id) : undefined
          }
          onRenameFolder={(path) => void handleRenameFolder(path)}
          onDeleteFolder={(path) => void handleDeleteFolder(path)}
        />
      )}

      {/* Modal Lightbox de Preview Ampliado */}
      {previewItem && (
        <div
          onClick={() => setPreviewItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-xs"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="flex w-full max-w-3xl flex-col rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
              <span className="text-xs font-semibold text-white truncate">{previewItem.name}</span>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center justify-center bg-black p-4 min-h-[300px] max-h-[65vh]">
              {previewItem.type === 'IMAGE' ? (
                <img
                  src={`/api/media/stream/${encodeURIComponent(previewItem.id)}`}
                  alt={previewItem.name}
                  className="max-h-[60vh] max-w-full object-contain"
                />
              ) : previewItem.type === 'VIDEO' ? (
                <video
                  src={`/api/media/stream/${encodeURIComponent(previewItem.id)}`}
                  controls
                  autoPlay
                  className="max-h-[60vh] max-w-full object-contain"
                />
              ) : (
                <audio
                  src={`/api/media/stream/${encodeURIComponent(previewItem.id)}`}
                  controls
                  autoPlay
                  className="w-full max-w-md"
                />
              )}
            </div>
            {previewItem.type !== 'AUDIO' && (
              <div className="flex justify-end gap-2 border-t border-zinc-800 px-4 py-3 bg-zinc-950">
                <button
                  type="button"
                  onClick={() => {
                    handleApplyBackground(previewItem)
                    setPreviewItem(null)
                  }}
                  className="rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-sky-400 transition"
                >
                  Projetar no Telão
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
})
