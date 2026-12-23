/**
 * @module slices/holyrics-import/ui/components/HolyricsSourceStep
 * @description Etapa 1 do assistente: escolha do arquivo de backup (.hbac/.zip), arquivos avulsos ou pasta local do Holyrics.
 */

import { FileArchive, FolderOpen, Loader2, Upload } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { FileInput } from '@ui/components/ui/file-input';
import { Input } from '@ui/components/ui/input';
import { Label } from '@ui/components/ui/label';

interface HolyricsSourceStepProps {
  folderPath: string;
  isBusy: boolean;
  errorMessage: string | null;
  onChangeFolderPath: (value: string) => void;
  onSelectFiles: (files: File[]) => void;
  onScanFolder: () => void;
}

/**
 * Renderiza os controles para selecionar a origem de dados do Holyrics.
 */
export function HolyricsSourceStep({
  folderPath,
  isBusy,
  errorMessage,
  onChangeFolderPath,
  onSelectFiles,
  onScanFolder,
}: HolyricsSourceStepProps) {
  return (
    <div className="flex flex-col gap-5 py-2">
      <Card variant="muted" padding="lg">
        <div className="flex flex-col items-center gap-3 text-center">
          <FileArchive className="h-8 w-8 text-muted-foreground" />
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-foreground-strong">Backup do Holyrics (.hbac ou .zip)</p>
            <p className="text-xs text-muted-foreground">
              Ou selecione arquivos avulsos como <span className="font-mono">database.db</span>,{' '}
              <span className="font-mono">set.hly</span>, <span className="font-mono">themes.hly</span>,{' '}
              <span className="font-mono">history.json</span> ou <span className="font-mono">.bib</span>.
            </p>
          </div>

          <FileInput
            id="holyrics-file-upload"
            multiple
            accept=".hbac,.zip,.hly,.thf,.db,.json,.bib,.muf,.txt,.properties"
            disabled={isBusy}
            onChange={event => {
              const fileList = event.target.files ? Array.from(event.target.files) : [];
              if (fileList.length > 0) onSelectFiles(fileList);
              event.target.value = '';
            }}
          />
          <Button
            variant="default"
            size="default"
            disabled={isBusy}
            onClick={() => document.getElementById('holyrics-file-upload')?.click()}
          >
            {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            <span>{isBusy ? 'Analisando...' : 'Selecionar Backup ou Arquivos'}</span>
          </Button>
        </div>
      </Card>

      <Card variant="ghost" padding="md">
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-muted-foreground" />
            <Label htmlFor="holyrics-folder-path" size="xs">
              Ou informe o caminho de uma pasta local do Holyrics
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Input
              id="holyrics-folder-path"
              value={folderPath}
              disabled={isBusy}
              onChange={event => onChangeFolderPath(event.target.value)}
              placeholder="Ex.: C:\Holyrics\files ou /home/usuario/Holyrics/files"
              className="min-w-0 flex-1"
            />
            <Button variant="secondary" size="default" disabled={isBusy || !folderPath.trim()} onClick={onScanFolder}>
              Analisar Pasta
            </Button>
          </div>
          <p className="text-caption text-subtle-foreground">
            A análise é apenas leitura: nada é alterado no Cordis até você revisar e confirmar na próxima etapa.
          </p>
        </div>
      </Card>

      {errorMessage && (
        <Card variant="destructive" padding="sm">
          <p className="text-xs text-destructive-foreground">{errorMessage}</p>
        </Card>
      )}
    </div>
  );
}
