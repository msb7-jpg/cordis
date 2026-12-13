/**
 * @module slices/liturgy/ui/components/LiturgyColumnTabsBar
 * @description Barra de navegação com as 6 abas superiores da Coluna 1 (Roteiro, Letras, Imagens, Vídeos, Áudio, Arquivos).
 */

import { Calendar, Image as ImageIcon, Film, Presentation, Music, Headphones } from 'lucide-react';
import type { LeftColumnTab } from '../hooks/useLeftColumnTabs';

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
  { id: 'LETRAS', label: 'Letras', title: 'Letras de Músicas e Busca Bíblica', icon: Music },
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
 *
 * @param props - Propriedades da barra de abas.
 * @returns Elemento JSX da barra de navegação.
 */
export function LiturgyColumnTabsBar({
  activeTab,
  isRoteiroDropHover,
  onSelectTab,
  onRoteiroDragOver,
  onRoteiroDragLeave,
  onRoteiroDrop,
}: LiturgyColumnTabsBarProps) {
  const roteiroClass = isRoteiroDropHover
    ? 'bg-zinc-700 text-zinc-100 ring-1 ring-zinc-400'
    : activeTab === 'ROTEIRO'
      ? 'bg-zinc-800 text-zinc-100 shadow-sm'
      : 'text-zinc-400 hover:text-zinc-200';

  return (
    <div className="mb-3 grid grid-cols-6 gap-0.5 rounded-lg bg-zinc-900 p-1 border border-zinc-800/80 text-[11px] shrink-0">
      <button
        type="button"
        onClick={() => onSelectTab('ROTEIRO')}
        onDragOver={onRoteiroDragOver}
        onDragLeave={onRoteiroDragLeave}
        onDrop={onRoteiroDrop}
        title="Ordem do Culto (arraste qualquer item ou arquivo para cá)"
        className={`flex flex-col items-center justify-center gap-0.5 py-1.5 font-medium rounded-md transition ${roteiroClass}`}
      >
        <Calendar className="h-4 w-4" strokeWidth={1.75} />
        <span className="text-[11px] font-medium">Roteiro</span>
      </button>

      {SECONDARY_TABS.map(tab => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            title={tab.title}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 font-medium rounded-md transition ${
              isActive ? 'bg-zinc-800 text-zinc-100 shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.75} />
            <span className="text-[11px] font-medium">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
