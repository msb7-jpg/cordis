/**
 * @module @slices/remote/ui/components/OperatorRemoteView
 * @description Console Web Móvel do Operador via QR Code (`/remote/operator` - RF-26B).
 * Permite controle volante das principais funções da cabine pelo celular/tablet:
 * Controles de Saída (Blackout, Ocultar Letra, Limpar Fundo, Congelar), Navegação do Culto, Bíblia Rápida e Alertas.
 */

import { useState, useRef } from 'react'
import {
  EyeOff,
  FileText,
  ImageOff,
  Snowflake,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Bell,
  ListMusic,
  MonitorOff,
} from 'lucide-react'
import type { ActionCommand, ScreenState } from '@lumen/core'
import type {
  GlobalThemeConfig,
  ProjectorDisplayConfig,
} from '@slices/navigation/contracts/projector-contracts'
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts'
import { Button } from '@ui/components/ui/button'
import { Input } from '@ui/components/ui/input'
import { ProjectorScreen } from '@slices/navigation/ui/components/ProjectorScreen'
import { useCurrentLiturgyQuery } from '@slices/liturgy/ui/queries/liturgy-queries'
import { bibleService } from '@slices/bible/ui/services/bible-service'
import { stageService } from '@slices/stage/ui/services/stage-service'

export interface OperatorRemoteViewProps {
  state: ScreenState
  stageState?: LiveStageState
  projectorConfig?: ProjectorDisplayConfig
  globalTheme?: GlobalThemeConfig
  dispatch: (command: ActionCommand) => void
}

/**
 * Aplicação Web Móvel do Operador (`/remote/operator`).
 *
 * @param props - Propriedades do console móvel.
 * @param props.state - Estado atômico atual do telão.
 * @param props.stageState - Estado sincronizado de alertas e cronômetros.
 * @param props.projectorConfig - Configuração visual sincronizada do projetor.
 * @param props.globalTheme - Tema global sincronizado.
 * @param props.dispatch - Despachante de comandos para a FSM.
 * @returns Elemento JSX responsivo para operação volante via smartphone.
 */
