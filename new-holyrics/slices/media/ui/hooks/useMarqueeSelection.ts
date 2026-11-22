/**
 * @module @slices/media/ui/hooks/useMarqueeSelection
 * @description Hook de seleção múltipla (Marquee rubber-band, Ctrl/Meta+Clique e Shift+Clique) para grades e listas (FEAT-006).
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import type { RefObject } from 'react'

export interface MarqueeRect {
  left: number
  top: number
  width: number
  height: number
}

export interface UseMarqueeSelectionOptions {
  /** Referência ao contêiner com rolagem onde o arraste marquee pode iniciar. */
  containerRef: RefObject<HTMLElement | null>
  /** Lista ordenada de IDs selecionáveis visíveis para suporte a Shift+Clique por intervalo. */
  orderedIds: string[]
  /** Callback acionado ao pressionar Delete/Backspace com itens selecionados. */
  onDeleteSelected?: (ids: string[]) => void
}

/**
 * Calcula interseção entre dois retângulos no sistema de coordenadas da viewport.
 *
 * @param first - Primeiro retângulo delimitador.
 * @param second - Segundo retângulo delimitador.
 * @param second.left - Borda esquerda do segundo retângulo.
 * @param second.top - Borda superior do segundo retângulo.
 * @param second.right - Borda direita do segundo retângulo.
 * @param second.bottom - Borda inferior do segundo retângulo.
 * @returns Verdadeiro se os retângulos se sobrepõem.
 */
function rectsIntersect(first: DOMRect, second: { left: number; top: number; right: number; bottom: number }): boolean {
  return (
    first.left < second.right &&
    first.right > second.left &&
    first.top < second.bottom &&
    first.bottom > second.top
  )
}

/**
 * Gerencia seleção em lote por caixa de arraste (Marquee), Ctrl/Meta+Clique, Shift+Clique e teclado.
 *
 * @param options - Opções de configuração do hook.
 * @param options.containerRef - Referência do elemento contêiner rolável.
 * @param options.orderedIds - Ordem visual atual dos itens para intervalo Shift+Clique.
 * @param options.onDeleteSelected - Callback executado ao pressionar Delete com seleção ativa.
 * @returns Estado da seleção múltipla e manipuladores de ponteiro/clique.
 */
