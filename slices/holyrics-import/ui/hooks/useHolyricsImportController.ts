/**
 * @module slices/holyrics-import/ui/hooks/useHolyricsImportController
 * @description Controlador headless (Preact Signals) para o fluxo de importação do Holyrics: origem → revisão → resultado.
 */

import { useComputed, useSignal } from '@preact/signals-react';
import { useQueryClient } from '@tanstack/react-query';
import { songKeys } from '@slices/songs/ui/queries/songs-query-keys';
import { bibleKeys } from '@slices/bible/ui/queries/bible-query-keys';
import { mediaQueryKeys } from '@slices/media/ui/queries/media-queries';
import type {
  DetectedHolyricsInstall,
  HolyricsApplyResult,
  HolyricsScanResult,
  ImportSupportStatus,
} from '../../contracts/holyrics-import-contracts';
import { holyricsImportService } from '../services/holyrics-import-service';
import { useHolyricsAutoDetect } from './useHolyricsAutoDetect';

/** Etapa ativa no assistente de importação do Holyrics. */
type HolyricsImportStep = 'source' | 'review' | 'result';
/** Filtro de status exibido na etapa de revisão. */
export type HolyricsReviewFilter = 'all' | ImportSupportStatus;

/**
 * Gerencia estado de leitura, auto-detecção no host, seleção seletiva e aplicação da importação do Holyrics.
 *
 * @param isOpen - Indica se o modal está aberto para disparar a auto-detecção do host.
 * @returns Estado reativo e ações do assistente de importação.
 */
export function useHolyricsImportController(isOpen: boolean) {
  const queryClient = useQueryClient();
  const step = useSignal<HolyricsImportStep>('source');
  const isBusy = useSignal(false);
  const isDetecting = useSignal(false);
  const errorMessage = useSignal<string | null>(null);
  const folderPath = useSignal('');
  const detectedInstalls = useSignal<DetectedHolyricsInstall[]>([]);
  const scanResult = useSignal<HolyricsScanResult | null>(null);
  const applyResult = useSignal<HolyricsApplyResult | null>(null);
  const selectedIds = useSignal<Set<string>>(new Set());
  const overwriteExisting = useSignal(false);
  const activeFilter = useSignal<HolyricsReviewFilter>('all');

  const counts = useComputed(() => {
    const items = scanResult.value?.items ?? [];
    return {
      total: items.length,
      importable: items.filter(entry => entry.status === 'importable').length,
      partial: items.filter(entry => entry.status === 'partial').length,
      unsupported: items.filter(entry => entry.status === 'unsupported').length,
    };
  });

  const filteredItems = useComputed(() => {
    const items = scanResult.value?.items ?? [];
    const currentFilter = activeFilter.value;
    if (currentFilter === 'all') return items;
    return items.filter(entry => entry.status === currentFilter);
  });

  const selectedCount = useComputed(() => selectedIds.value.size);

  const hydrateFromScan = (result: HolyricsScanResult) => {
    scanResult.value = result;
    const defaults = new Set<string>();
    for (const item of result.items) {
      if (item.selectedByDefault && item.status !== 'unsupported') {
        defaults.add(item.id);
      }
    }
    selectedIds.value = defaults;
    activeFilter.value = 'all';
    step.value = 'review';
  };

  const scanFiles = async (files: File[]) => {
    if (files.length === 0) return;
    isBusy.value = true;
    errorMessage.value = null;
    try {
      const result = await holyricsImportService.scanUploadedFiles(files);
      hydrateFromScan(result);
    } catch (err) {
      errorMessage.value = err instanceof Error ? err.message : 'Falha ao analisar os arquivos do Holyrics.';
    } finally {
      isBusy.value = false;
    }
  };

  const scanLocalFolder = async (overridePath?: string) => {
    const trimmed = (overridePath ?? folderPath.value).trim();
    if (!trimmed) {
      errorMessage.value = 'Informe o caminho completo da pasta Holyrics/files.';
      return;
    }
    folderPath.value = trimmed;
    isBusy.value = true;
    errorMessage.value = null;
    try {
      const result = await holyricsImportService.scanFolder(trimmed);
      hydrateFromScan(result);
    } catch (err) {
      errorMessage.value = err instanceof Error ? err.message : 'Falha ao ler a pasta informada.';
    } finally {
      isBusy.value = false;
    }
  };

  useHolyricsAutoDetect({
    isOpen,
    detectedInstalls,
    folderPath,
    isDetecting,
    isBusy,
    errorMessage,
    onAutoScanComplete: hydrateFromScan,
  });

  const toggleItem = (itemId: string) => {
    const next = new Set(selectedIds.value);
    if (next.has(itemId)) {
      next.delete(itemId);
    } else {
      next.add(itemId);
    }
    selectedIds.value = next;
  };

  const selectAllSupported = () => {
    const items = scanResult.value?.items ?? [];
    const next = new Set<string>();
    for (const item of items) {
      if (item.status !== 'unsupported') next.add(item.id);
    }
    selectedIds.value = next;
  };

  const clearSelection = () => {
    selectedIds.value = new Set();
  };

  const applySelected = async () => {
    const activeScan = scanResult.value;
    if (!activeScan || selectedIds.value.size === 0) return;
    isBusy.value = true;
    errorMessage.value = null;
    try {
      const report = await holyricsImportService.applyImport({
        scanId: activeScan.scanId,
        selectedItemIds: Array.from(selectedIds.value),
        overwriteExisting: overwriteExisting.value,
      });
      applyResult.value = report;
      step.value = 'result';
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: songKeys.all }),
        queryClient.invalidateQueries({ queryKey: bibleKeys.all }),
        queryClient.invalidateQueries({ queryKey: mediaQueryKeys.all }),
      ]);
    } catch (err) {
      errorMessage.value = err instanceof Error ? err.message : 'Erro ao aplicar os itens selecionados.';
    } finally {
      isBusy.value = false;
    }
  };

  const reset = () => {
    const activeScan = scanResult.value;
    if (activeScan && step.value !== 'result') {
      void holyricsImportService.discardScan(activeScan.scanId);
    }
    step.value = 'source';
    isBusy.value = false;
    errorMessage.value = null;
    scanResult.value = null;
    applyResult.value = null;
    selectedIds.value = new Set();
    activeFilter.value = 'all';
  };

  return {
    step,
    isBusy,
    isDetecting,
    errorMessage,
    folderPath,
    detectedInstalls,
    scanResult,
    applyResult,
    selectedIds,
    selectedCount,
    overwriteExisting,
    activeFilter,
    counts,
    filteredItems,
    scanFiles,
    scanLocalFolder,
    toggleItem,
    selectAllSupported,
    clearSelection,
    applySelected,
    reset,
  };
}
