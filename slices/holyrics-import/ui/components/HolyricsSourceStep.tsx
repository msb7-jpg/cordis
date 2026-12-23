/**
 * @module slices/holyrics-import/ui/components/HolyricsSourceStep
 * @description Etapa 1 do assistente: prioriza instalações locais do Holyrics detectadas no host, com upload .hbac/.zip e caminho manual como fallback.
 */

import { CheckCircle2, FileArchive, FolderOpen, Loader2, Upload } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { FileInput } from '@ui/components/ui/file-input';
import { Input } from '@ui/components/ui/input';
import { Label } from '@ui/components/ui/label';
import type { DetectedHolyricsInstall } from '../../contracts/holyrics-import-contracts';

interface HolyricsSourceStepProps {
  folderPath: string;
  detectedInstalls: DetectedHolyricsInstall[];
  isDetecting: boolean;
  isBusy: boolean;
  errorMessage: string | null;
  onChangeFolderPath: (value: string) => void;
  onSelectFiles: (files: File[]) => void;
  onScanFolder: (overridePath?: string) => void;
}

/**
 * Renderiza os controles de origem priorizando o Holyrics instalado no host.
 */
export function HolyricsSourceStep({
  folderPath,
  detectedInstalls,
  isDetecting,
  isBusy,
  errorMessage,
  onChangeFolderPath,
  onSelectFiles,
  onScanFolder,
}: HolyricsSourceStepProps) {
  return (
    <div className="flex flex-col gap-4 py-2">
      {isDetecting && (
        <Card variant="muted" padding="md">
          <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-live" />
            <span>Procurando instalação local do Holyrics neste computador...</span>
          </div>
        </Card>
      )}

      {!isDetecting && detectedInstalls.length > 0 && (
        <div className="flex flex-col gap-2">
          <Label size="xs">Detectado automaticamente neste computador</Label>
          {detectedInstalls.map(install => (
            <Card key={install.path} variant="muted" padding="md">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-live" />
                    <span className="truncate font-mono text-xs text-foreground-strong">{install.path}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {install.markers.map(marker => (
                      <Badge key={marker} variant="default" size="xs">
                        {marker}
                      </Badge>
                    ))}
                  </div>
                </div>
                <Button variant="default" size="default" disabled={isBusy} onClick={() => onScanFolder(install.path)}>
                  {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  <span>Analisar Agora</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Card variant="ghost" padding="md">
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-muted-foreground" />
            <Label htmlFor="holyrics-folder-path" size="xs">
              Ou informe manualmente a pasta do Holyrics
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
            <Button
              variant="secondary"
              size="default"
              disabled={isBusy || !folderPath.trim()}
              onClick={() => onScanFolder()}
            >
              Analisar Pasta
            </Button>
          </div>
        </div>
      </Card>

      <Card variant="ghost" padding="md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <FileArchive className="h-5 w-5 shrink-0 text-muted-foreground" />
            <div className="flex min-w-0 flex-col">
              <p className="text-xs font-medium text-foreground-strong">Ou envie um backup (.hbac / .zip)</p>
              <p className="truncate text-caption text-subtle-foreground">
                Suporta database.db, set.hly, themes.hly, history.json, .bib e mídias.
              </p>
            </div>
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
            variant="secondary"
            size="default"
            disabled={isBusy}
            onClick={() => document.getElementById('holyrics-file-upload')?.click()}
          >
            {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            <span>Selecionar Arquivo</span>
          </Button>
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
