/**
 * @module slices/navigation/ui/components/SettingsModal
 * @description Modal estilo VS Code para editar `settings.json` com Monaco local, schema e validação Zod v4.
 */

import { lazy, Suspense } from 'react';
import { useComputed, useSignal } from '@preact/signals-react';
import { useAsyncAction } from '@ui/core/hooks/useAsyncAction';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Braces, RotateCcw, Save, WandSparkles } from '@ui/components/ui/icons';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@ui/components/ui/modal';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import { toast } from '@ui/components/ui/sonner';
import { CordisSettingsSchema, DEFAULT_CORDIS_SETTINGS, type CordisSettings } from '../../contracts/settings-contracts';
import { useSettingsQuery, useSettingsSchemaQuery, useUpdateSettingsMutation } from '../queries/settings-queries';

const LazyJsonEditor = lazy(() => import('@ui/components/ui/json-editor'));
const SETTINGS_SCHEMA_URI = 'cordis://settings.schema.json';
const SETTINGS_MODEL_URI = 'cordis://settings.json';

/** Propriedades do editor modal de configurações globais (`settings.json`). */
interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatSettingsJson(settings: CordisSettings): string {
  return `${JSON.stringify(settings, null, 2)}\n`;
}

function validateSettingsDraft(rawText: string): { parsed: CordisSettings | null; error: string | null } {
  try {
    const jsonValue: unknown = JSON.parse(rawText);
    const result = CordisSettingsSchema.safeParse(jsonValue);
    if (!result.success) {
      const issue = result.error.issues[0];
      const pathLabel = issue?.path.length ? `${issue.path.join('.')}: ` : '';
      return { parsed: null, error: `${pathLabel}${issue?.message ?? 'Configuração inválida.'}` };
    }
    return { parsed: result.data, error: null };
  } catch (error: unknown) {
    return { parsed: null, error: error instanceof Error ? error.message : 'JSON inválido.' };
  }
}

/**
 * Renderiza o editor modal de `settings.json` carregando Monaco sob demanda.
 */
export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { data: settings } = useSettingsQuery();
  const { data: schema } = useSettingsSchemaQuery(isOpen);
  const updateSettings = useUpdateSettingsMutation();
  const saveAction = useAsyncAction();

  const savedSnapshot = formatSettingsJson(settings);
  const draftOverride = useSignal<string | null>(null);
  const diagnosticMessage = useSignal<string | null>(null);
  const currentText = useComputed(() => draftOverride.value ?? savedSnapshot);
  const validation = useComputed(() => validateSettingsDraft(currentText.value));
  const isDirty = useComputed(() => currentText.value !== savedSnapshot);

  const handleClose = () => {
    draftOverride.value = null;
    diagnosticMessage.value = null;
    onClose();
  };

  const handleFormat = () => {
    try {
      const parsed: unknown = JSON.parse(currentText.value);
      draftOverride.value = `${JSON.stringify(parsed, null, 2)}\n`;
    } catch {
      toast.error('Não foi possível formatar', { description: 'Corrija os erros de sintaxe JSON primeiro.' });
    }
  };

  const handleResetDefault = () => {
    draftOverride.value = formatSettingsJson(DEFAULT_CORDIS_SETTINGS);
  };

  const handleSave = () => {
    const parsed = validation.value.parsed;
    if (!parsed || !isDirty.value) return;
    void saveAction.run(async () => {
      try {
        await updateSettings.mutateAsync({ topbar: { slots: parsed.topbar.slots } });
        draftOverride.value = null;
        toast.success('settings.json salvo', { description: 'Configurações aplicadas ao console.' });
      } catch (error: unknown) {
        toast.error('Falha ao salvar settings.json', {
          description: error instanceof Error ? error.message : 'Tente novamente.',
        });
      }
    });
  };

  const inlineError = validation.value.error ?? diagnosticMessage.value;
  const statusBadge = inlineError ? (
    <Badge variant="destructive" size="sm">
      Inválido
    </Badge>
  ) : isDirty.value ? (
    <Badge variant="warning" size="sm">
      Modificado
    </Badge>
  ) : (
    <Badge variant="positive" size="sm">
      Válido
    </Badge>
  );

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="xl" height="fixed-lg" testId="settings-modal">
      <ModalHeader
        icon={<Braces className="h-4 w-4" />}
        title="Configurações (settings.json)"
        description="Editor JSON local com autocomplete (Ctrl+Space), hover e validação em tempo real"
        actions={statusBadge}
        onClose={handleClose}
      />

      <ModalBody padding="none" scrollable={false} className="flex flex-col">
        <div className="min-h-0 flex-1">
          {isOpen && (
            <Suspense fallback={<Skeleton className="h-full w-full" />}>
              <LazyJsonEditor
                value={currentText.value}
                onChange={nextValue => {
                  draftOverride.value = nextValue;
                }}
                schema={schema}
                schemaUri={SETTINGS_SCHEMA_URI}
                modelUri={SETTINGS_MODEL_URI}
                onSave={handleSave}
                onDiagnosticsChange={(_count, firstMessage) => {
                  diagnosticMessage.value = firstMessage;
                }}
              />
            </Suspense>
          )}
        </div>

        <Surface
          tone="canvas"
          border="top"
          padding="bar-md"
          gap="sm"
          textSize="caption"
          className="flex min-h-8 shrink-0 items-center justify-between"
        >
          <span
            className={inlineError ? 'truncate text-destructive-soft' : 'truncate text-muted-foreground'}
            data-testid="settings-editor-status"
          >
            {inlineError ?? 'Esquema carregado • Ctrl+Space para sugestões • Ctrl+S para salvar'}
          </span>
          <span className="shrink-0 font-mono text-2xs text-subtle-foreground">JSON • UTF-8 • 2 espaços</span>
        </Surface>
      </ModalBody>

      <ModalFooter className="justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleResetDefault}>
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar padrão
          </Button>
          <Button variant="outline" size="sm" onClick={handleFormat}>
            <WandSparkles className="h-3.5 w-3.5" />
            Formatar
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Fechar
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={handleSave}
            disabled={!isDirty.value || Boolean(validation.value.error) || saveAction.isPending}
            data-testid="settings-save-btn"
          >
            <Save className="h-3.5 w-3.5" />
            Salvar
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}