export function useMarqueeSelection({
  containerRef,
  orderedIds,
  onDeleteSelected,
}: UseMarqueeSelectionOptions) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null)
  const [marqueeRect, setMarqueeRect] = useState<MarqueeRect | null>(null)
  const isMarqueeActiveRef = useRef(false)
  const dragCleanupRef = useRef<(() => void) | null>(null)

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set())
    setLastSelectedId(null)
  }, [])

  const selectSingle = useCallback((itemId: string) => {
    setSelectedIds(new Set([itemId]))
    setLastSelectedId(itemId)
  }, [])

  const isSelected = useCallback((itemId: string) => selectedIds.has(itemId), [selectedIds])

  const handleItemClick = useCallback(
    (itemId: string, event: React.MouseEvent): { handledAsMultiSelect: boolean } => {
      const hasToggleModifier = event.ctrlKey || event.metaKey
      if (event.shiftKey && lastSelectedId) {
        const startIdx = orderedIds.indexOf(lastSelectedId)
        const endIdx = orderedIds.indexOf(itemId)
        if (startIdx >= 0 && endIdx >= 0) {
          const fromIdx = Math.min(startIdx, endIdx)
          const toIdx = Math.max(startIdx, endIdx)
          const rangeIds = orderedIds.slice(fromIdx, toIdx + 1)
          setSelectedIds((prev) => {
            const next = hasToggleModifier ? new Set(prev) : new Set<string>()
            for (const entryId of rangeIds) {
              next.add(entryId)
            }
            return next
          })
          return { handledAsMultiSelect: true }
        }
      }

      if (hasToggleModifier) {
        setSelectedIds((prev) => {
          const next = new Set(prev)
          if (next.has(itemId)) {
            next.delete(itemId)
          } else {
            next.add(itemId)
          }
          return next
        })
        setLastSelectedId(itemId)
        return { handledAsMultiSelect: true }
      }

      if (selectedIds.size > 0) {
        clearSelection()
      }
      setLastSelectedId(itemId)
      return { handledAsMultiSelect: false }
    },
    [lastSelectedId, orderedIds, selectedIds.size, clearSelection],
  )

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return
      const container = containerRef.current
      if (!container) return

      const target = event.target as HTMLElement | null
      if (
        target?.closest('[data-selectable-id]') ||
        target?.closest('button') ||
        target?.closest('input') ||
        target?.closest('[data-no-marquee]')
      ) {
        return
      }

      dragCleanupRef.current?.()
      dragCleanupRef.current = null

      const startClientX = event.clientX
      const startClientY = event.clientY
      const additive = event.ctrlKey || event.metaKey
      const initialSelection = additive ? new Set(selectedIds) : new Set<string>()
      let hasStartedDragging = false

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const deltaX = moveEvent.clientX - startClientX
        const deltaY = moveEvent.clientY - startClientY
        if (!hasStartedDragging && Math.hypot(deltaX, deltaY) <= 5) {
          return
        }

        hasStartedDragging = true
        isMarqueeActiveRef.current = true

        const containerRect = container.getBoundingClientRect()
        const viewLeft = Math.min(startClientX, moveEvent.clientX)
        const viewTop = Math.min(startClientY, moveEvent.clientY)
        const viewRight = Math.max(startClientX, moveEvent.clientX)
        const viewBottom = Math.max(startClientY, moveEvent.clientY)

        // Coordenadas no conteúdo rolável para overlay acompanhar a rolagem do container
        const contentLeft = viewLeft - containerRect.left + container.scrollLeft
        const contentTop = viewTop - containerRect.top + container.scrollTop

        setMarqueeRect({
          left: Math.max(0, contentLeft),
          top: Math.max(0, contentTop),
          width: Math.max(0, viewRight - viewLeft),
          height: Math.max(0, viewBottom - viewTop),
        })

        const nextSelection = new Set(initialSelection)
        const selectableNodes = container.querySelectorAll<HTMLElement>('[data-selectable-id]')
        selectableNodes.forEach((node) => {
          const itemId = node.dataset.selectableId
          if (!itemId) return
          if (
            rectsIntersect(node.getBoundingClientRect(), {
              left: viewLeft,
              top: viewTop,
              right: viewRight,
              bottom: viewBottom,
            })
          ) {
            nextSelection.add(itemId)
          }
        })
        setSelectedIds(nextSelection)
      }

      const handlePointerUp = () => {
        if (!hasStartedDragging && !additive) {
          clearSelection()
        }
        setMarqueeRect(null)
        isMarqueeActiveRef.current = false
        window.removeEventListener('pointermove', handlePointerMove)
        window.removeEventListener('pointerup', handlePointerUp)
        dragCleanupRef.current = null
      }

      window.addEventListener('pointermove', handlePointerMove)
      window.addEventListener('pointerup', handlePointerUp)
      dragCleanupRef.current = () => {
        window.removeEventListener('pointermove', handlePointerMove)
        window.removeEventListener('pointerup', handlePointerUp)
      }
    },
    [containerRef, selectedIds, clearSelection],
  )

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.()
    }
  }, [])

  useEffect(() => {
    if (selectedIds.size === 0) return

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const tagName = target?.tagName
      if (tagName === 'INPUT' || tagName === 'TEXTAREA' || target?.isContentEditable) {
        return
      }

      if (event.key === 'Escape') {
        clearSelection()
      } else if ((event.key === 'Delete' || event.key === 'Backspace') && onDeleteSelected) {
        event.preventDefault()
        onDeleteSelected(Array.from(selectedIds))
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedIds, clearSelection, onDeleteSelected])

  return {
    selectedIds,
    lastSelectedId,
    marqueeRect,
    isMarqueeActive: isMarqueeActiveRef.current || marqueeRect !== null,
    clearSelection,
    selectSingle,
    isSelected,
    handleItemClick,
    handlePointerDown,
  }
}
