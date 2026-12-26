/**
 * @module slices/navigation/ui/components/CliCommandRow
 * @description Linha de grupo de comandos da CLI com botão de cópia de largura fixa (sem layout shift) e feedback positivo.
 */

import { Check, Copy } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import type { CliCommandGroup } from './cli-command-catalog';

/**
 * Propriedades da linha de comando da CLI.
 */
interface CliCommandRowProps {
  group: CliCommandGroup;
  isCliEnabled: boolean;
  isCopied: boolean;
  onCopyPrompt: (group: CliCommandGroup) => void;
}

/**
 * Renderiza título, descrição, botão de cópia estável e bloco de comandos de um grupo da CLI.
 */
export function CliCommandRow({ group, isCliEnabled, isCopied, onCopyPrompt }: CliCommandRowProps) {
  return (
    <div className={isCliEnabled ? 'flex flex-col gap-2 py-4 text-xs' : 'flex flex-col gap-2 py-4 text-xs opacity-70'}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-semibold text-foreground">{group.title}</span>
          <span className="text-caption text-muted-foreground">{group.description}</span>
        </div>
        <Button
          variant={isCopied ? 'positive' : 'secondary'}
          size="sm"
          className="shrink-0 whitespace-nowrap"
          onClick={() => onCopyPrompt(group)}
        >
          <span className="inline-grid items-center">
            <span
              className={
                isCopied
                  ? 'col-start-1 row-start-1 flex items-center justify-center gap-1.5 opacity-100'
                  : 'pointer-events-none invisible col-start-1 row-start-1 flex items-center justify-center gap-1.5'
              }
            >
              <Check className="h-3.5 w-3.5" />
              <span>Copiado</span>
            </span>
            <span
              aria-hidden={isCopied}
              className={
                isCopied
                  ? 'pointer-events-none invisible col-start-1 row-start-1 flex items-center justify-center gap-1.5'
                  : 'col-start-1 row-start-1 flex items-center justify-center gap-1.5 opacity-100'
              }
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copiar prompt</span>
            </span>
          </span>
        </Button>
      </div>

      <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-caption text-foreground-secondary">
        {group.commands}
      </pre>
    </div>
  );
}
