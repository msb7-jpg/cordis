/**
 * @module slices/automation/ui/components/AutomationLumikitActionFields
 * @description Controles de edição para nós `ACTION_LUMIKIT` (seleção de Cena com cor/ícone RLE ou Blackout).
 */

import type { CSSProperties } from 'react';
import { Lightbulb, Zap } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import type { AutomationNode, LumikitScene } from '../../../contracts/automation-contracts';
import { getLumikitPageName, getLumikitSceneKey } from '../../../contracts/lumikit-contracts';
import { useLumikitScenes } from '../../hooks/useLumikitScenes';
import { LumikitPageStepper } from '../integrations/LumikitPageStepper';
import { LumikitSceneIcon } from '../integrations/LumikitSceneIcon';

/** Propriedades dos campos de ação Lumikit no Inspector de nós DAG. */
interface AutomationLumikitActionFieldsProps {
  node: AutomationNode;
  onUpdateNode: (nodeId: string, updater: (prev: AutomationNode) => AutomationNode) => void;
}

interface LumikitSceneButtonProps {
  scene: LumikitScene;
  selected: boolean;
  onSelect: (scene: LumikitScene) => void;
}

function LumikitSceneButton({ scene, selected, onSelect }: LumikitSceneButtonProps) {
  const keyLabel = getLumikitSceneKey(scene.scene);
  const displayName = scene.name.trim() || `Cena ${keyLabel}`;
  const swatchStyle = scene.hexColor ? ({ '--lumikit-swatch': scene.hexColor } as CSSProperties) : undefined;
  return (
    <Button
      type="button"
      variant={selected ? 'secondary' : 'outline'}
      size="sm"
      onClick={() => onSelect(scene)}
      className="min-w-0 justify-start text-left"
      title={`Página ${getLumikitPageName(scene.page)} · Cena ${keyLabel} — ${displayName}`}
    >
      {scene.iconRle ? (
        <LumikitSceneIcon iconRle={scene.iconRle} label={displayName} />
      ) : (
        <span
          className="lumikit-swatch flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-border-strong font-mono text-2xs"
          style={swatchStyle}
        >
          {!scene.hexColor && keyLabel}
        </span>
      )}
      <span className="min-w-0 truncate text-xs">{displayName}</span>
    </Button>
  );
}

const DEFAULT_LUMIKIT_CONFIG: NonNullable<AutomationNode['actionLumikitConfig']> = {
  action: 'CHANGE_SCENE',
  page: 0,
  scene: 0,
  blackout: true,
  timeoutMs: 1000,
};

/**
 * Renderiza controles para seleção de cena (com prévia de cor e ícone RLE) ou blackout no Lumikit SHOW.
 */
export function AutomationLumikitActionFields({ node, onUpdateNode }: AutomationLumikitActionFieldsProps) {
  const config = node.actionLumikitConfig ?? DEFAULT_LUMIKIT_CONFIG;
  const { scenes, isLoading, errorMessage, reload } = useLumikitScenes(config.page);

  const patchLumikit = (patch: Partial<NonNullable<AutomationNode['actionLumikitConfig']>>) => {
    onUpdateNode(node.id, prev => ({
      ...prev,
      actionLumikitConfig: { ...DEFAULT_LUMIKIT_CONFIG, ...prev.actionLumikitConfig, ...patch },
    }));
  };

  const handleSelectScene = (scene: LumikitScene) => {
    const keyLabel = getLumikitSceneKey(scene.scene);
    patchLumikit({
      action: 'CHANGE_SCENE',
      page: scene.page,
      scene: scene.scene,
      sceneName: scene.name.trim() || `Cena ${keyLabel}`,
      sceneColor: scene.hexColor,
      sceneIconRle: scene.iconRle,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <Field label="Ação Lumikit">
        <SegmentedControl size="sm" tone="recessed" layout="grid" columns={2}>
          <SegmentedControlItem
            size="sm"
            active={config.action === 'CHANGE_SCENE'}
            onClick={() => patchLumikit({ action: 'CHANGE_SCENE' })}
          >
            <Lightbulb className="h-3 w-3" />
            <span>Cena</span>
          </SegmentedControlItem>
          <SegmentedControlItem
            size="sm"
            active={config.action === 'SET_BLACKOUT'}
            onClick={() => patchLumikit({ action: 'SET_BLACKOUT', blackout: config.blackout ?? true })}
          >
            <Zap className="h-3 w-3" />
            <span>Blackout</span>
          </SegmentedControlItem>
        </SegmentedControl>
      </Field>

      {config.action === 'SET_BLACKOUT' ? (
        <Field label="Estado do Blackout" hint="Controla o blackout global do Lumikit SHOW.">
          <SegmentedControl size="sm" tone="recessed" layout="grid" columns={2}>
            <SegmentedControlItem
              size="sm"
              active={config.blackout !== false}
              onClick={() => patchLumikit({ blackout: true })}
            >
              <span>Ativar</span>
            </SegmentedControlItem>
            <SegmentedControlItem
              size="sm"
              active={config.blackout === false}
              onClick={() => patchLumikit({ blackout: false })}
            >
              <span>Desativar</span>
            </SegmentedControlItem>
          </SegmentedControl>
        </Field>
      ) : (
        <>
          <LumikitPageStepper
            page={config.page}
            isLoading={isLoading}
            onChangePage={nextPage => patchLumikit({ page: nextPage })}
            onReload={reload}
          />

          {isLoading ? (
            <div className="grid grid-cols-2 gap-1.5">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-8 w-full" />
              ))}
            </div>
          ) : scenes.length > 0 ? (
            <Field label="Cena do Lumikit">
              <div className="grid grid-cols-2 gap-1.5">
                {scenes.map(scene => (
                  <LumikitSceneButton
                    key={`${scene.page}-${scene.scene}`}
                    scene={scene}
                    selected={scene.page === config.page && scene.scene === config.scene}
                    onSelect={handleSelectScene}
                  />
                ))}
              </div>
            </Field>
          ) : (
            <Surface tone="well" border="subtle" radius="lg" padding="sm">
              <div className="flex flex-col gap-2">
                <p className="text-2xs text-muted-foreground">
                  {errorMessage ? `Offline: ${errorMessage}` : 'Nenhuma cena retornada. Informe o índice manualmente.'}
                </p>
                <Field label="Índice da Cena (0-15)">
                  <Input
                    variant="recessed"
                    size="sm"
                    type="number"
                    min={0}
                    max={15}
                    value={config.scene}
                    onChange={event => {
                      const nextScene = Math.max(0, Math.min(15, Number.parseInt(event.target.value, 10) || 0));
                      patchLumikit({ scene: nextScene });
                    }}
                  />
                </Field>
              </div>
            </Surface>
          )}
        </>
      )}
    </div>
  );
}
