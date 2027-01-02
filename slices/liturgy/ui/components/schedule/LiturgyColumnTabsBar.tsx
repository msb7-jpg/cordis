/**
 * @module slices/liturgy/ui/components/LiturgyColumnTabsBar
 * @description Barra de navegação com as 6 abas superiores da Coluna 1 (Roteiro, Letras, Imagens, Vídeos, Áudio, Arquivos).
 */

import { Calendar, Image as ImageIcon, Film, Presentation, Music, Headphones } from '@ui/components/ui/icons';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import type { LeftColumnTab } from '../../hooks/useLeftColumnTabs';

/**
 * Propriedades da barra de abas da coluna esquerda.
 */
interface LiturgyColumnTabsBarProps {
  activeTab: LeftColumnTab;
  isRoteiroDropHover: boolean;
  onSelectTab: (tab: LeftColumnTab) => void;
  onRoteiroDragOver: (event: React.DragEvent) => void;
  onRoteiroDragLeave: () => void;
  onRoteiroDrop: (event: React.DragEvent) => void;
}

const SECONDARY_TABS: readonly {
  id: Exclude<LeftColumnTab, 'ROTEIRO'>;
  label: string;
  title: string;
  icon: typeof Music;
}[] = [
  {
    id: 'LETRAS',
    label: 'Letras',
    title: 'Letras de Músicas e Busca Bíblica (clique para projetar ou arraste ao roteiro)',
    icon: Music,
  },
  {
    id: 'IMAGENS',
    label: 'Imagens',
    title: 'Galeria de Imagens (clique para projetar ou arraste ao roteiro)',
    icon: ImageIcon,
  },
  {
    id: 'VIDEOS',
    label: 'Vídeos',
    title: 'Galeria de Vídeos e Loops (clique para projetar ou arraste ao roteiro)',
    icon: Film,
  },
  { id: 'AUDIO', label: 'Áudio', title: 'Biblioteca de Áudio (arraste ao Roteiro)', icon: Headphones },
  { id: 'ARQUIVOS', label: 'Arquivos', title: 'Apresentações e Arquivos (.pptx, .pdf)', icon: Presentation },
];

/**
 * Renderiza os botões das 6 abas superiores da coluna de liturgia com suporte a drop na aba Roteiro.
 */
export function LiturgyColumnTabsBar({
  activeTab,
  isRoteiroDropHover,
  onSelectTab,
  onRoteiroDragOver,
  onRoteiroDragLeave,
  onRoteiroDrop,
}: LiturgyColumnTabsBarProps) {
  return (
    <div data-tour="workspace-tabs" className="@container mb-3">
      <SegmentedControl layout="grid" columns={6}>
        <SegmentedControlItem
          orientation="vertical"
          active={activeTab === 'ROTEIRO'}
          highlighted={isRoteiroDropHover}
          onClick={() => onSelectTab('ROTEIRO')}
          onDragOver={onRoteiroDragOver}
          onDragLeave={onRoteiroDragLeave}
          onDrop={onRoteiroDrop}
          aria-label="Roteiro"
          title="Ordem do Culto (arraste qualquer item ou arquivo para cá)"
        >
          <Calendar size={18} />
          <span className="hidden max-w-full truncate @[340px]:inline">Roteiro</span>
        </SegmentedControlItem>

        {SECONDARY_TABS.map(tab => {
          const Icon = tab.icon;
          return (
            <SegmentedControlItem
              key={tab.id}
              orientation="vertical"
              active={activeTab === tab.id}
              onClick={() => onSelectTab(tab.id)}
              aria-label={tab.label}
              title={tab.title}
            >
              <Icon size={18} />
              <span className="hidden max-w-full truncate @[340px]:inline">{tab.label}</span>
            </SegmentedControlItem>
          );
        })}
      </SegmentedControl>
    </div>
  );
}
