/**
 * @module slices/bible/ui/components/BibleDownloadModal
 * @description Modal do Gerenciador de Downloads e Traduções Bíblicas (RF-17).
 * Permite instalar e remover traduções (ACF, NVI, ARA, NAA, NVT, ARC, KJV) em tempo de execução sem reiniciar.
 */

import { useSignal } from '@preact/signals-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CircleCheck, Download, Trash2, BookOpen } from 'lucide-react';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { Surface } from '@ui/components/ui/surface';
import type { AvailableBibleDownloadItem } from '../../contracts/bible-contracts';
import { bibleService } from '../services/bible-service';
import { bibleKeys } from '../queries/bible-query-keys';

/**
 * Propriedades do modal de gerenciamento de traduções bíblicas offline.
 */
interface BibleDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Modal de gerenciamento e instalação de traduções bíblicas (RF-17).
 */
export function BibleDownloadModal({ isOpen, onClose }: BibleDownloadModalProps) {
  const queryClient = useQueryClient();
  const loadingId = useSignal<string | null>(null);
  const confirmingRemoveId = useSignal<string | null>(null);
  const actionError = useSignal<string | null>(null);

  const downloadsQuery = useQuery({
    queryKey: [...bibleKeys.all, 'downloads'] as const,
    queryFn: ({ signal }) => bibleService.listAvailableDownloads(signal),
    enabled: isOpen,
  });

  const items = downloadsQuery.data ?? [];
  const installedCount = items.filter(entry => entry.installed).length;

  const handleInstall = async (item: AvailableBibleDownloadItem) => {
    loadingId.value = item.id;
    actionError.value = null;
    try {
      await bibleService.installVersion(item.id, item.name);
      await queryClient.invalidateQueries({ queryKey: bibleKeys.versions() });
      await downloadsQuery.refetch();
    } catch (error) {
      actionError.value = error instanceof Error ? error.message : `Falha ao instalar ${item.id}.`;
    } finally {
      loadingId.value = null;
    }
  };

  const handleRemove = async (versionId: string) => {
    if (confirmingRemoveId.value !== versionId) {
      confirmingRemoveId.value = versionId;
      return;
    }
    confirmingRemoveId.value = null;
    loadingId.value = versionId;
    actionError.value = null;
    try {
      const updated = await bibleService.removeVersion(versionId);
      queryClient.setQueryData([...bibleKeys.all, 'downloads'], updated);
      await queryClient.invalidateQueries({ queryKey: bibleKeys.versions() });
    } catch (error) {
      actionError.value = error instanceof Error ? error.message : `Falha ao remover ${versionId}.`;
    } finally {
      loadingId.value = null;
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" testId="bible-download-modal">
      <ModalHeader
        icon={<BookOpen className="h-4 w-4" strokeWidth={1.75} />}
        title="Gerenciador de Traduções Bíblicas Offline"
        onClose={onClose}
      />

      <ModalBody padding="md">
        <div className="flex flex-col gap-2">
          {actionError.value && (
            <Surface
              tone="destructive"
              border="destructive"
              radius="lg"
              padding="bar-sm"
              gap="sm"
              textSize="caption"
              className="flex items-center"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{actionError.value}</span>
            </Surface>
          )}
          {items.map(item => (
            <Card key={item.id} variant="default" padding="md" gap="md" className="flex items-center justify-between">
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-muted-foreground">{item.id}</span>
                  <span className="truncate text-xs font-semibold text-foreground-strong">{item.name}</span>
                  <Badge variant="default">{item.language}</Badge>
                </div>
                <span className="mt-0.5 text-caption text-muted-foreground">
                  {item.installed
                    ? `${item.verseCount.toLocaleString('pt-BR')} versículos instalados offline`
                    : item.source === 'ONLINE'
                      ? 'Disponível para download online'
                      : 'Requer arquivo .bib local'}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {item.installed ? (
                  <>
                    <span
                      role="img"
                      aria-label="Instalada"
                      title="Tradução instalada offline"
                      className="inline-flex h-7 w-7 items-center justify-center text-live-foreground"
                    >
                      <CircleCheck className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    {installedCount > 1 && (
                      <Button
                        size={confirmingRemoveId.value === item.id ? 'sm' : 'icon'}
                        variant={confirmingRemoveId.value === item.id ? 'destructive' : 'ghost'}
                        disabled={loadingId.value === item.id}
                        onClick={() => void handleRemove(item.id)}
                        aria-label={`Remover ${item.name}`}
                        title={
                          confirmingRemoveId.value === item.id ? 'Clique novamente para confirmar' : 'Remover tradução'
                        }
                      >
                        {confirmingRemoveId.value === item.id ? (
                          <span>Confirmar?</span>
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    )}
                  </>
                ) : (
                  <Button size="sm" disabled={loadingId.value === item.id} onClick={() => void handleInstall(item)}>
                    <Download className="h-3.5 w-3.5" />
                    <span>{loadingId.value === item.id ? 'Instalando...' : 'Instalar'}</span>
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      </ModalBody>
    </Modal>
  );
}
