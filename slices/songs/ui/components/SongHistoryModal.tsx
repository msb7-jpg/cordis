/**
 * @module slices/songs/ui/components/SongHistoryModal
 * @description Modal de Histórico e Relatório de Execução de Músicas (RF-12).
 * Exibe tanto o ranking de frequência (`playCount`) quanto o log cronológico das músicas cantadas.
 */

import { useSignal } from '@preact/signals-react';
import { useQuery } from '@tanstack/react-query';
import { History, BarChart3, Clock } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { AnimatedHeight } from '@ui/components/ui/motion/animated-height';
import { PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Surface } from '@ui/components/ui/surface';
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

  const stats = statsQuery.data ?? [];
  const entries = historyQuery.data ?? [];

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" height="content" align="top" testId="song-history-modal">
      <ModalHeader
        icon={<History className="h-4 w-4" strokeWidth={1.75} />}
        title="Histórico & Relatório de Execução Musical"
        onClose={onClose}
      />

      <Surface tone="canvas" border="bottom" padding="bar-lg" className="flex items-center shrink-0">
        <SegmentedControl tone="recessed">
          <SegmentedControlItem
            active={viewMode.value === 'stats'}
            onClick={() => {
              viewMode.value = 'stats';
            }}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span className="tabular-nums">Mais Cantadas ({stats.length})</span>
          </SegmentedControlItem>
          <SegmentedControlItem
            active={viewMode.value === 'timeline'}
            onClick={() => {
              viewMode.value = 'timeline';
            }}
          >
            <Clock className="h-3.5 w-3.5" />
            <span className="tabular-nums">Linha do Tempo ({entries.length})</span>
          </SegmentedControlItem>
        </SegmentedControl>
      </Surface>

      <ModalBody padding="md">
        <AnimatedHeight>
          <PresencePanel contentKey={viewMode.value} direction="up" speed="fast" mode="enter-only">
            {viewMode.value === 'stats' ? (
              stats.length === 0 ? (
                <EmptyState title="Nenhuma música executada ainda nos cultos registrados." />
              ) : (
                <Surface divided className="flex flex-col">
                  {stats.map((stat, idx) => (
                    <div key={stat.songId} className="flex items-center justify-between gap-3 px-2 py-2.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="w-5 shrink-0 font-mono text-xs tabular-nums text-subtle-foreground">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground-strong">{stat.title}</p>
                          <p className="truncate text-caption text-muted-foreground">
                            {stat.artist || 'Autor desconhecido'} • Última vez:{' '}
                            {new Date(stat.lastPlayedAt).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge variant="secondary">{stat.playCount}x executada</Badge>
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
                  ))}
                </Surface>
              )
            ) : entries.length === 0 ? (
              <EmptyState title="Nenhuma música registrada na linha do tempo." />
            ) : (
              <Surface divided className="flex flex-col">
                {entries.map(entry => (
                  <div key={entry.id} className="flex items-center justify-between gap-3 px-2 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground-strong">{entry.title}</p>
                      <p className="truncate text-caption text-muted-foreground">{entry.artist}</p>
                    </div>
                    <span className="shrink-0 font-mono text-caption text-muted-foreground">
                      {new Date(entry.playedAt).toLocaleString('pt-BR')}
                    </span>
                  </div>
                ))}
              </Surface>
            )}
          </PresencePanel>
        </AnimatedHeight>
      </ModalBody>
    </Modal>
  );
}
