/**
 * @module slices/songs/ui/components/SongHistoryModal
 * @description Modal de Histórico e Relatório de Execução de Músicas (RF-12).
 * Exibe tanto o ranking de frequência (`playCount`) quanto o log cronológico das músicas cantadas.
 */

import { useSignal } from '@preact/signals-react';
import { useQuery } from '@tanstack/react-query';
import { X, History, BarChart3, Clock } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import { Badge } from '@ui/components/ui/badge';
import { songsService } from '../services/songs-service';
import { songKeys } from '../queries/songs-query-keys';

/**
 * Propriedades do modal de histórico e relatório de execução de músicas.
 */
interface SongHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSong?: (songId: string) => void;
}

/**
 * Modal de consulta ao histórico de execução e frequência de louvores (RF-12).
 *
 * @param props - Propriedades do modal contendo visibilidade e callbacks.
 * @returns Elemento JSX do modal ou null.
 */
export function SongHistoryModal({ isOpen, onClose, onSelectSong }: SongHistoryModalProps) {
  const viewMode = useSignal<'stats' | 'timeline'>('stats');

  const statsQuery = useQuery({
    queryKey: [...songKeys.all, 'usage-stats', 30] as const,
    queryFn: ({ signal }) => songsService.getUsageStats(30, signal),
    enabled: isOpen,
  });

  const historyQuery = useQuery({
    queryKey: [...songKeys.all, 'history', 50] as const,
    queryFn: ({ signal }) => songsService.getHistory(50, signal),
    enabled: isOpen,
  });

  if (!isOpen) return null;

  const stats = statsQuery.data ?? [];
  const entries = historyQuery.data ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-zinc-400" />
            <h2 className="text-sm font-semibold text-white">Histórico & Relatório de Execução Musical</h2>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center border-b border-zinc-800 bg-zinc-950 px-5 py-2.5">
          <div className="inline-flex rounded-lg bg-zinc-950/80 p-0.5 border border-zinc-800">
            <button
              type="button"
              onClick={() => {
                viewMode.value = 'stats';
              }}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-[11px] font-medium transition ${
                viewMode.value === 'stats'
                  ? 'bg-zinc-800 text-zinc-100 ring-1 ring-zinc-600'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span className="tabular-nums">Mais Cantadas ({stats.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                viewMode.value = 'timeline';
              }}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-[11px] font-medium transition ${
                viewMode.value === 'timeline'
                  ? 'bg-zinc-800 text-zinc-100 ring-1 ring-zinc-600'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span className="tabular-nums">Linha do Tempo ({entries.length})</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {viewMode.value === 'stats' ? (
            <div className="flex flex-col gap-2">
              {stats.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500">
                  Nenhuma música executada ainda nos cultos registrados.
                </p>
              ) : (
                stats.map((stat, idx) => (
                  <div
                    key={stat.songId}
                    className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-4 py-2.5 transition"
                  >
                    <div className="flex items-center gap-3">
                      <span className="tabular-nums font-mono text-xs text-zinc-500 w-5">#{idx + 1}</span>
                      <div>
                        <p className="text-xs font-semibold text-white">{stat.title}</p>
                        <p className="text-[11px] text-zinc-400">
                          {stat.artist || 'Autor desconhecido'} • Última vez:{' '}
                          {new Date(stat.lastPlayedAt).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="bible">{stat.playCount}x executada</Badge>
                      {onSelectSong && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            onSelectSong(stat.songId);
                            onClose();
                          }}
                        >
                          Abrir
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {entries.map(entry => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-800/40 px-4 py-2"
                >
                  <div>
                    <p className="text-xs font-semibold text-white">{entry.title}</p>
                    <p className="text-[11px] text-zinc-400">{entry.artist}</p>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {new Date(entry.playedAt).toLocaleString('pt-BR')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
