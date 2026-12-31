/**
 * @module slices/liturgy/ui/hooks/useLeftColumnTabs
 * @description Hook de estado das abas da coluna esquerda e ingestão de arquivos arrastados do sistema operacional.
 */

import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSignal } from '@preact/signals-react';
import type { PresenceDirection } from '@ui/components/ui/motion/presence-primitives';
import { mediaCatalogQueryOptions } from '@slices/media/ui/queries/media-queries';
import type { PptxPresentation } from '@slices/pptx/contracts/pptx-contracts';
import { pptxService, encodeFileToBase64 } from '@slices/pptx/ui/services/pptx-service';
import { renderPdfFileToPresentation } from '@slices/pptx/ui/utils/pdf-renderer';
import { mediaService } from '@slices/media/ui/services/media-service';
import { isInternalCordisDrag } from '@slices/media/ui/components/media-grid-card-helpers';
import type { LiturgyItem } from '../../contracts/liturgy-schema';

/**
 * Identificador das abas disponíveis na Coluna 1 do operador.
 */
export type LeftColumnTab = 'ROTEIRO' | 'LETRAS' | 'IMAGENS' | 'VIDEOS' | 'AUDIO' | 'ARQUIVOS';

const LEFT_COLUMN_TAB_ORDER: readonly LeftColumnTab[] = ['ROTEIRO', 'LETRAS', 'IMAGENS', 'VIDEOS', 'AUDIO', 'ARQUIVOS'];

function resolveSlideDirection(fromTab: LeftColumnTab, toTab: LeftColumnTab): PresenceDirection {
  const fromIndex = LEFT_COLUMN_TAB_ORDER.indexOf(fromTab);
  const toIndex = LEFT_COLUMN_TAB_ORDER.indexOf(toTab);
  if (toIndex > fromIndex) return 'left';
  if (toIndex < fromIndex) return 'right';
  return 'none';
}

async function ingestDocumentFile(file: File): Promise<PptxPresentation> {
  const base64Data = await encodeFileToBase64(file);
  if (file.name.toLowerCase().endsWith('.pdf')) {
    try {
      const rendered = await renderPdfFileToPresentation(file);
      return await pptxService.ingestPresentation(rendered, base64Data);
    } catch {
      return pptxService.ingestFile(file.name, base64Data);
    }
  }
  return pptxService.ingestFile(file.name, base64Data);
}

/**
 * Controla a aba ativa da coluna esquerda, hover de drag sobre a aba Roteiro e drop de arquivos locais.
 *
 * @param onAddCustomItem - Callback para adicionar itens convertidos diretamente ao roteiro.
 * @returns Estado reativo das abas e manipuladores de drag-and-drop de arquivos.
 */
export function useLeftColumnTabs(onAddCustomItem: (item: LiturgyItem) => void) {
  const queryClient = useQueryClient();
  const activeTab = useSignal<LeftColumnTab>('ROTEIRO');
  const slideDirection = useSignal<PresenceDirection>('none');
  const isRoteiroDropHover = useSignal(false);
  const roteiroHoverTimerRef = useRef<number | null>(null);

  const selectTab = (nextTab: LeftColumnTab) => {
    if (nextTab === activeTab.value) return;
    slideDirection.value = resolveSlideDirection(activeTab.value, nextTab);
    activeTab.value = nextTab;
  };

  useEffect(() => {
    void queryClient.prefetchQuery(mediaCatalogQueryOptions('IMAGE', 'MEDIA'));
    void queryClient.prefetchQuery(mediaCatalogQueryOptions('VIDEO', 'MEDIA'));
    void queryClient.prefetchQuery(mediaCatalogQueryOptions('AUDIO', 'MEDIA'));
  }, [queryClient]);

  const clearHoverTimer = () => {
    if (roteiroHoverTimerRef.current !== null) {
      window.clearTimeout(roteiroHoverTimerRef.current);
      roteiroHoverTimerRef.current = null;
    }
  };

  const handleRoteiroTabDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    const isInternal = isInternalCordisDrag(event.dataTransfer);
    event.dataTransfer.dropEffect = 'copy';
    isRoteiroDropHover.value = true;
    // Never auto-switch tabs mid-drag for internal Cordis items, as unmounting the drag source cancels HTML5 DnD.
    if (!isInternal && activeTab.value !== 'ROTEIRO' && roteiroHoverTimerRef.current === null) {
      roteiroHoverTimerRef.current = window.setTimeout(() => {
        selectTab('ROTEIRO');
        roteiroHoverTimerRef.current = null;
      }, 350);
    }
  };

  const handleRoteiroTabDragLeave = () => {
    isRoteiroDropHover.value = false;
    clearHoverTimer();
  };

  const handleOsFilesDropOnRoteiro = async (files: FileList) => {
    for (const file of Array.from(files)) {
      const lowerName = file.name.toLowerCase();
      if (lowerName.endsWith('.pptx') || lowerName.endsWith('.pdf')) {
        const created = await ingestDocumentFile(file);
        onAddCustomItem({
          id: `item-pptx-${Date.now()}`,
          type: 'PPTX',
          title: created.title,
          fileSrc: created.id,
          slidesCount: created.slides.length,
        });
      } else {
        try {
          const uploaded = await mediaService.uploadFile(file);
          const streamUrl = `/api/media/stream/${encodeURIComponent(uploaded.id)}`;
          onAddCustomItem({
            id: `item-media-${Date.now()}`,
            type: 'MEDIA',
            title: uploaded.name,
            mediaSrc: streamUrl,
            mediaType: uploaded.type,
          });
        } catch {
          // Ignora falha de upload individual
        }
      }
    }
  };

  return {
    activeTab,
    slideDirection,
    selectTab,
    isRoteiroDropHover,
    clearHoverTimer,
    handleRoteiroTabDragOver,
    handleRoteiroTabDragLeave,
    handleOsFilesDropOnRoteiro,
  };
}
