/**
 * @module @slices/navigation/ui/components/ForegroundTextDisplay
 * @description Renderizador principal do texto litúrgico no telão com auto-fit dinâmico,
 * higienização de tags e suporte nativo a Tela Dividida Bíblica (Dual Version - RF-14).
 */

import { useRef } from 'react'
import type { ForegroundLayer, MasterMode } from '@lumen/core'
import { sanitizeSlideLines } from '../../daemon/text-sanitizer'
import { useAutoFitText } from '../hooks/useAutoFitText'
import type { ProjectorDisplayConfig } from '../../contracts/projector-contracts'
import { DEFAULT_PROJECTOR_CONFIG } from '../../contracts/projector-contracts'

export interface ForegroundTextDisplayProps {
  foreground: ForegroundLayer
  mode: MasterMode
  config?: ProjectorDisplayConfig
  isPreview?: boolean
}

/**
 * Display de texto do telão do projetor HDMI com suporte a projeção simples e Dual Version (RF-14).
 *
 * @param props - Propriedades com camada foreground e modo da projeção.
 * @param props.foreground - Camada de texto ativa na FSM.
 * @param props.mode - Modo mestre da projeção.
 * @param props.config - Configurações tipográficas do telão.
 * @param props.isPreview - Indica se é a miniatura 16:9 do console do operador.
 * @returns Elemento JSX com o texto auto-ajustado e metadados sóbrios.
 */
