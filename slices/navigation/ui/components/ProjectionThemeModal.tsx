/**
 * @module slices/navigation/ui/components/ProjectionThemeModal
 * @description Modal de configuração do Tema Global da projeção com abas limpas (`Fundos` / `Tipografia`).
 */

import { useSignal } from '@preact/signals-react';
import { Aperture, Image, Layers, Paintbrush, SlidersHorizontal } from '@ui/components/ui/icons';
import { ShaderStudioModal } from '@slices/shader-studio/ui/components/ShaderStudioModal';
import { Button } from '@ui/components/ui/button';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import type { GlobalThemeConfig } from '../../contracts/projector-contracts';
import { useProjectionThemeDraft } from '../hooks/useProjectionThemeDraft';
import { ThemeBackgroundPicker } from './ThemeBackgroundPicker';
import { ThemeTransitionsSection } from './ThemeTransitionsSection';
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

type ThemeModalTab = 'BACKGROUNDS' | 'TYPOGRAPHY' | 'TRANSITIONS';

/**
 * Modal do Tema Global dividido em `Fundos` e `Tipografia` sobre superfície Obsidian Smoke limpa.
 */
export function ProjectionThemeModal({ isOpen, onClose, globalTheme }: ProjectionThemeModalProps) {
  const activeTab = useSignal<ThemeModalTab>('BACKGROUNDS');
  const isStudioOpen = useSignal(false);
  const themeDraft = useProjectionThemeDraft(isOpen, globalTheme);
  const { draft, isSaving, updateDraft, resetDefaults, saveTheme } = themeDraft;

  if (isOpen && isStudioOpen.value) {
    return (
      <ShaderStudioModal
        isOpen
        globalTheme={draft}
        onClose={() => {
          isStudioOpen.value = false;
        }}
      />
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" height="fixed-xl" align="top" testId="projection-theme-modal">
      <ModalHeader
        icon={<Paintbrush className="h-4 w-4" />}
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
            <SegmentedControlItem
              size="sm"
              active={activeTab.value === 'TRANSITIONS'}
              onClick={() => {
                activeTab.value = 'TRANSITIONS';
              }}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Transições</span>
            </SegmentedControlItem>
          </SegmentedControl>
        }
      />

      <ModalBody
        padding={activeTab.value === 'TRANSITIONS' ? 'none' : 'lg'}
        scrollable={activeTab.value !== 'TRANSITIONS'}
      >
        <PresencePanel
          contentKey={activeTab.value}
          direction="up"
          speed="fast"
          mode="enter-only"
          className={activeTab.value === 'TRANSITIONS' ? 'h-full min-h-0' : undefined}
        >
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
          ) : activeTab.value === 'TYPOGRAPHY' ? (
            <div className="flex flex-col gap-5 text-xs">
              <ThemeTypographyFields draft={draft} onUpdateDraft={updateDraft} />
              <ThemeTypographyPreview draft={draft} />
            </div>
          ) : (
            <ThemeTransitionsSection draft={draft} onUpdateDraft={updateDraft} />
          )}
        </PresencePanel>
      </ModalBody>

      <ModalFooter className="justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={resetDefaults}>
            Restaurar Padrões
          </Button>
          {activeTab.value === 'BACKGROUNDS' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                isStudioOpen.value = true;
              }}
            >
              <Aperture className="h-3.5 w-3.5" />
              <span>Criar Fundo</span>
            </Button>
          )}
        </div>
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
