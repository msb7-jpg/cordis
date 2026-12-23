/**
 * @module slices/holyrics-import/ui/hooks/useHolyricsAutoDetect
 * @description Executa auto-detecção e varredura inicial da instalação local do Holyrics ao abrir o modal.
 */

import { useEffect, useRef } from 'react';
import type { Signal } from '@preact/signals-react';
import type { DetectedHolyricsInstall, HolyricsScanResult } from '../../contracts/holyrics-import-contracts';
import { holyricsImportService } from '../services/holyrics-import-service';

interface AutoDetectTargets {
  isOpen: boolean;
  detectedInstalls: Signal<DetectedHolyricsInstall[]>;
  folderPath: Signal<string>;
  isDetecting: Signal<boolean>;
  isBusy: Signal<boolean>;
  errorMessage: Signal<string | null>;
  onAutoScanComplete: (result: HolyricsScanResult) => void;
}

/**
 * Dispara `GET /api/holyrics-import/detect` ao abrir o modal e escaneia automaticamente a primeira instalação encontrada.
 *
 * @param targets - Sinais de estado e callback de conclusão da varredura automática.
 */
export function useHolyricsAutoDetect(targets: AutoDetectTargets): void {
  const { isOpen, detectedInstalls, folderPath, isDetecting, isBusy, errorMessage, onAutoScanComplete } = targets;
  const hasAutoScannedRef = useRef(false);
  const onCompleteRef = useRef(onAutoScanComplete);

  useEffect(() => {
    onCompleteRef.current = onAutoScanComplete;
  }, [onAutoScanComplete]);

  useEffect(() => {
    if (!isOpen) {
      hasAutoScannedRef.current = false;
      return;
    }
    if (hasAutoScannedRef.current) return;
    hasAutoScannedRef.current = true;

    const abortController = new AbortController();
    isDetecting.value = true;
    errorMessage.value = null;

    void holyricsImportService
      .detectInstalls(abortController.signal)
      .then(async response => {
        detectedInstalls.value = response.installs;
        const primary = response.installs[0];
        if (!primary) return;
        folderPath.value = primary.path;
        isBusy.value = true;
        try {
          const scan = await holyricsImportService.scanFolder(primary.path);
          if (!abortController.signal.aborted) onCompleteRef.current(scan);
        } finally {
          if (!abortController.signal.aborted) isBusy.value = false;
        }
      })
      .catch(err => {
        if (abortController.signal.aborted) return;
        errorMessage.value = err instanceof Error ? err.message : 'Não foi possível verificar o Holyrics no host.';
      })
      .finally(() => {
        if (!abortController.signal.aborted) isDetecting.value = false;
      });

    return () => abortController.abort();
  }, [isOpen, detectedInstalls, folderPath, isDetecting, isBusy, errorMessage]);
}
