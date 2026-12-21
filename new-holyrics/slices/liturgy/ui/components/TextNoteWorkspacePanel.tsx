/**
 * @module slices/liturgy/ui/components/TextNoteWorkspacePanel
 * @description Painel central do Workspace para visualizar, editar, enviar ao palco e projetar anotações de culto (`TEXT`).
 */

import { FileText, Pencil, Send } from 'lucide-react';
import type { SlideItem } from '@lumen/core';
import { stageService } from '@slices/stage/ui/services/stage-service';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import { Surface } from '@ui/components/ui/surface';
import { TEXT_NOTE_CATEGORY_LABELS, type TextNoteCategory } from '../../contracts/note-slide-helpers';

/**
 * Propriedades do painel de visualização de anotações de culto no Workspace central.
 */
interface TextNoteWorkspacePanelProps {
  title: string;
  category: TextNoteCategory;
  slides: SlideItem[];
  isLiveOnScreen?: boolean;
  activeSlideIndex?: number;
  focusedIndex?: number;
  onSelectSlide: (slideIndex: number) => void;
  onProjectSlide: (slideIndex: number) => void;
  onEditNote: () => void;
}

/**
 * Exibe os blocos/slides de uma anotação litúrgica com ações de edição e envio rápido ao palco.
 */
export function TextNoteWorkspacePanel({
  title,
  category,
  slides,
  isLiveOnScreen = false,
  activeSlideIndex = 0,
  focusedIndex = 0,
  onSelectSlide,
  onProjectSlide,
  onEditNote,
}: TextNoteWorkspacePanelProps) {
  const handleSendToStage = () => {
    const targetSlide = slides[focusedIndex] ?? slides[0];
    const message = targetSlide ? targetSlide.content.join(' ') : title;
    void stageService.setPastorMessage(message, 'info');
  };

  return (
    <Surface as="section" tone="canvas" padding="md" overflow="y-auto" className="flex h-full flex-col">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
          <span className="truncate font-semibold uppercase text-foreground">{title}</span>
          <Badge variant="secondary" size="xs">
            {TEXT_NOTE_CATEGORY_LABELS[category]}
          </Badge>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSendToStage}
            title="Enviar o slide selecionado como recado interno para o retorno de palco"
          >
            <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Enviar ao Palco</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={onEditNote} title="Editar esta anotação">
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Editar</span>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {slides.map((slide, index) => {
          const isCurrentLive = isLiveOnScreen && activeSlideIndex === index;
          const isFocused = !isCurrentLive && focusedIndex === index;

          return (
            <Card
              key={index}
              variant={isCurrentLive ? 'positive' : isFocused ? 'active' : 'default'}
              padding="md"
              gap="xs"
              interactive
              onClick={() => onSelectSlide(index)}
              onDoubleClick={() => onProjectSlide(index)}
              className="group relative flex flex-col"
            >
              {isCurrentLive && <LiveIndicator variant="icon" className="absolute top-3 right-3" />}
              {slide.content.map((line, lineIdx) => (
                <p key={lineIdx} className="font-sans text-sm leading-relaxed text-foreground">
                  {line}
                </p>
              ))}
            </Card>
          );
        })}
      </div>
    </Surface>
  );
}
