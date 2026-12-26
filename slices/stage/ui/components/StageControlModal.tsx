/**
 * @module slices/stage/ui/components/StageControlModal
 * @description Modal dedicado no Console do Operador para Palco/Recados, Cronômetros ou Alertas na Tela.
 */

import { useSignal } from '@preact/signals-react';
import { Tv, Timer, Bell } from '@ui/components/ui/icons';
import { Modal, ModalBody, ModalHeader } from '@ui/components/ui/modal';
import { AnimatedHeight } from '@ui/components/ui/motion/animated-height';
import { PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import type { LiveStageState, StageModalTab } from '../../contracts/stage-contracts';
import { StageTabPanel } from './StageTabPanel';
import { TimerTabPanel } from './TimerTabPanel';
import { AlertsTabPanel } from './AlertsTabPanel';

/**
 * Propriedades do modal contextual de controle de palco, cronômetros e alertas.
 */
export interface StageControlModalProps {
  isOpen: boolean;
  initialTab?: StageModalTab;
  stageState: LiveStageState;
  onClose: () => void;
}

const SECTION_META: Record<StageModalTab, { title: string; shortLabel: string; icon: typeof Tv }> = {
  stage: { title: 'Palco & Recados', shortLabel: 'Palco', icon: Tv },
  timer: { title: 'Cronômetros & Contagem', shortLabel: 'Cronômetro', icon: Timer },
  alerts: { title: 'Alertas na Tela', shortLabel: 'Alertas', icon: Bell },
};

const STAGE_TABS: readonly StageModalTab[] = ['stage', 'timer', 'alerts'];

function StageControlModalBody({
  initialTab,
  stageState,
  onClose,
}: {
  initialTab: StageModalTab;
  stageState: LiveStageState;
  onClose: () => void;
}) {
  const activeTab = useSignal<StageModalTab>(initialTab);
  const { title, icon: HeaderIcon } = SECTION_META[activeTab.value];

  return (
    <>
      <ModalHeader
        icon={<HeaderIcon className="h-4 w-4" strokeWidth={1.75} />}
        title={title}
        onClose={onClose}
        actions={
          <SegmentedControl tone="recessed">
            {STAGE_TABS.map(tabKey => {
              const meta = SECTION_META[tabKey];
              const TabIcon = meta.icon;
              return (
                <SegmentedControlItem
                  key={tabKey}
                  active={activeTab.value === tabKey}
                  onClick={() => {
                    activeTab.value = tabKey;
                  }}
                >
                  <TabIcon className="h-3.5 w-3.5" />
                  <span>{meta.shortLabel}</span>
                </SegmentedControlItem>
              );
            })}
          </SegmentedControl>
        }
      />
      <ModalBody padding="lg">
        <AnimatedHeight>
          <PresencePanel contentKey={activeTab.value} direction="up" speed="fast" mode="enter-only">
            {activeTab.value === 'stage' && <StageTabPanel stageState={stageState} />}
            {activeTab.value === 'timer' && <TimerTabPanel stageState={stageState} />}
            {activeTab.value === 'alerts' && <AlertsTabPanel stageState={stageState} />}
          </PresencePanel>
        </AnimatedHeight>
      </ModalBody>
    </>
  );
}

/**
 * Modal contextual exibindo diretamente a seção selecionada (Palco, Cronômetros ou Alertas).
 */
export function StageControlModal({ isOpen, initialTab = 'stage', stageState, onClose }: StageControlModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" height="content" align="top" testId="stage-control-modal">
      {isOpen && (
        <StageControlModalBody key={initialTab} initialTab={initialTab} stageState={stageState} onClose={onClose} />
      )}
    </Modal>
  );
}
