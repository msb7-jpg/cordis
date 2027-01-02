/**
 * @module slices/stage/ui/components/StageHeader
 * @description Cabeçalho superior do Monitor de Retorno de Palco com título, badges de status, tempo decorrido da apresentação e relógio local.
 */

import { Clock, Timer } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Surface } from '@ui/components/ui/surface';
import { formatCountdownTime } from '../../../contracts/stage-contracts';

/**
 * Propriedades do cabeçalho do Monitor de Retorno de Palco.
 */
interface StageHeaderProps {
  title?: string;
  reference?: string;
  blackout: boolean;
  clearText: boolean;
  freeze?: boolean;
  isPresenting: boolean;
  elapsedSeconds: number;
  clockText: string;
}

/**
 * Renderiza a barra superior do Monitor de Palco (`/stage`).
 */
export function StageHeader(props: StageHeaderProps) {
  const safeElapsed = Math.max(0, Math.floor(props.elapsedSeconds));

  return (
    <Surface
      as="header"
      tone="base"
      border="bottom"
      padding="x-lg"
      className="flex h-20 shrink-0 items-center justify-between"
    >
      <div className="flex min-w-0 items-center gap-4">
        <Badge variant="positive">PALCO / RETORNO</Badge>
        {props.title && (
          <span className="max-w-md truncate text-lg font-semibold text-foreground-secondary">{props.title}</span>
        )}
        {props.reference && <span className="shrink-0 text-base font-medium text-accent">{props.reference}</span>}
        {props.blackout && <Badge variant="destructive">TELÃO EM BLACKOUT</Badge>}
        {props.clearText && <Badge variant="destructive">TEXTO OCULTO NO TELÃO</Badge>}
        {props.freeze && <Badge variant="warning">TELÃO CONGELADO</Badge>}
      </div>

      <div className="flex shrink-0 items-center gap-6">
        {props.isPresenting && (
          <Surface
            tone="accent"
            border="accent"
            radius="xl"
            padding="bar-lg"
            gap="md"
            mono
            data-testid="stage-elapsed-clock"
            className="flex items-center"
          >
            <Timer className="h-5 w-5" />
            <div className="flex flex-col">
              <span className="text-2xs uppercase tracking-wider text-muted-foreground">APRESENTAÇÃO</span>
              <span className="text-3xl font-bold tracking-tight tabular-nums">
                {formatCountdownTime(safeElapsed, true)}
              </span>
            </div>
          </Surface>
        )}

        <Surface
          tone="elevated-subtle"
          border="subtle"
          radius="xl"
          padding="bar-lg"
          gap="md"
          mono
          className="flex items-center"
        >
          <Clock className="h-5 w-5 text-muted-foreground" />
          <div className="flex flex-col">
            <span className="text-2xs uppercase tracking-wider text-muted-foreground">HORA LOCAL</span>
            <span className="text-3xl font-bold tracking-tight tabular-nums text-foreground-strong">
              {props.clockText}
            </span>
          </div>
        </Surface>
      </div>
    </Surface>
  );
}
