import type { MasterMode, BackgroundLayer, ForegroundLayer } from './screen-state';

/**
 * Comandos tipados aceitos pelo reducer e pela engine da FSM de projeção.
 */
export type ActionCommand =
  | { type: 'NAV_NEXT' }
  | { type: 'NAV_PREV' }
  | { type: 'NAV_GOTO'; slideIndex: number }
  | {
      type: 'SET_OUTPUT_CONTROL';
      mask: Partial<{
        blackout: boolean;
        clearText: boolean;
        clearBg: boolean;
        showWallpaper: boolean;
        freeze: boolean;
      }>;
    }
  | { type: 'TOGGLE_OUTPUT_CONTROL'; target: 'blackout' | 'clearText' | 'clearBg' | 'showWallpaper' | 'freeze' }
  | { type: 'CLEAR_OUTPUT_CONTROL' }
  | {
      type: 'PRESENT_ITEM';
      itemId: string;
      mode: MasterMode;
      foreground: ForegroundLayer;
      background?: BackgroundLayer;
    }
  | { type: 'SET_BACKGROUND'; background: BackgroundLayer }
  | { type: 'CLEAR_SCREEN' };
