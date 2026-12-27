import { z } from 'zod';

/**
 * Modo mestre ativo na projeção principal.
 */
export type MasterMode = 'SONG' | 'BIBLE' | 'PPTX' | 'MEDIA' | 'COUNTDOWN' | 'TEXT' | 'EMPTY';

/**
 * Máscara booleana de controles de emergência da saída de projeção.
 */
export interface OutputControlMask {
  blackout: boolean;
  clearText: boolean;
  clearBg: boolean;
  showWallpaper: boolean;
  freeze: boolean;
}

/**
 * Camada visual de fundo (cor sólida, imagem ou vídeo em loop).
 */
export interface BackgroundLayer {
  type: 'color' | 'image' | 'video';
  source: string;
  muted?: boolean;
  loop?: boolean;
}

/**
 * Representa um slide individual dentro de uma sequência apresentável na FSM.
 */
export const SlideItemSchema = z.object({
  content: z.array(z.string()),
  secondaryContent: z.array(z.string()).optional(),
  reference: z.string().optional(),
  secondaryReference: z.string().optional(),
  imageUrl: z.string().optional(),
});

/**
 * Tipo inferido de um slide individual na camada de foreground.
 */
export type SlideItem = z.infer<typeof SlideItemSchema>;

export const ForegroundLayerSchema = z.object({
  title: z.string().optional(),
  reference: z.string().optional(),
  secondaryReference: z.string().optional(),
  content: z.array(z.string()),
  secondaryContent: z.array(z.string()).optional(),
  nextSlideContent: z.array(z.string()).optional(),
  imageUrl: z.string().optional(),
  slides: z.array(SlideItemSchema).optional(),
  activeLineIndex: z.number().optional(),
  slideIndex: z.number(),
  totalSlides: z.number(),
});

/**
 * Camada de texto e slides sobrepostos à projeção.
 */
export interface ForegroundLayer extends z.infer<typeof ForegroundLayerSchema> {
  title?: string;
  reference?: string;
  secondaryReference?: string;
  content: string[];
  secondaryContent?: string[];
  nextSlideContent?: string[];
  imageUrl?: string;
  slides?: SlideItem[];
  activeLineIndex?: number;
  slideIndex: number;
  totalSlides: number;
}

/**
 * Snapshot imutável completo do estado da tela de projeção.
 */
export interface ScreenState {
  version: number;
  timestamp: number;
  projectedAt?: number | null;
  mode: MasterMode;
  outputControl: OutputControlMask;
  background: BackgroundLayer;
  worshipBackground: BackgroundLayer;
  foreground: ForegroundLayer;
  activeItemId: string | null;
}

export const INITIAL_SCREEN_STATE: ScreenState = {
  version: 1,
  timestamp: Date.now(),
  projectedAt: null,
  mode: 'EMPTY',
  outputControl: {
    blackout: false,
    clearText: false,
    clearBg: false,
    showWallpaper: false,
    freeze: false,
  },
  background: {
    type: 'color',
    source: '#0F172A', // Slate 900
  },
  worshipBackground: {
    type: 'color',
    source: '#0F172A', // Slate 900
  },
  foreground: {
    content: [],
    slideIndex: 0,
    totalSlides: 0,
  },
  activeItemId: null,
};
