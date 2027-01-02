/**
 * @module slices/navigation/ui/components/ProjectionThemeModal
 * @description Modal padronizado de configuração do Tema Global da projeção com abas limpas (`Fundos` / `Tipografia`).
 */

import { useSignal } from '@preact/signals-react';
import { Image, Paintbrush, SlidersHorizontal } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Separator } from '@ui/components/ui/separator';
import { Surface } from '@ui/components/ui/surface';
import type { GlobalThemeConfig } from '../../../contracts/projector-contracts';
import { useProjectionThemeDraft } from '../../hooks/useProjectionThemeDraft';
import { ThemeBackgroundPicker } from './ThemeBackgroundPicker';
import { ThemeTypographyFields } from './ThemeTypographyFields';
import { ThemeTypographyPreview } from './ThemeTypographyPreview';

/**
 * Propriedades do modal de Tema Global da projeção.
 */
interface ProjectionThemeModalProps {
  isOpen: boolean;
  onClose: () => void;
  globalTheme: GlobalThemeConfig;
}

type ThemeModalTab = 'BACKGROUNDS' | 'TYPOGRAPHY';

/**
 * Modal do Tema Global dividido em `Fundos` e `Tipografia` sobre superfície Obsidian Smoke limpa.
 */
export function ProjectionThemeModal({ isOpen, onClose, globalTheme }: ProjectionThemeModalProps) {
  const activeTab = useSignal<ThemeModalTab>('BACKGROUNDS');
  const themeDraft = useProjectionThemeDraft(isOpen, globalTheme);
  const { draft, isSaving, updateDraft, resetDefaults, saveTheme } = themeDraft;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" height="fixed-lg" align="top" testId="projection-theme-modal">
      <ModalHeader
        icon={
          <Surface tone="elevated" border="all" radius="md" padding="xs" className="flex items-center justify-center">
            <Paintbrush className="h-4 w-4" />
          </Surface>
        }
        title="Tema da Projeção"
        onClose={onClose}
        actions={
          <SegmentedControl size="sm" tone="recessed">
            <SegmentedControlItem
              size="sm"
              active={activeTab.value === 'BACKGROUNDS'}
              onClick={() => {
                activeTab.value = 'BACKGROUNDS';
              }}
            >
              <Image className="h-3.5 w-3.5" />
              <span>Fundos</span>
            </SegmentedControlItem>
            <SegmentedControlItem
              size="sm"
              active={activeTab.value === 'TYPOGRAPHY'}
              onClick={() => {
                activeTab.value = 'TYPOGRAPHY';
              }}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Tipografia</span>
            </SegmentedControlItem>
          </SegmentedControl>
        }
      />

      <ModalBody padding="lg" scrollable>
        <PresencePanel contentKey={activeTab.value} direction="up" speed="fast" mode="enter-only">
          {activeTab.value === 'BACKGROUNDS' ? (
            <div className="flex flex-col gap-6 text-xs">
              <ThemeBackgroundPicker
                label="Fundo Padrão (Músicas & Textos)"
                value={draft.defaultBackground}
                mediaItems={themeDraft.worshipBackgrounds}
                allowNoneLabel="Padrão Escuro"
                uploadInputRef={themeDraft.worshipInputRef}
                isUploading={themeDraft.isUploadingScope === 'WORSHIP_BG'}
                onChange={defaultBackground => updateDraft(prev => ({ ...prev, defaultBackground }))}
                onUploadFiles={files => void themeDraft.uploadBackgrounds(files, 'WORSHIP_BG')}
                onDeleteItem={itemId => void themeDraft.deleteBackground(itemId, 'WORSHIP_BG')}
                onOpenFolder={() => void themeDraft.openBackgroundFolder('WORSHIP_BG')}
              />

              <ThemeBackgroundPicker
                label="Fundo para Leituras Bíblicas"
                value={
                  draft.bibleBackground ?? {
                    type: 'none',
                    source: '',
                    muted: true,
                    loop: false,
                  }
                }
                mediaItems={themeDraft.bibleBackgrounds}
                allowNoneLabel="Usar Fundo Padrão"
                uploadInputRef={themeDraft.bibleInputRef}
                isUploading={themeDraft.isUploadingScope === 'BIBLE_BG'}
                onChange={bibleBackground => updateDraft(prev => ({ ...prev, bibleBackground }))}
                onUploadFiles={files => void themeDraft.uploadBackgrounds(files, 'BIBLE_BG')}
                onDeleteItem={itemId => void themeDraft.deleteBackground(itemId, 'BIBLE_BG')}
                onOpenFolder={() => void themeDraft.openBackgroundFolder('BIBLE_BG')}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-6 text-xs lg:grid-cols-[minmax(0,1.25fr)_auto_minmax(0,1fr)] lg:gap-0">
              <div className="min-w-0 lg:pr-5">
                <ThemeTypographyPreview draft={draft} />
              </div>
              <Separator orientation="vertical" tone="subtle" className="hidden lg:block" />
              <div className="min-w-0 lg:pl-5">
                <ThemeTypographyFields draft={draft} onUpdateDraft={updateDraft} />
              </div>
            </div>
          )}
        </PresencePanel>
      </ModalBody>

      <ModalFooter className="justify-between">
        <Button variant="ghost" size="sm" onClick={resetDefaults}>
          Restaurar Padrões
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Fechar
          </Button>
          <StatefulButton
            size="sm"
            status={isSaving ? 'pending' : 'idle'}
            pendingLabel="Salvando..."
            onClick={() => void saveTheme()}
          >
            Salvar Tema Global
          </StatefulButton>
        </div>
      </ModalFooter>
    </Modal>
  );
}
