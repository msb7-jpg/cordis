/**
 * @module slices/navigation/ui/components/ProjectionThemeModal
 * @description Modal de configuração do Tema Global da projeção (fundo padrão, fundo bíblico e tipografia padrão - FEAT-013).
 */

import { Palette } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { StatefulButton } from '@ui/components/ui/stateful-button';
import { ColorInput } from '@ui/components/ui/color-input';
import { Field } from '@ui/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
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
  const { draft, isSaving, updateDraft, resetDefaults, saveTheme } = themeDraft;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" height="content" align="top" testId="projection-theme-modal">
      <ModalHeader
        icon={<Palette className="h-4 w-4" />}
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

          <Surface border="top" padding="t-md" gap="md" className="grid grid-cols-1 sm:grid-cols-2">
            <Field label="Fonte Padrão">
              <Select
                value={draft.fontFamily}
                onValueChange={nextFont => updateDraft(prev => ({ ...prev, fontFamily: nextFont }))}
              >
                <SelectTrigger aria-label="Fonte Padrão">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROJECTION_FONT_FAMILIES.map(font => (
                    <SelectItem key={font.label} value={font.value}>
                      {font.label}
                    </SelectItem>
                  ))}
                </SelectContent>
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
                onValueChange={nextVertical =>
                  updateDraft(prev => ({
                    ...prev,
                    alignment: {
                      ...prev.alignment,
                      vertical: nextVertical as 'top' | 'center' | 'bottom',
                    },
                  }))
                }
              >
                <SelectTrigger aria-label="Alinhamento Vertical">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="top">Superior</SelectItem>
                  <SelectItem value="center">Centralizado</SelectItem>
                  <SelectItem value="bottom">Inferior</SelectItem>
                </SelectContent>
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
                value={[draft.safeAreaMarginPercent]}
                onValueChange={([nextValue]) => {
                  if (nextValue !== undefined) {
                    updateDraft(prev => ({ ...prev, safeAreaMarginPercent: nextValue }));
                  }
                }}
              />
            </div>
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
