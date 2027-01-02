/**
 * @module slices/navigation/ui/components/CliCommandRow
 * @description Linha de grupo de comandos da CLI com botão de cópia de largura fixa (sem layout shift) e feedback positivo.
 */

import { CopyButton } from '@ui/components/ui/copy-button';
import type { CliCommandGroup } from '../../utils/cli-command-catalog';

/**
 * Propriedades da linha de comando da CLI.
 */
interface CliCommandRowProps {
  group: CliCommandGroup;
  isCliEnabled: boolean;
}

/**
 * Renderiza título, descrição, botão de cópia estável e bloco de comandos de um grupo da CLI.
 */
export function CliCommandRow({ group, isCliEnabled }: CliCommandRowProps) {
  return (
    <div className={isCliEnabled ? 'flex flex-col gap-2 py-4 text-xs' : 'flex flex-col gap-2 py-4 text-xs opacity-70'}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-semibold text-foreground">{group.title}</span>
          <span className="text-caption text-muted-foreground">{group.description}</span>
        </div>
        <CopyButton value={group.agentPrompt} label="Copiar prompt" copiedLabel="Copiado" size="sm" />
      </div>

      <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-caption text-foreground-secondary">
        {group.commands}
      </pre>
    </div>
  );
}
