/**
 * @module slices/songs/ui/components/SongImporterModal
 * @description Editor Visual de Músicas (estilo MusicView.java) com preview 16:9 em tempo real, fundo associado, busca online sem API key e importação .zip.
 */

import { X, CheckCircle2, AlertCircle, FileArchive, Globe, Music } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import type { Song } from '../../contracts/song-contracts';
import { useSongImporterController, type SongImporterTab } from '../hooks/useSongImporterController';
import { SongEditorTab } from './SongEditorTab';
import { SongOnlineSearchTab } from './SongOnlineSearchTab';

/**
 * Propriedades do modal unificado de edição, busca online e importação de músicas.
 */
interface SongImporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImported?: () => void;
  songToEdit?: Song | null;
}

const IMPORTER_TABS: Array<{ id: SongImporterTab; label: string; icon?: typeof Globe }> = [
  { id: 'EDITOR', label: 'Editor / Nova Música' },
  { id: 'ONLINE', label: 'Buscar na Internet', icon: Globe },
  { id: 'BACKUP', label: 'Importar Backup (.zip)', icon: FileArchive },
];

function renderImporterTabBody(
  activeTab: SongImporterTab,
  controller: ReturnType<typeof useSongImporterController>,
  songToEdit?: Song | null,
) {
  if (activeTab === 'EDITOR') {
    return (
      <SongEditorTab
        title={controller.title.value}
        artist={controller.artist.value}
        rawLyrics={controller.rawLyrics.value}
        selectedBgId={controller.selectedBgId.value}
        mediaItems={controller.mediaItems.value}
        liveSlides={controller.liveSlides.value}
        selectedMediaBg={controller.selectedMediaBg.value}
        isSaving={controller.isSaving.value}
        isEditing={Boolean(songToEdit)}
        onChangeTitle={value => {
          controller.title.value = value;
        }}
        onChangeArtist={value => {
          controller.artist.value = value;
        }}
        onChangeLyrics={value => {
          controller.rawLyrics.value = value;
        }}
        onChangeSelectedBgId={value => {
          controller.selectedBgId.value = value;
        }}
        onSave={() => void controller.handleSaveEditorSong()}
      />
    );
  }

  if (activeTab === 'ONLINE') {
    return (
      <SongOnlineSearchTab
        query={controller.onlineQuery.value}
        results={controller.onlineResults.value}
        isSearching={controller.isSearchingOnline.value}
        isFetchingLyrics={controller.isFetchingLyrics.value}
        isSaving={controller.isSaving.value}
        previewSong={controller.previewOnlineSong.value}
        onChangeQuery={value => {
          controller.onlineQuery.value = value;
        }}
        onSearch={event => void controller.handleSearchOnline(event)}
        onSelectResult={musId => void controller.handleFetchOnlineSong(musId)}
        onLoadIntoEditor={controller.handleLoadOnlineIntoEditor}
        onSaveDirect={song => void controller.handleSaveOnlineDirect(song)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-dashed border-zinc-800 bg-zinc-950/50 p-6">
      <span className="font-semibold text-zinc-400 text-sm">Importar Backup Completo do Holyrics (.zip)</span>
      <p className="text-zinc-400">
        Selecione um arquivo de backup (.zip) exportado do Holyrics para importar todas as músicas automaticamente para
        o acervo.
      </p>
      <Input type="file" accept=".zip" onChange={controller.handleZipFileSelect} disabled={controller.isSaving.value} />
    </div>
  );
}

function renderStatusBanner(status: { type: 'success' | 'error'; text: string } | null) {
  if (!status) return null;
  const isError = status.type === 'error';
  return (
    <div
      className={`mt-4 flex items-center gap-2 rounded-lg border px-3 py-2 ${
        isError
          ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      }`}
    >
      {isError ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
      <span>{status.text}</span>
    </div>
  );
}

/**
 * Modal unificado de Edição Visual de Músicas, Busca Online e Importação de Backup.
 *
 * @param props - Propriedades do modal.
 * @returns Elemento JSX do modal ou null.
 */
export function SongImporterModal({ isOpen, onClose, onImported, songToEdit }: SongImporterModalProps) {
  const controller = useSongImporterController(isOpen, songToEdit, onImported);

  if (!isOpen) return null;

  const activeTab = controller.activeTab.value;
  const selectTab = (tab: SongImporterTab) => {
    controller.activeTab.value = tab;
    controller.status.value = null;
  };
  const modalTitle = songToEdit
    ? `Editar Música: ${controller.title.value || songToEdit.title}`
    : 'Acervo & Editor de Músicas';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-5 py-3">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Music className="h-4 w-4 text-zinc-400" />
              <h2 className="text-sm font-semibold text-white">{modalTitle}</h2>
            </div>

            <div className="flex items-center gap-0.5 rounded-lg bg-zinc-950/80 p-0.5 border border-zinc-800 text-xs">
              {IMPORTER_TABS.map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => selectTab(tab.id)}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition ${
                      activeTab === tab.id ? 'bg-sky-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {Icon && <Icon className="h-3.5 w-3.5" />}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 text-xs">
          {renderImporterTabBody(activeTab, controller, songToEdit)}
          {renderStatusBanner(controller.status.value)}
        </div>
      </div>
    </div>
  );
}