export function ForegroundTextDisplay({
  foreground,
  mode,
  config = DEFAULT_PROJECTOR_CONFIG,
  isPreview = false,
}: ForegroundTextDisplayProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  const cleanLines = sanitizeSlideLines(foreground.content)
  const cleanSecondaryLines = foreground.secondaryContent
    ? sanitizeSlideLines(foreground.secondaryContent)
    : []
  const isDualBible = mode === 'BIBLE' && cleanSecondaryLines.length > 0
  const isSongCover = mode === 'SONG' && foreground.reference === 'CAPA'

  // Se for Dual Version, passamos o maior texto entre as duas colunas para que o auto-fit caiba ambas perfeitamente
  const longestColumnLines =
    isDualBible && cleanSecondaryLines.join(' ').length > cleanLines.join(' ').length
      ? cleanSecondaryLines
      : cleanLines

  const { fontSize } = useAutoFitText({
    containerRef,
    content: longestColumnLines,
    minFontSize: isPreview ? 8 : 22,
    maxFontSize: isPreview ? (isSongCover ? 28 : 24) : isDualBible ? 64 : isSongCover ? 96 : 86,
    lineHeightMultiplier: isSongCover ? 1.2 : 1.3,
  })

  const scaledFontSize = Math.max(
    isPreview ? 8 : 16,
    Math.round(fontSize * (config.fontSizeScale ?? 1)),
  )

  const verticalAlignClass =
    config.alignment.vertical === 'top'
      ? 'justify-start'
      : config.alignment.vertical === 'bottom'
        ? 'justify-end'
        : 'justify-center'

  const horizontalAlignClass =
    config.alignment.horizontal === 'left'
      ? 'items-start text-left'
      : config.alignment.horizontal === 'right'
        ? 'items-end text-right'
        : 'items-center text-center'

  if (foreground.imageUrl) {
    return (
      <div className="relative z-30 flex h-full w-full items-center justify-center bg-black select-none">
        <img
          src={foreground.imageUrl}
          alt={foreground.title || 'Slide'}
          className="h-full w-full object-contain"
        />
      </div>
    )
  }

  if (cleanLines.length === 0) {
    return null
  }

  if (isSongCover) {
    return (
      <div
        ref={containerRef}
        className={`relative z-30 flex h-full w-full flex-col ${verticalAlignClass} ${horizontalAlignClass} select-none`}
        style={{
          padding: `${config.safeAreaMarginPercent}%`,
          fontFamily: config.fontFamily,
          color: config.textColor,
        }}
      >
        <div className="flex max-w-5xl flex-col items-center justify-center px-4">
          <h1
            className="font-extrabold tracking-tight transition-all duration-150"
            style={{
              fontSize: `${scaledFontSize}px`,
              lineHeight: 1.2,
              color: config.textColor,
              textShadow: config.textShadow,
              letterSpacing: config.letterSpacing,
              wordBreak: 'break-word',
            }}
          >
            {cleanLines.join(' ')}
          </h1>
          {cleanSecondaryLines.length > 0 && (
            <p
              className={`font-medium tracking-wide text-sky-300 transition-all duration-150 ${
                isPreview ? 'mt-1.5 text-[11px]' : 'mt-4 text-2xl md:text-3xl'
              }`}
              style={{
                textShadow: config.textShadow,
                letterSpacing: '0.05em',
              }}
            >
              {cleanSecondaryLines.join(' ')}
            </p>
          )}
        </div>

        {/* Indicador discreto de slide/estrofe */}
        {foreground.totalSlides > 1 && (
          <div className="absolute bottom-4 right-6 text-xs font-mono text-white/30 select-none">
            {`${foreground.slideIndex + 1} / ${foreground.totalSlides}`}
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className={`relative z-30 flex h-full w-full flex-col ${verticalAlignClass} ${horizontalAlignClass} select-none`}
      style={{
        padding: `${config.safeAreaMarginPercent}%`,
        fontFamily: config.fontFamily,
        color: config.textColor,
      }}
    >
      {isDualBible ? (
        /* Modo Tela Dividida (Dual Version - RF-14) */
        <div className="grid h-full w-full grid-cols-2 items-center gap-8 divide-x divide-white/15">
          {/* Coluna Esquerda: Versão Primária */}
          <div className="flex flex-col items-center justify-center pr-4 text-center">
            {foreground.reference && (
              <div className="mb-4 inline-flex items-center rounded-full bg-slate-900/70 px-4 py-1 text-sm font-semibold tracking-wide text-sky-300 border border-white/10 shadow-lg">
                {foreground.reference}
              </div>
            )}
            <div
              className="w-full font-bold tracking-tight transition-all duration-150"
              style={{
                fontSize: `${Math.max(20, Math.round(scaledFontSize * 0.82))}px`,
                lineHeight: 1.3,
                color: config.textColor,
                textShadow: config.textShadow,
                letterSpacing: config.letterSpacing,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {cleanLines.map((line, index) => (
                <p key={`primary-${index}`} className="mb-2 last:mb-0">
                  {line}
                </p>
              ))}
            </div>
          </div>

          {/* Coluna Direita: Segunda Tradução (Dual Version) */}
          <div className="flex flex-col items-center justify-center pl-8 text-center">
            {(foreground.secondaryReference || foreground.reference) && (
              <div className="mb-4 inline-flex items-center rounded-full bg-slate-900/70 px-4 py-1 text-sm font-semibold tracking-wide text-amber-300 border border-white/10 shadow-lg">
                {foreground.secondaryReference || foreground.reference}
              </div>
            )}
            <div
              className="w-full font-bold tracking-tight text-slate-100 transition-all duration-150"
              style={{
                fontSize: `${Math.max(20, Math.round(scaledFontSize * 0.82))}px`,
                lineHeight: 1.3,
                color: config.textColor,
                textShadow: config.textShadow,
                letterSpacing: config.letterSpacing,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {cleanSecondaryLines.map((line, index) => (
                <p key={`secondary-${index}`} className="mb-2 last:mb-0">
                  {line}
                </p>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Modo Padrão de Projeção (Coluna Única) */
        <>
          {mode === 'BIBLE' && foreground.reference && (
            <div className="mb-4 inline-flex items-center rounded-full bg-slate-900/60 px-4 py-1 text-sm font-semibold tracking-wide text-sky-300 backdrop-blur-xs border border-white/10 shadow-lg">
              {foreground.reference}
            </div>
          )}

          <div
            className="w-full font-bold tracking-tight transition-all duration-150"
            style={{
              fontSize: `${scaledFontSize}px`,
              lineHeight: 1.3,
              color: config.textColor,
              textAlign: config.alignment.horizontal,
              textShadow: config.textShadow,
              letterSpacing: config.letterSpacing,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {cleanLines.map((line, index) => (
              <p key={`${line}-${index}`} className="mb-2 last:mb-0">
                {line}
              </p>
            ))}
          </div>
        </>
      )}

      {/* Indicador discreto de slide/estrofe */}
      {(mode === 'SONG' || mode === 'PPTX') && foreground.totalSlides > 1 && (
        <div className="absolute bottom-4 right-6 text-xs font-mono text-white/30 select-none">
          {`${foreground.slideIndex + 1} / ${foreground.totalSlides}`}
        </div>
      )}
    </div>
  )
}
