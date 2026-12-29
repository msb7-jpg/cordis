/**
 * @module slices/songs/ui/components/SongBackupImportTab
 * @description Aba centralizada de importação de backup do Holyrics (.zip) com área interativa de arrastar e soltar.
 */

import type { ChangeEvent, DragEvent, RefObject } from 'react';
import { useSignal } from '@preact/signals-react';
import { FileArchive, Upload } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { FileInput } from '@ui/components/ui/file-input';
import { Surface } from '@ui/components/ui/surface';

/**
 * Propriedades da aba de importação de backup (.zip).
 */
interface SongBackupImportTabProps {
  zipInputRef: RefObject<HTMLInputElement | null>;
  isSaving: boolean;
  onSelectFile: (event: ChangeEvent<HTMLInputElement>) => void;
}

/**
 * Área centralizada de drag-and-drop para importar arquivos de backup (.zip) do Holyrics.
 */
export function SongBackupImportTab({ zipInputRef, isSaving, onSelectFile }: SongBackupImportTabProps) {
  const isDragging = useSignal(false);

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    if (!isSaving) isDragging.value = true;
  };

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    isDragging.value = false;
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    isDragging.value = false;
    if (isSaving) return;

    const droppedFile = Array.from(event.dataTransfer.files).find(file => file.name.toLowerCase().endsWith('.zip'));
    if (!droppedFile || !zipInputRef.current) return;

    const transfer = new DataTransfer();
    transfer.items.add(droppedFile);
    zipInputRef.current.files = transfer.files;
    zipInputRef.current.dispatchEvent(new Event('change', { bubbles: true }));
  };

  return (
    <div className="flex h-full min-h-0 flex-1 items-center justify-center p-8">
      <Surface
        tone={isDragging.value ? 'elevated' : 'well'}
        border={isDragging.value ? 'accent' : 'dashed'}
        motion="colors"
        radius="xl"
        padding="lg"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="flex w-full max-w-lg flex-col items-center text-center"
      >
        <div className="flex flex-col items-center gap-4 py-8">
          <Surface tone="elevated" radius="full" padding="md" className="flex items-center justify-center">
            <FileArchive className="h-6 w-6 text-muted-foreground" />
          </Surface>

          <div className="flex flex-col gap-1.5">
            <h3 className="text-sm font-semibold tracking-tight text-foreground">Importar Backup do Holyrics (.zip)</h3>
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
              Arraste e solte seu arquivo <span className="font-mono text-foreground-soft">.zip</span> aqui ou clique no
              botão abaixo para importar todas as músicas para o acervo.
            </p>
          </div>

          <FileInput ref={zipInputRef} accept=".zip" onChange={onSelectFile} disabled={isSaving} />

          <Button variant="secondary" size="default" disabled={isSaving} onClick={() => zipInputRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" />
            <span>{isSaving ? 'Importando...' : 'Selecionar Backup (.zip)'}</span>
          </Button>
        </div>
      </Surface>
    </div>
  );
}
