/**
 * @module slices/navigation/ui/components/ProjectionThemeModal
 * @description Modal de configuração do Tema Global da projeção (fundo padrão, fundo bíblico e tipografia padrão - FEAT-013).
 */

import { Paintbrush } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { Surface } from '@ui/components/ui/surface';
import type { GlobalThemeConfig } from '../../contracts/projector-contracts';
import { useProjectionThemeDraft } from '../hooks/useProjectionThemeDraft';
import { ThemeBackgroundPicker } from './ThemeBackgroundPicker';
import { ThemeTypographyFields } from './ThemeTypographyFields';

/**
 * Propriedades do modal de Tema Global da projeção.
 */
interface ProjectionThemeModalProps {
  isOpen: boolean;
  onClose: () => void;
  globalTheme: GlobalThemeConfig;
}

/**
 * Modal do Tema Global para configurar fundos padrão, fundo bíblico e tipografia (FEAT-013).
 */
export function ProjectionThemeModal({ isOpen, onClose, globalTheme }: ProjectionThemeModalProps) {
  const themeDraft = useProjectionThemeDraft(isOpen, globalTheme);
  const { draft, isSaving, updateDraft, resetDefaults, saveTheme } = themeDraft;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" height="content" align="top" testId="projection-theme-modal">
      <ModalHeader
        icon={<Paintbrush className="h-4 w-4" />}
        title="Tema Global da Projeção"
        description="Bibliotecas isoladas para fundos de louvor, leituras bíblicas e tipografia global"
        onClose={onClose}
      />

      <ModalBody padding="lg">
        <div className="flex flex-col gap-5 text-xs">
          <ThemeBackgroundPicker
            label="Fundo Padrão Global (Músicas & Textos sem Fundo)"
            value={draft.defaultBackground}
            mediaItems={themeDraft.worshipBackgrounds}
            allowNoneLabel="Padrão Escuro (#0F172A)"
            uploadInputRef={themeDraft.worshipInputRef}
            isUploading={themeDraft.isUploadingScope === 'WORSHIP_BG'}
            onChange={defaultBackground => updateDraft(prev => ({ ...prev, defaultBackground }))}
            onUploadFiles={files => void themeDraft.uploadBackgrounds(files, 'WORSHIP_BG')}
            onDeleteItem={itemId => void themeDraft.deleteBackground(itemId, 'WORSHIP_BG')}
            onOpenFolder={() => void themeDraft.openBackgroundFolder('WORSHIP_BG')}
          />

          <Surface border="top" padding="t-md">
            <ThemeBackgroundPicker
              label="Fundo Específico para Leituras Bíblicas"
              value={
                draft.bibleBackground ?? {
                  type: 'none',
                  source: '',
                  muted: true,
                  loop: false,
                }
              }
              mediaItems={themeDraft.bibleBackgrounds}
              allowNoneLabel="Usar Fundo Global"
              uploadInputRef={themeDraft.bibleInputRef}
              isUploading={themeDraft.isUploadingScope === 'BIBLE_BG'}
              onChange={bibleBackground => updateDraft(prev => ({ ...prev, bibleBackground }))}
              onUploadFiles={files => void themeDraft.uploadBackgrounds(files, 'BIBLE_BG')}
              onDeleteItem={itemId => void themeDraft.deleteBackground(itemId, 'BIBLE_BG')}
              onOpenFolder={() => void themeDraft.openBackgroundFolder('BIBLE_BG')}
            />
          </Surface>

          <Surface border="top" padding="t-md">
            <ThemeTypographyFields draft={draft} onUpdateDraft={updateDraft} />
          </Surface>
        </div>
      </ModalBody>

      <ModalFooter className="justify-between">
        <Button variant="ghost" size="sm" onClick={resetDefaults}>
          Restaurar Padrões
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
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
