/**
 * @module slices/automation/ui/components/ActionNode
 * @description Nó visual de Ação externa (OBS Studio, HTTP REST, FSM, Delay) com feedback de execução passo a passo.
 */

import type { CSSProperties } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Video, Globe, Layers, Clock, Bell, Lightbulb } from '@ui/components/ui/icons';
import { Badge, type BadgeProps } from '@ui/components/ui/badge';
import { Card, type CardProps } from '@ui/components/ui/card';
import type { AutomationNode } from '../../../contracts/automation-contracts';
import { getLumikitPageName, getLumikitSceneKey } from '../../../contracts/lumikit-contracts';
import { FSM_COMMAND_CATALOG, OUTPUT_CONTROL_OPTIONS } from '../../../contracts/automation-field-catalog';
import type { NodeExecutionState } from '../../hooks/useAutomationExecutionPlayback';
import { AutomationNodeExecBadge } from './AutomationNodeExecBadge';
import { LumikitSceneIcon } from '../integrations/LumikitSceneIcon';

/**
 * Propriedades do nó de ação no canvas ReactFlow.
 */
interface ActionNodeProps {
  data: AutomationNode & { execState?: NodeExecutionState };
}

type ActionKind = 'ACTION_OBS' | 'ACTION_LUMIKIT' | 'ACTION_HTTP' | 'ACTION_FSM' | 'ACTION_DELAY' | 'NOTIFY_OPERATOR';

interface ActionNodeMeta {
  cardVariant: CardProps['variant'];
  badgeVariant: BadgeProps['variant'];
  label: string;
  Icon: typeof Video;
}

const ACTION_NODE_META: Record<ActionKind, ActionNodeMeta> = {
  ACTION_OBS: { cardVariant: 'default', badgeVariant: 'secondary', label: 'OBS Studio', Icon: Video },
  ACTION_LUMIKIT: { cardVariant: 'default', badgeVariant: 'secondary', label: 'Lumikit DMX', Icon: Lightbulb },
  ACTION_HTTP: { cardVariant: 'info', badgeVariant: 'info', label: 'Requisição HTTP', Icon: Globe },
  ACTION_FSM: { cardVariant: 'selected', badgeVariant: 'accent', label: 'Telão', Icon: Layers },
  ACTION_DELAY: { cardVariant: 'default', badgeVariant: 'secondary', label: 'Aguardar', Icon: Clock },
  NOTIFY_OPERATOR: { cardVariant: 'warning', badgeVariant: 'warning', label: 'Notificar', Icon: Bell },
};

function formatObsSubtitle(obs: AutomationNode['actionObsConfig']): string | null {
  if (!obs) return null;
  return obs.sceneName ? `${obs.requestType} → ${obs.sceneName}` : obs.requestType;
}

function formatFsmSubtitle(fsm: AutomationNode['actionFsmConfig']): string | null {
  if (!fsm) return null;
  const cmdLabel = FSM_COMMAND_CATALOG[fsm.commandType]?.label ?? fsm.commandType;
  if (fsm.outputControlTarget) {
    const targetLabel =
      OUTPUT_CONTROL_OPTIONS.find(option => option.value === fsm.outputControlTarget)?.label ?? fsm.outputControlTarget;
    return `${cmdLabel} → ${targetLabel}`;
  }
  return cmdLabel;
}

function formatLumikitSubtitle(lumikit: AutomationNode['actionLumikitConfig']): string | null {
  if (!lumikit) return null;
  if (lumikit.action === 'SET_BLACKOUT') return lumikit.blackout ? 'Blackout ON' : 'Blackout OFF';
  const sceneLabel = lumikit.sceneName?.trim() || `Cena ${getLumikitSceneKey(lumikit.scene)}`;
  return `Pág ${getLumikitPageName(lumikit.page)} · ${sceneLabel}`;
}

