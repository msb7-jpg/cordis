/**
 * @module ui/core/tour/components/TourCardContent
 * @description Conteúdo, atalhos, navegação direta e dicas interativas do cartão do tour guiado.
 */

import type { ReactNode } from 'react';
import { Button } from '@ui/components/ui/button';
import { Card, CardTitle } from '@ui/components/ui/card';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Layers,
  MonitorOff,
  Palette,
  QrCode,
  Search,
  SlidersHorizontal,
  Tv,
} from '@ui/components/ui/icons';
import { Kbd } from '@ui/components/ui/kbd';
import { TourProgressDots } from '@ui/components/ui/motion/tour-overlay';
import { Separator } from '@ui/components/ui/separator';
import { Surface } from '@ui/components/ui/surface';
import { OPERATOR_TOUR_STEPS, type TourStep, type TourStepIcon } from '../tour-steps';

/**
 * Propriedades do cartão de conteúdo do passo do tour.
 */
interface TourCardContentProps {
  step: TourStep;
  currentIndex: number;
  isFirstStep: boolean;
  isLastStep: boolean;
  onNext: () => void;
  onPrev: () => void;
  onSelectStep: (index: number) => void;
  onSkip: () => void;
}

const TOUR_STEP_ICON_MAP: Record<TourStepIcon, typeof Compass> = {
  compass: Compass,
  search: Search,
  layers: Layers,
  'monitor-off': MonitorOff,
  tv: Tv,
  sliders: SlidersHorizontal,
  palette: Palette,
  qrcode: QrCode,
  'check-circle': CheckCircle2,
};

function renderStepIcon(icon: TourStepIcon): ReactNode {
  const Icon = TOUR_STEP_ICON_MAP[icon];
  return <Icon className="h-4 w-4" />;
}

interface TourCardFooterActionsProps {
  step: TourStep;
  isFirstStep: boolean;
  isLastStep: boolean;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
}

function TourCardFooterActions({ step, isFirstStep, isLastStep, onNext, onPrev, onSkip }: TourCardFooterActionsProps) {
  if (step.isModuleCheckpoint) {
    return (
      <div className="flex shrink-0 items-center gap-1.5">
        <Button variant="ghost" size="sm" onClick={onSkip} className="whitespace-nowrap">
          {step.finishModuleLabel ?? 'Encerrar'}
        </Button>
        <Button variant="default" size="sm" onClick={onNext} className="whitespace-nowrap">
          <span>{step.continueModuleLabel ?? 'Continuar'}</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {!isFirstStep && (
        <Button variant="ghost" size="sm" onClick={onPrev} className="whitespace-nowrap">
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Anterior</span>
        </Button>
      )}
      <Button variant="default" size="sm" onClick={onNext} className="whitespace-nowrap">
        <span>{isLastStep ? 'Concluir' : 'Avançar'}</span>
        {!isLastStep && <ChevronRight className="h-3.5 w-3.5" />}
      </Button>
    </div>
  );
}

function renderDescriptionContent(description: string): ReactNode {
  return (
    <div className="flex flex-col gap-1.5 text-xs leading-relaxed">
      {description.split('\n').map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) return <div key={`sp-${index}`} className="h-0.5" aria-hidden="true" />;
        const isBullet = line.startsWith('• ');
        const body = isBullet ? line.slice(2) : line;
        const colonIdx = body.indexOf(':');
        const hasPrefix = isBullet && colonIdx > 0 && colonIdx < 36;
        return (
          <p key={`ln-${index}`} className={isBullet ? 'flex gap-1.5 text-foreground-soft' : 'text-foreground-soft'}>
            {isBullet && (
              <span className="shrink-0 text-muted-foreground" aria-hidden="true">
                •
              </span>
            )}
            <span>
              {hasPrefix ? (
                <>
                  <strong className="font-semibold text-foreground">{body.slice(0, colonIdx + 1)}</strong>
                  <span className="text-muted-foreground">{body.slice(colonIdx + 1)}</span>
                </>
              ) : (
                body
              )}
            </span>
          </p>
        );
      })}
    </div>
  );
}

/**
 * Renderiza o cartão do tour seguindo a hierarquia Slate Pro Studio.
 *
 * @param props - Propriedades do cartão do tour.
 * @returns Elemento do cartão de etapa do tour.
 */
export function TourCardContent(props: TourCardContentProps) {
  const { step, currentIndex, isFirstStep, isLastStep, onNext, onPrev, onSelectStep, onSkip } = props;

  return (
    <Card variant="elevated" padding="none" shadow="2xl" className="overflow-hidden">
      <Surface padding="md" gap="md" className="flex items-start justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Surface
            tone="elevated"
            border="strong"
            radius="lg"
            textTone="accent"
            shadow="sm"
            className="flex h-8 w-8 shrink-0 items-center justify-center"
          >
            {renderStepIcon(step.icon)}
          </Surface>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="font-mono text-3xs font-medium tracking-wider text-muted-foreground uppercase">
              {step.category}
            </span>
            <CardTitle>{step.title}</CardTitle>
          </div>
        </div>
        {!step.isModuleCheckpoint && !step.externalLink && (
          <Button variant="ghost" size="sm" onClick={onSkip} className="shrink-0 whitespace-nowrap">
            Pular
          </Button>
        )}
      </Surface>

      <Separator tone="subtle" orientation="horizontal" />

      <Surface padding="md" gap="sm" className="flex flex-col">
        {renderDescriptionContent(step.description)}
        {step.externalLink && (
          <a
            href={step.externalLink.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-1.5 pt-1 text-caption font-medium text-foreground underline underline-offset-4 hover:text-live-foreground"
          >
            {step.externalLink.label}
          </a>
        )}
        {step.interactionHint && (
          <p className="text-caption leading-snug text-live-foreground">{step.interactionHint}</p>
        )}
        {step.shortcuts && step.shortcuts.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-2xs text-muted-foreground">Atalhos:</span>
            {step.shortcuts.map(shortcutKey => (
              <Kbd key={shortcutKey} variant="recessed" size="xs">
                {shortcutKey}
              </Kbd>
            ))}
          </div>
        )}
      </Surface>

      <Separator tone="subtle" orientation="horizontal" />

      <Surface tone="base" padding="x-md" gap="sm" className="flex min-w-0 items-center justify-between">
        <TourProgressDots items={OPERATOR_TOUR_STEPS} currentIndex={currentIndex} onSelect={onSelectStep} />
        <TourCardFooterActions
          step={step}
          isFirstStep={isFirstStep}
          isLastStep={isLastStep}
          onNext={onNext}
          onPrev={onPrev}
          onSkip={onSkip}
        />
      </Surface>
    </Card>
  );
}
