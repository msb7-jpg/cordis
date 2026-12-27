/**
 * @module slices/liturgy/ui/components/TextNoteWorkspacePanel
 * @description Painel central do Workspace para visualizar, editar, enviar ao palco e projetar anotações de culto (`TEXT`).
 */

import { FileText, Pencil, Tv } from '@ui/components/ui/icons';
import type { SlideItem } from '@cordis/core';
import { stageService } from '@slices/stage/ui/services/stage-service';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import type { TextNoteCategory } from '../../contracts/note-slide-helpers';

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
  category: _category,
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
    <Surface as="section" tone="canvas" overflow="hidden" className="flex h-full min-h-0 flex-col">
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
              <span className="truncate font-semibold uppercase text-foreground">{title}</span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSendToStage}
                title="Enviar o slide selecionado como recado interno para o retorno de palco"
              >
                <Tv className="h-3.5 w-3.5" strokeWidth={1.75} />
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
                  {slide.content.map((line, lineIdx) => (
                    <p
                      key={lineIdx}
                      className={
                        isCurrentLive
                          ? 'font-sans text-sm leading-7 text-foreground-strong transition-colors'
                          : isFocused
                            ? 'font-sans text-sm leading-7 text-foreground transition-colors'
                            : isLiveOnScreen
                              ? 'font-sans text-sm leading-7 text-foreground-soft/75 transition-colors group-hover:text-foreground'
                              : 'font-sans text-sm leading-7 text-foreground-soft transition-colors group-hover:text-foreground'
                      }
                    >
                      {line}
                    </p>
                  ))}
                </Card>
              );
            })}
          </div>
        </div>
      </ScrollArea>
    </Surface>
  );
}