function resolveActionSubtitle(data: AutomationNode): { text: string; tone: string } | null {
  if (data.kind === 'ACTION_OBS') {
    const text = formatObsSubtitle(data.actionObsConfig);
    return text ? { text, tone: 'text-muted-foreground' } : null;
  }
  if (data.kind === 'ACTION_LUMIKIT') {
    const text = formatLumikitSubtitle(data.actionLumikitConfig);
    return text ? { text, tone: 'text-muted-foreground' } : null;
  }
  if (data.kind === 'ACTION_HTTP' && data.actionHttpConfig) {
    return { text: `${data.actionHttpConfig.method} ${data.actionHttpConfig.url}`, tone: 'text-info-foreground' };
  }
  if (data.kind === 'ACTION_FSM') {
    const text = formatFsmSubtitle(data.actionFsmConfig);
    return text ? { text, tone: 'text-accent-soft' } : null;
  }
  if (data.kind === 'ACTION_DELAY' && data.actionDelayConfig) {
    return { text: `Pausa: ${data.actionDelayConfig.durationMs}ms`, tone: 'text-muted-foreground' };
  }
  if (data.kind === 'NOTIFY_OPERATOR' && data.actionNotifyConfig) {
    return {
      text: `${data.actionNotifyConfig.variant.toUpperCase()} → ${data.actionNotifyConfig.title}`,
      tone: 'text-warning-soft',
    };
  }
  return null;
}

function ActionNodeSubtitle({ data }: { data: AutomationNode }) {
  const subtitle = resolveActionSubtitle(data);
  if (!subtitle) return null;
  if (data.kind === 'ACTION_LUMIKIT') {
    const config = data.actionLumikitConfig;
    const isScene = config?.action !== 'SET_BLACKOUT';
    const swatchColor = isScene ? config?.sceneColor : undefined;
    return (
      <div className="mt-1 flex items-center gap-1.5">
        {isScene && config?.sceneIconRle ? (
          <LumikitSceneIcon iconRle={config.sceneIconRle} label={config.sceneName} />
        ) : swatchColor ? (
          <span
            className="lumikit-swatch h-2.5 w-2.5 shrink-0 rounded-sm border border-border-strong"
            style={{ '--lumikit-swatch': swatchColor } as CSSProperties}
          />
        ) : null}
        <p className="min-w-0 truncate font-mono text-2xs text-muted-foreground">{subtitle.text}</p>
      </div>
    );
  }
  if (data.kind === 'ACTION_OBS') {
    return <p className="mt-1 truncate font-mono text-2xs text-muted-foreground">{subtitle.text}</p>;
  }
  if (data.kind === 'ACTION_HTTP') {
    return <p className="mt-1 truncate font-mono text-2xs text-info-foreground">{subtitle.text}</p>;
  }
  if (data.kind === 'ACTION_FSM') {
    return <p className="mt-1 truncate font-mono text-2xs text-accent-soft">{subtitle.text}</p>;
  }
  if (data.kind === 'NOTIFY_OPERATOR') {
    return <p className="mt-1 truncate font-mono text-2xs text-warning-soft">{subtitle.text}</p>;
  }
  return <p className="mt-1 truncate font-mono text-2xs text-muted-foreground">{subtitle.text}</p>;
}

/**
 * Nó de Ação externa (OBS Studio, HTTP REST, FSM, Delay, Notificação).
 */
export function ActionNode({ data }: ActionNodeProps) {
  const meta = ACTION_NODE_META[data.kind as ActionKind] ?? ACTION_NODE_META.ACTION_DELAY;
  const Icon = meta.Icon;
  const isRunning = data.execState?.status === 'running';
  const isError = data.execState?.status === 'error';
  const cardVariant = isRunning ? 'selected' : isError ? 'destructive' : meta.cardVariant;

  return (
    <div className={isRunning ? 'animate-node-pulse' : undefined}>
      <Card variant={cardVariant} padding="sm" className="min-w-52">
        <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !bg-muted-foreground !border-surface" />

        <div className="mb-1.5 flex items-center gap-2">
          <Badge variant={meta.badgeVariant} size="xs">
            <Icon className="h-3 w-3" />
            {meta.label}
          </Badge>
        </div>

        <p className="text-xs font-semibold text-foreground">{data.label}</p>
        <ActionNodeSubtitle data={data} />
        <AutomationNodeExecBadge execState={data.execState} />

        <Handle
          type="source"
          position={Position.Right}
          className="!h-2.5 !w-2.5 !bg-muted-foreground !border-surface"
        />
      </Card>
    </div>
  );
}
