/**
 * @module slices/bible/ui/components/BibleDownloadModal
 * @description Modal do Gerenciador de Downloads e Traduções Bíblicas (RF-17).
 * Permite instalar e remover traduções (ACF, NVI, ARA, NAA, NVT, ARC, KJV) em tempo de execução sem reiniciar.
 */

import { useSignal } from '@preact/signals-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { X, Download, Check, Trash2, BookOpen } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import { Badge } from '@ui/components/ui/badge';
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
 *
 * @param props - Propriedades do modal contendo `isOpen` e `onClose`.
 * @returns Elemento JSX do gerenciador de traduções ou null.
 */
export function BibleDownloadModal({ isOpen, onClose }: BibleDownloadModalProps) {
  const queryClient = useQueryClient();
  const loadingId = useSignal<string | null>(null);

  const downloadsQuery = useQuery({
    queryKey: [...bibleKeys.all, 'downloads'] as const,
    queryFn: ({ signal }) => bibleService.listAvailableDownloads(signal),
    enabled: isOpen,
  });

  const items = downloadsQuery.data ?? [];
  const installedCount = items.filter(entry => entry.installed).length;

  if (!isOpen) return null;

  const handleInstall = async (item: AvailableBibleDownloadItem) => {
    loadingId.value = item.id;
    try {
      await bibleService.installVersion(item.id, item.name);
      await queryClient.invalidateQueries({ queryKey: bibleKeys.versions() });
      await downloadsQuery.refetch();
    } finally {
      loadingId.value = null;
    }
  };

  const handleRemove = async (versionId: string) => {
    loadingId.value = versionId;
    try {
      const updated = await bibleService.removeVersion(versionId);
      queryClient.setQueryData([...bibleKeys.all, 'downloads'], updated);
      await queryClient.invalidateQueries({ queryKey: bibleKeys.versions() });
    } finally {
      loadingId.value = null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-zinc-400" />
            <h2 className="text-sm font-semibold text-white">Gerenciador de Traduções Bíblicas Offline</h2>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="flex flex-col gap-2">
            {items.map(item => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-4 py-3 transition"
              >
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-zinc-400">{item.id}</span>
                    <span className="text-xs font-semibold text-white">{item.name}</span>
                    <Badge variant="default">{item.language}</Badge>
                  </div>
                  <span className="mt-0.5 text-[11px] text-zinc-400">
                    {item.verseCount.toLocaleString('pt-BR')} versículos indexados via SQLite FTS5
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {item.installed ? (
                    <>
                      <Badge variant="success">
                        <Check className="h-3 w-3" />
                        <span>INSTALADA</span>
                      </Badge>
                      {installedCount > 1 && (
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={loadingId.value === item.id}
                          onClick={() => handleRemove(item.id)}
                          title="Remover tradução"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-zinc-400" />
                        </Button>
                      )}
                    </>
                  ) : (
                    <Button size="sm" disabled={loadingId.value === item.id} onClick={() => handleInstall(item)}>
                      <Download className="h-3.5 w-3.5" />
                      <span>{loadingId.value === item.id ? 'Instalando...' : 'Instalar'}</span>
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
