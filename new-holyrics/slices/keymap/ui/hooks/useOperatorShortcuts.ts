/**
 * @module @slices/keymap/ui/hooks/useOperatorShortcuts
 * @description Hook de atalhos do operador construído sobre o motor declarativo `useKeybindings`.
 *
 * ## Responsabilidades:
 * - Mapear os callbacks do operador para as ações declarativas canônicas (`KeyActionId`).
 * - Fornecer compatibilidade transparente para o console do operador e modais.
 */

import { useEffect, useState } from 'react'
import { useKeybindings } from './useKeybindings'
import type { KeyActionId, Keybinding, KeymapConfig } from '../../contracts/keymap-contracts'
import { DEFAULT_KEYBINDINGS } from '../../contracts/keymap-contracts'

export interface OperatorShortcutsOptions {
  isSpotlightOpen: boolean
  onToggleSpotlight: () => void
  onNavNext: () => void
  onNavPrev: () => void
  onOutputBlackout?: () => void
  onOutputClearText?: () => void
  onOutputClearBg?: () => void
  onOutputFreeze?: () => void
  onOpenAutomation?: () => void
  onOpenKeymap?: () => void
}

/**
 * Escuta eventos de teclado no window conectando o motor declarativo aos manipuladores do console.
 *
 * @param options - Ações e estados para os atalhos.
 * @param options.isSpotlightOpen - Se o Spotlight universal está aberto no momento.
 * @param options.onToggleSpotlight - Ação de alternar visibilidade do Spotlight.
 * @param options.onNavNext - Ação de avançar para o próximo slide.
 * @param options.onNavPrev - Ação de retornar ao slide anterior.
 * @param options.onOutputBlackout - Ação de alternar blackout (F1).
 * @param options.onOutputClearText - Ação de alternar ocultar letra (F2).
 * @param options.onOutputClearBg - Ação de alternar ocultar fundo (F3).
 * @param options.onOutputFreeze - Ação de alternar congelar telão (F4).
 * @param options.onOpenAutomation - Ação de abrir editor de automação.
 * @param options.onOpenKeymap - Ação de abrir tabela de atalhos.
 */
export function useOperatorShortcuts({
  isSpotlightOpen,
  onToggleSpotlight,
  onNavNext,
  onNavPrev,
  onOutputBlackout,
  onOutputClearText,
  onOutputClearBg,
  onOutputFreeze,
  onOpenAutomation,
  onOpenKeymap,
}: OperatorShortcutsOptions): void {
  const [bindings, setBindings] = useState<Keybinding[]>(DEFAULT_KEYBINDINGS)

  useEffect(() => {
    let isActive = true

    const loadKeymap = () => {
      fetch('/api/keymap')
        .then((res) => res.json())
        .then((json: { ok: boolean; data?: KeymapConfig }) => {
          if (isActive && json.ok && Array.isArray(json.data?.bindings) && json.data.bindings.length > 0) {
            setBindings(json.data.bindings)
          }
        })
        .catch(() => {
          // Mantém DEFAULT_KEYBINDINGS em caso de falha de rede
        })
    }

    loadKeymap()
    window.addEventListener('lumen:keymap-updated', loadKeymap)
    return () => {
      isActive = false
      window.removeEventListener('lumen:keymap-updated', loadKeymap)
    }
  }, [])

  const handleAction = (actionId: KeyActionId) => {
    switch (actionId) {
      case 'NAV_NEXT':
        onNavNext()
        break
      case 'NAV_PREV':
        onNavPrev()
        break
      case 'OUTPUT_BLACKOUT':
        onOutputBlackout?.()
        break
      case 'OUTPUT_CLEAR_TEXT':
        onOutputClearText?.()
        break
      case 'OUTPUT_CLEAR_BG':
        onOutputClearBg?.()
        break
      case 'OUTPUT_FREEZE':
        onOutputFreeze?.()
        break
      case 'OPEN_SPOTLIGHT':
        onToggleSpotlight()
        break
      case 'NAV_CLEAR':
        if (isSpotlightOpen) {
          onToggleSpotlight()
        }
        break
      case 'OPEN_AUTOMATION':
        onOpenAutomation?.()
        break
      case 'OPEN_KEYMAP':
        onOpenKeymap?.()
        break
      default:
        break
    }
  }

  useKeybindings({
    bindings,
    enabled: true,
    isModalOpen: isSpotlightOpen,
    onAction: handleAction,
  })
}
