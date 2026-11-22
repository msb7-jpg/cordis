/**
 * @module @slices/songs/ui/components/SongStanzaGrid
 * @description Grid central minimalista de estrofes da música selecionada na Coluna Central do Operador (FEAT-014).
 */

import { Pencil } from 'lucide-react'
import { LiveIndicator } from '@ui/components/ui/live-indicator'
import type { Song } from '../../contracts/song-contracts'

export interface SongStanzaGridProps {
  song: Song
  activeSlideIndex?: number
  isLiveOnScreen?: boolean
  focusedIndex?: number
  onSelectStanza?: (index: number) => void
  onProjectStanza?: (index: number) => void
  onEditSong?: (song: Song) => void
}

/**
 * Grid minimalista de estrofes da música no painel central do operador.
 *
 * @param props - Propriedades do componente.
 * @returns Elemento JSX com os cartões minimalistas de título e estrofes.
 */
export function SongStanzaGrid({
  song,
  activeSlideIndex,
  isLiveOnScreen,
  focusedIndex,
  onSelectStanza,
  onProjectStanza,
  onEditSong,
}: SongStanzaGridProps) {
  const isCoverLive = Boolean(isLiveOnScreen && activeSlideIndex === 0)
  const isCoverFocused = !isCoverLive && focusedIndex === 0

  return (
    <div className="flex flex-col gap-1.5">
      <div className="mb-1 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 truncate">
          <span className="font-semibold uppercase tracking-wide text-zinc-100 truncate">
            {song.title} <span className="text-zinc-400 font-normal">— {song.artist}</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => onEditSong?.(song)}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100 transition shrink-0 ml-2"
          title="Editar letra, título e fundo desta música"
        >
          <Pencil className="h-3 w-3" strokeWidth={1.75} />
          <span>Editar</span>
        </button>
      </div>

      {/* Slide 0: Capa da Música (Título & Artista) */}
      <div
        onClick={() => onSelectStanza?.(0)}
        onDoubleClick={() => onProjectStanza?.(0)}
        className={`group relative flex cursor-pointer rounded-lg px-3.5 py-3 transition select-none ${
          isCoverLive
            ? 'bg-zinc-500/20 border border-zinc-400/50'
            : isCoverFocused
              ? 'bg-zinc-500/15 border border-zinc-700/40'
              : 'bg-transparent hover:bg-zinc-500/10 border border-transparent'
        }`}
      >
        {isCoverLive && (
          <LiveIndicator variant="icon" className="absolute top-3 right-3" />
        )}

        <div className="flex-1 min-w-0 pr-7">
          <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 block mb-0.5">
            Título
          </span>
          <p
            className={`font-sans text-[14px] leading-relaxed truncate ${
              isCoverLive
                ? 'text-zinc-50 font-medium'
                : isCoverFocused
                  ? 'text-zinc-100 font-medium'
                  : 'text-zinc-300 group-hover:text-zinc-100'
            }`}
          >
            {song.title}
          </p>
          {song.artist && (
            <p className="font-sans text-xs text-zinc-400 truncate mt-0.5">
              {song.artist}
            </p>
          )}
        </div>
      </div>

      {song.sections.map((section, index) => {
        const slideIndex = index + 1
        const isCurrentLive = Boolean(isLiveOnScreen && activeSlideIndex === slideIndex)
        const isFocused = !isCurrentLive && focusedIndex === slideIndex

        return (
          <div
            key={section.id}
            onClick={() => onSelectStanza?.(slideIndex)}
            onDoubleClick={() => onProjectStanza?.(slideIndex)}
            className={`group relative flex cursor-pointer rounded-lg px-3.5 py-3 transition select-none ${
              isCurrentLive
                ? 'bg-zinc-500/20 border border-zinc-400/50'
                : isFocused
                  ? 'bg-zinc-500/15 border border-zinc-700/40'
                  : 'bg-transparent hover:bg-zinc-500/10 border border-transparent'
            }`}
          >
            {isCurrentLive && (
              <LiveIndicator variant="icon" className="absolute top-3 right-3" />
            )}

            <p
              className={`flex-1 whitespace-pre-line font-sans text-[14px] leading-relaxed pr-7 transition-colors ${
                isCurrentLive
                  ? 'text-zinc-50 font-medium'
                  : isFocused
                    ? 'text-zinc-100'
                    : 'text-zinc-300 group-hover:text-zinc-100'
              }`}
            >
              {section.lines.join('\n')}
            </p>
          </div>
        )
      })}
    </div>
  )
}