export function OperatorRemoteView({
  state,
  stageState,
  projectorConfig,
  globalTheme,
  dispatch,
}: OperatorRemoteViewProps) {
  const [activeTab, setActiveTab] = useState<'control' | 'liturgy' | 'bible' | 'alerts'>('control')
  const [bibleRefInput, setBibleRefInput] = useState('jo 3 16')
  const [bibleFeedback, setBibleFeedback] = useState<string | null>(null)
  const [alertInput, setAlertInput] = useState('')
  const carouselRef = useRef<HTMLDivElement | null>(null)

  const { data: liturgy } = useCurrentLiturgyQuery()
  const slides = state.foreground.slides ?? []

  const handleQuickBibleProject = async () => {
    if (!bibleRefInput.trim()) return
    try {
      const lookup = await bibleService.lookupReference(bibleRefInput.trim(), 'ACF')
      if (lookup && lookup.verses.length > 0) {
        const slides = lookup.verses.map((verseItem) => ({
          content: [verseItem.text],
          reference: `${lookup.reference} (v.${verseItem.verse})`,
        }))
        dispatch({
          type: 'PRESENT_ITEM',
          itemId: `bible_${lookup.reference}`,
          mode: 'BIBLE',
          foreground: {
            title: lookup.reference,
            reference: slides[0].reference,
            content: slides[0].content,
            slides,
            slideIndex: 0,
            totalSlides: slides.length,
          },
        })
        setBibleFeedback(`Projetado: ${lookup.reference}`)
      }
    } catch {
      setBibleFeedback('Referência não encontrada')
    }
  }

  const handleSendQuickAlert = async () => {
    if (!alertInput.trim()) return
    await stageService.triggerAlert({
      label: 'AVISO DA CABINE',
      message: alertInput.trim(),
      style: 'urgent',
      durationSeconds: 15,
    })
    setAlertInput('')
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-zinc-950 text-zinc-100 select-none">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-400 truncate max-w-[180px]">
            {state.foreground.title || 'Telão Ativo'}
          </span>
        </div>
        <span className="tabular-nums font-mono text-xs text-zinc-400">
          Slide {state.foreground.slideIndex + 1}/{Math.max(1, state.foreground.totalSlides)}
        </span>
      </header>

      {/* Abas de Navegação Móvel */}
      <nav className="grid grid-cols-4 gap-1 border-b border-zinc-800 bg-zinc-950 p-2">
        <Button
          size="sm"
          variant={activeTab === 'control' ? 'activeInfo' : 'ghost'}
          onClick={() => setActiveTab('control')}
        >
          <MonitorOff className="h-3.5 w-3.5" />
          <span>Saída</span>
        </Button>
        <Button
          size="sm"
          variant={activeTab === 'liturgy' ? 'activeInfo' : 'ghost'}
          onClick={() => setActiveTab('liturgy')}
        >
          <ListMusic className="h-3.5 w-3.5" />
          <span>Culto</span>
        </Button>
        <Button
          size="sm"
          variant={activeTab === 'bible' ? 'activeInfo' : 'ghost'}
          onClick={() => setActiveTab('bible')}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Bíblia</span>
        </Button>
        <Button
          size="sm"
          variant={activeTab === 'alerts' ? 'activeInfo' : 'ghost'}
          onClick={() => setActiveTab('alerts')}
        >
          <Bell className="h-3.5 w-3.5" />
          <span>Alertas</span>
        </Button>
      </nav>

      {/* Conteúdo da Aba Selecionada */}
      <main className="flex flex-1 flex-col gap-4 p-4 overflow-y-auto">
        {activeTab === 'control' && (
          <div className="flex flex-col gap-4">
            {/* Mini-Preview 16:9 ao Vivo */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span className="font-mono uppercase">Preview do Telão (16:9)</span>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => dispatch({ type: 'NAV_PREV' })}
                    title="Slide Anterior"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => dispatch({ type: 'NAV_NEXT' })}
                    title="Próximo Slide"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-zinc-800 bg-black shadow-2xl shadow-black/90">
                <ProjectorScreen
                  state={state}
                  stageState={stageState}
                  config={projectorConfig}
                  globalTheme={globalTheme}
                  isPreview={true}
                />
              </div>
            </div>

            {/* Carrossel Horizontal de Slides (Swipe mobile / Clique desktop) */}
            {slides.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-mono text-zinc-400 uppercase">
                  Slides ({state.foreground.slideIndex + 1}/{slides.length})
                </span>
                <div
                  ref={carouselRef}
                  className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-2"
                >
                  {slides.map((slide, idx) => {
                    const isActive = state.foreground.slideIndex === idx
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => dispatch({ type: 'NAV_GOTO', slideIndex: idx })}
                        className={`snap-center shrink-0 w-44 rounded-lg border p-2.5 text-left transition ${
                          isActive
                            ? 'border-emerald-500/70 bg-emerald-950/25 ring-1 ring-emerald-500/40'
                            : 'border-zinc-800 bg-zinc-900 hover:bg-zinc-800'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between text-[10px]">
                          <span className="font-semibold text-zinc-300">Slide {idx + 1}</span>
                          {isActive && (
                            <span className="rounded bg-emerald-500/20 px-1 text-[9px] font-bold text-emerald-300">
                              NO AR
                            </span>
                          )}
                        </div>
                        {slide.imageUrl ? (
                          <img
                            src={slide.imageUrl}
                            alt={`Slide ${idx + 1}`}
                            className="aspect-video w-full rounded bg-black object-contain"
                          />
                        ) : (
                          <p className="line-clamp-3 text-[11px] text-zinc-200 leading-snug">
                            {slide.content.join(' ')}
                          </p>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Button
                variant={state.outputControl.blackout ? 'activeDanger' : 'danger'}
                className="h-14 text-sm font-semibold"
                onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' })}
              >
                <EyeOff className="h-4 w-4" />
                <span>Blackout (F1)</span>
              </Button>

              <Button
                variant={state.outputControl.clearText ? 'activeInfo' : 'secondary'}
                className="h-14 text-sm font-semibold"
                onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' })}
              >
                <FileText className="h-4 w-4" />
                <span>Ocultar Letra</span>
              </Button>

              <Button
                variant={state.outputControl.clearBg ? 'activeInfo' : 'secondary'}
                className="h-14 text-sm font-semibold"
                onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearBg' })}
              >
                <ImageOff className="h-4 w-4" />
                <span>Limpar Fundo</span>
              </Button>

              <Button
                variant={state.outputControl.freeze ? 'activeInfo' : 'secondary'}
                className="h-14 text-sm font-semibold"
                onClick={() => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'freeze' })}
              >
                <Snowflake className="h-4 w-4" />
                <span>Congelar</span>
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'liturgy' && (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-zinc-400">
              Itens do Roteiro ({liturgy?.title || 'Culto Ativo'})
            </span>
            {liturgy?.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-3"
              >
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-white">{item.title}</span>
                  <span className="text-[11px] font-mono text-zinc-400">{item.type}</span>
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
                      })
                    }
                  }}
                >
                  Projetar
                </Button>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'bible' && (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              void handleQuickBibleProject()
            }}
            className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4"
          >
            <span className="text-xs font-semibold text-zinc-400 uppercase">
              Busca Bíblica Rápida (Quick Jump)
            </span>
            <Input
              value={bibleRefInput}
              onChange={(event) => setBibleRefInput(event.target.value)}
              placeholder="Ex: jo 3 16, sl 23 1-6..."
            />
            <Button type="submit">
              <BookOpen className="h-4 w-4" />
              <span>Projetar Passagem</span>
            </Button>
            {bibleFeedback && (
              <span className="text-xs text-emerald-400">{bibleFeedback}</span>
            )}
          </form>
        )}

        {activeTab === 'alerts' && (
          <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <span className="text-xs font-semibold text-amber-400 uppercase">
              Alerta Rápido Lower Third
            </span>
            <Input
              value={alertInput}
              onChange={(event) => setAlertInput(event.target.value)}
              placeholder="Mensagem de berçário ou placa de veículo..."
            />
            <div className="flex gap-2">
              <Button className="flex-1" onClick={handleSendQuickAlert}>
                <Bell className="h-4 w-4" />
                <span>Enviar Alerta</span>
              </Button>
              <Button variant="danger" onClick={() => stageService.dismissAlert(true)}>
                Limpar
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Controles Permanentes de Avanço/Recuo */}
      <footer className="grid grid-cols-2 gap-3 border-t border-zinc-800 bg-zinc-950 p-4">
        <Button
          variant="secondary"
          size="lg"
          className="h-12"
          onClick={() => dispatch({ type: 'NAV_PREV' })}
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Slide Anterior</span>
        </Button>
        <Button
          variant="default"
          size="lg"
          className="h-12"
          onClick={() => dispatch({ type: 'NAV_NEXT' })}
        >
          <span>Próximo Slide</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </footer>
    </div>
  )
}
