/**
 * @module slices/remote/ui/components/OperatorRemoteSecondaryTabs
 * @description Abas secundárias (Culto, Bíblia Rápida e Alertas) do console web móvel do operador.
 */

import { useSignal } from '@preact/signals-react';
import { BookOpen, Bell } from 'lucide-react';
import type { ActionCommand } from '@lumen/core';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Input } from '@ui/components/ui/input';
import { Surface } from '@ui/components/ui/surface';
import { useCurrentLiturgyQuery } from '@slices/liturgy/ui/queries/liturgy-queries';
import { bibleService } from '@slices/bible/ui/services/bible-service';
import { stageService } from '@slices/stage/ui/services/stage-service';

/**
 * Propriedades das abas secundárias do console web móvel do operador.
 */
interface OperatorRemoteSecondaryTabsProps {
  activeTab: 'liturgy' | 'bible' | 'alerts';
  dispatch: (command: ActionCommand) => void;
}

/**
 * Renderiza o conteúdo das abas de Culto, Bíblia Rápida e Alertas no console móvel.
 */
export function OperatorRemoteSecondaryTabs({ activeTab, dispatch }: OperatorRemoteSecondaryTabsProps) {
  const bibleRefInput = useSignal('jo 3 16');
  const bibleFeedback = useSignal<string | null>(null);
  const alertInput = useSignal('');
  const { data: liturgy } = useCurrentLiturgyQuery();

  const handleQuickBibleProject = async () => {
    const queryText = bibleRefInput.value.trim();
    if (!queryText) return;
    try {
      const lookup = await bibleService.lookupReference(queryText, 'ACF');
      if (lookup && lookup.verses.length > 0) {
        const bibleSlides = lookup.verses.map(verseItem => ({
          content: [verseItem.text],
          reference: `${lookup.reference} (v.${verseItem.verse})`,
        }));
        const firstSlide = bibleSlides[0];
        if (!firstSlide) return;
        dispatch({
          type: 'PRESENT_ITEM',
          itemId: `bible_${lookup.reference}`,
          mode: 'BIBLE',
          foreground: {
            title: lookup.reference,
            reference: firstSlide.reference,
            content: firstSlide.content,
            slides: bibleSlides,
            slideIndex: 0,
            totalSlides: bibleSlides.length,
          },
        });
        bibleFeedback.value = `Projetado: ${lookup.reference}`;
      }
    } catch {
      bibleFeedback.value = 'Referência não encontrada';
    }
  };

  const handleSendQuickAlert = async () => {
    const message = alertInput.value.trim();
    if (!message) return;
    await stageService.triggerAlert({
      label: 'AVISO DA CABINE',
      message,
      style: 'urgent',
      durationSeconds: 15,
    });
    alertInput.value = '';
  };

  if (activeTab === 'liturgy') {
    return (
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-muted-foreground">
          Itens do Roteiro ({liturgy?.title || 'Culto Ativo'})
        </span>
        {liturgy?.items.map(item => (
          <Card key={item.id} variant="default" padding="sm" gap="sm" className="flex items-center justify-between">
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold text-foreground-strong">{item.title}</span>
              <span className="font-mono text-caption text-muted-foreground">{item.type}</span>
            </div>
            <Button
              size="sm"
              disabled={item.type !== 'TEXT'}
              title={
                item.type === 'TEXT'
                  ? 'Projetar item de texto'
                  : 'Projeção remota direta disponível apenas para itens de texto'
              }
              onClick={() => {
                if (item.type === 'TEXT') {
                  dispatch({
                    type: 'PRESENT_ITEM',
                    itemId: item.id,
                    mode: 'TEXT',
                    foreground: {
                      title: item.title,
                      content: item.content,
                      slideIndex: 0,
                      totalSlides: 1,
                    },
                  });
                }
              }}
            >
              Projetar
            </Button>
          </Card>
        ))}
      </div>
    );
  }

  if (activeTab === 'bible') {
    return (
      <Surface tone="base" border="all" radius="xl" padding="md">
        <form
          onSubmit={event => {
            event.preventDefault();
            void handleQuickBibleProject();
          }}
          className="flex flex-col gap-3"
        >
          <span className="text-xs font-semibold uppercase text-muted-foreground">
            Busca Bíblica Rápida (Quick Jump)
          </span>
          <Input
            value={bibleRefInput.value}
            onChange={event => {
              bibleRefInput.value = event.target.value;
            }}
            placeholder="Ex: jo 3 16, sl 23 1-6..."
          />
          <Button type="submit">
            <BookOpen className="h-4 w-4" />
            <span>Projetar Passagem</span>
          </Button>
          {bibleFeedback.value && <span className="text-xs text-live-foreground">{bibleFeedback.value}</span>}
        </form>
      </Surface>
    );
  }

  return (
    <Surface tone="base" border="all" radius="xl" padding="md" gap="md" className="flex flex-col">
      <span className="text-xs font-semibold uppercase text-warning-foreground">Alerta Rápido Lower Third</span>
      <Input
        value={alertInput.value}
        onChange={event => {
          alertInput.value = event.target.value;
        }}
        placeholder="Mensagem de berçário ou placa de veículo..."
      />
      <div className="flex gap-2">
        <Button className="flex-1" onClick={() => void handleSendQuickAlert()}>
          <Bell className="h-4 w-4" />
          <span>Enviar Alerta</span>
        </Button>
        <Button variant="destructive" onClick={() => stageService.dismissAlert(true)}>
          Limpar
        </Button>
      </div>
    </Surface>
  );
}
