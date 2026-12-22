/**
 * @module slices/navigation/ui/components/ProjectionThemeModal
 * @description Modal de configuração do Tema Global da projeção (fundo padrão, fundo bíblico e tipografia padrão - FEAT-013).
 */

import { Palette } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { ColorInput } from '@ui/components/ui/color-input';
import { Field } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { Select } from '@ui/components/ui/select';
import { Slider } from '@ui/components/ui/slider';
import { Surface } from '@ui/components/ui/surface';
import type { GlobalThemeConfig } from '../../contracts/projector-contracts';
import { PROJECTION_FONT_FAMILIES } from '../hooks/projector-presets';
import { useProjectionThemeDraft } from '../hooks/useProjectionThemeDraft';
import { ThemeBackgroundPicker } from './ThemeBackgroundPicker';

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
  const { draft, isSaving, savedNotice, updateDraft, resetDefaults, saveTheme } = themeDraft;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" testId="projection-theme-modal">
      <ModalHeader
        icon={<Palette className="h-4 w-4" strokeWidth={1.75} />}
        title="Tema Global da Projeção"
        description="Bibliotecas isoladas para fundos de louvor, leituras bíblicas e tipografia global"
        onClose={onClose}
      />

      <ModalBody padding="lg">
        <div className="flex flex-col gap-4 text-xs">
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

          <Surface
            tone="base-subtle"
            border="all"
            radius="lg"
            padding="md"
            gap="md"
            className="grid grid-cols-1 sm:grid-cols-2"
          >
            <Field label="Fonte Padrão">
              <Select
                value={draft.fontFamily}
                onChange={event => updateDraft(prev => ({ ...prev, fontFamily: event.target.value }))}
              >
                {PROJECTION_FONT_FAMILIES.map(font => (
                  <option key={font.label} value={font.value}>
                    {font.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Cor do Texto">
              <div className="flex items-center gap-2">
                <ColorInput
                  value={draft.textColor}
                  aria-label="Cor do Texto"
                  onChange={event => updateDraft(prev => ({ ...prev, textColor: event.target.value }))}
                />
                <span className="font-mono text-caption text-foreground-soft">{draft.textColor}</span>
              </div>
            </Field>

            <Field label="Alinhamento Vertical">
              <Select
                value={draft.alignment.vertical}
                onChange={event =>
                  updateDraft(prev => ({
                    ...prev,
                    alignment: {
                      ...prev.alignment,
                      vertical: event.target.value as 'top' | 'center' | 'bottom',
                    },
                  }))
                }
              >
                <option value="top">Superior</option>
                <option value="center">Centralizado</option>
                <option value="bottom">Inferior</option>
              </Select>
            </Field>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-caption text-muted-foreground">
                <span>Margem Segura Padrão</span>
                <span className="font-mono tabular-nums text-foreground-secondary">{draft.safeAreaMarginPercent}%</span>
              </div>
              <Slider
                min={0}
                max={20}
                step={1}
                aria-label="Margem Segura Padrão"
                value={draft.safeAreaMarginPercent}
                onChange={event =>
                  updateDraft(prev => ({
                    ...prev,
                    safeAreaMarginPercent: Number(event.target.value),
                  }))
                }
              />
            </div>
          </Surface>
        </div>
      </ModalBody>

      <ModalFooter className="justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={resetDefaults}>
            Restaurar Padrões
          </Button>
          {savedNotice && <span className="text-caption text-live-foreground">Tema Global aplicado no telão.</span>}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Fechar
          </Button>
          <Button size="sm" disabled={isSaving} onClick={() => void saveTheme()}>
            {isSaving ? 'Salvando...' : 'Salvar Tema Global'}
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}
