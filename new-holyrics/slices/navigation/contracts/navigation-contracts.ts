import type { OutputControlMask } from '@lumen/core'

export interface NavigationStatePayload {
  activeSlide: number
  totalSlides: number
  canNext: boolean
  canPrev: boolean
  outputControl: OutputControlMask
}

export type KeyAction =
  | 'nav next'
  | 'nav prev'
  | 'nav return'
  | 'output blackout'
  | 'output clear-text'
  | 'output logo'
  | 'output freeze'
  | 'quick bible'
  | 'quick song'
