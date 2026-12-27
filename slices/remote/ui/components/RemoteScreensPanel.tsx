/**
 * @module slices/remote/ui/components/RemoteScreensPanel
 * @description Lista de telas remotas sem token (Telão, Legendas ao Vivo e Retorno de Palco) para uso em rede local ou transmissão.
 */

import { useSignal } from '@preact/signals-react';
import { ExternalLink, FileText, Monitor, Palette, Presentation } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { CopyButton } from '@ui/components/ui/copy-button';
import { Surface } from '@ui/components/ui/surface';
import { BroadcastStyleModal } from '@slices/navigation/ui/components/BroadcastStyleModal';
import type { RemotePairingInfo } from '../../contracts/remote-contracts';

/** Propriedades do painel de telas remotas sem token. */
export interface RemoteScreensPanelProps {
  pairingInfo: RemotePairingInfo;
  serverEnabled: boolean;
}

interface ScreenEntry {
  key: 'projector' | 'captions' | 'stage';
  title: string;
  description: string;
  url: string;
  icon: typeof Monitor;
}

function resolveProjectorUrl(info: RemotePairingInfo): string {
  try {
    return `${new URL(info.operatorUrl).origin}/projector`;
  } catch {
    return `${window.location.origin}/projector`;
  }
}

function buildScreens(info: RemotePairingInfo): ScreenEntry[] {
  return [
    {
      key: 'projector',
      title: 'Telão Remoto',
      description: 'Projeção completa em tela cheia na rede local.',
      url: resolveProjectorUrl(info),
      icon: Presentation,
    },
    {
      key: 'captions',
      title: 'Legendas ao Vivo',
      description: 'Fundo transparente com letras e alertas para sobrepor outra cena.',
      url: info.broadcastUrl,
      icon: FileText,
    },
    {
      key: 'stage',
      title: 'Retorno de Palco',
      description: 'Letra atual, próxima estrofe, cronômetro e recados.',
      url: info.stageUrl,
      icon: Monitor,
    },
  ];
}

/**
 * Renderiza os links de acesso às telas remotas sem exigir token de pareamento.
 */
export function RemoteScreensPanel({ pairingInfo, serverEnabled }: RemoteScreensPanelProps) {
  const screens = buildScreens(pairingInfo);
  const styleModalOpen = useSignal(false);

  return (
    <div className="flex w-full flex-col gap-2" data-testid="remote-screens-panel">
      {screens.map(screen => {
        const Icon = screen.icon;
        return (
          <Surface
            key={screen.key}
            tone="canvas"
            border="all"
            radius="lg"
            padding="sm"
            gap="xs"
            className="flex flex-col"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-2.5">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">{screen.title}</p>
                  <p className="text-caption text-muted-foreground">{screen.description}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {screen.key === 'captions' && (
                  <Button
                    variant="outline"
                    size="icon-xs"
                    title="Personalizar estilo das Legendas ao Vivo"
                    aria-label="Personalizar estilo das Legendas ao Vivo"
                    onClick={() => {
                      styleModalOpen.value = true;
                    }}
                  >
                    <Palette className="h-3 w-3" />
                  </Button>
                )}
                <CopyButton
                  value={screen.url}
                  label={`Copiar URL de ${screen.title}`}
                  copiedLabel="Copiado"
                  iconOnly
                  size="icon-xs"
                  variant="outline"
                />
                <Button
                  variant="outline"
                  size="icon-xs"
                  disabled={!serverEnabled}
                  title={`Abrir ${screen.title} em nova aba`}
                  aria-label={`Abrir ${screen.title} em nova aba`}
                  onClick={() => window.open(screen.url, '_blank', 'noopener,noreferrer')}
                >
                  <ExternalLink className="h-3 w-3" />
                </Button>
              </div>
            </div>
            <p className="truncate rounded bg-surface px-2 py-1 font-mono text-2xs text-foreground-soft">
              {screen.url}
            </p>
          </Surface>
        );
      })}

      <BroadcastStyleModal
        isOpen={styleModalOpen.value}
        onClose={() => {
          styleModalOpen.value = false;
        }}
      />
    </div>
  );
}
