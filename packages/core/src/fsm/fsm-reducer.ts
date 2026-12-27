import type { ActionCommand } from './commands';
import type { ForegroundLayer, ScreenState } from './screen-state';

/**
 * Resolve os campos derivados de um slide específico quando o array `slides` está presente.
 *
 * @param foreground - Camada foreground atual.
 * @param targetIndex - Índice do slide alvo.
 * @returns Nova camada foreground sincronizada com o slide alvo e preview do próximo slide.
 */
function resolveForegroundSlide(foreground: ForegroundLayer, targetIndex: number): ForegroundLayer {
  const slides = foreground.slides;
  const currentSlide = slides?.[targetIndex];
  if (!slides || slides.length === 0 || !currentSlide) {
    return {
      ...foreground,
      slideIndex: targetIndex,
    };
  }

  const nextSlide = slides[targetIndex + 1];

  return {
    ...foreground,
    slideIndex: targetIndex,
    content: currentSlide.content,
    secondaryContent: currentSlide.secondaryContent,
    reference: currentSlide.reference ?? foreground.reference,
    secondaryReference: currentSlide.secondaryReference ?? foreground.secondaryReference,
    imageUrl: currentSlide.imageUrl,
    nextSlideContent: nextSlide ? nextSlide.content : undefined,
  };
}

/**
 * Aplica navegação de slide quando o índice alvo muda efetivamente.
 *
 * @param state - Estado atual da tela.
 * @param targetIndex - Índice de slide desejado após clamp.
 * @param version - Próxima versão monotônica do estado.
 * @param timestamp - Carimbo de tempo da transição.
 * @returns Novo estado com o slide resolvido ou o estado original sem alterações.
 */
function applySlideTransition(
  state: ScreenState,
  targetIndex: number,
  version: number,
  timestamp: number,
): ScreenState {
  if (targetIndex === state.foreground.slideIndex) {
    return state;
  }

  return {
    ...state,
    version,
    timestamp,
    foreground: resolveForegroundSlide(state.foreground, targetIndex),
  };
}

/**
 * Processa apresentação de um novo item litúrgico ou mídia em tela cheia.
 *
 * @param state - Estado atual da tela.
 * @param action - Comando `PRESENT_ITEM` com camada de foreground e background opcional.
 * @param version - Próxima versão monotônica do estado.
 * @param timestamp - Carimbo de tempo da transição.
 * @returns Novo estado projetando o item solicitado.
 */
function applyPresentItem(
  state: ScreenState,
  action: Extract<ActionCommand, { type: 'PRESENT_ITEM' }>,
  version: number,
  timestamp: number,
): ScreenState {
  const outputControl = {
    ...state.outputControl,
    blackout: false,
    clearText: false,
    showWallpaper: false,
  };

  if (action.mode === 'MEDIA') {
    return {
      ...state,
      version,
      timestamp,
      projectedAt: timestamp,
      mode: 'MEDIA',
      activeItemId: action.itemId,
      foreground: {
        title: action.foreground.title,
        content: [],
        slides: [],
        slideIndex: 0,
        totalSlides: 0,
      },
      background: action.background ?? state.background,
      outputControl,
    };
  }

  const maxIndex = Math.max(0, action.foreground.totalSlides - 1);
  const rawIndex = action.foreground.slideIndex;
  const clampedIndex = Number.isFinite(rawIndex) ? Math.max(0, Math.min(Math.trunc(rawIndex), maxIndex)) : 0;

  return {
    ...state,
    version,
    timestamp,
    projectedAt: timestamp,
    mode: action.mode,
    activeItemId: action.itemId,
    foreground: resolveForegroundSlide(action.foreground, clampedIndex),
    background: action.background ?? state.worshipBackground,
    outputControl,
  };
}

/**
 * Reducer puro da Máquina de Estados Finita (FSM).
 * Determinístico, imutável e sem efeitos colaterais.
 *
 * @param state - Estado atual completo da tela (camadas, modo e controles de saída).
 * @param action - Comando de ação despachado pelo operador, teclado ou rede.
 * @returns Novo estado imutável da tela após a aplicação do comando.
 */
export function fsmReducer(state: ScreenState, action: ActionCommand): ScreenState {
  const timestamp = Date.now();
  const version = state.version + 1;
  const maxSlideIndex = Math.max(0, state.foreground.totalSlides - 1);

  switch (action.type) {
    case 'NAV_NEXT':
      return state.foreground.totalSlides <= 0
        ? state
        : applySlideTransition(state, Math.min(state.foreground.slideIndex + 1, maxSlideIndex), version, timestamp);

    case 'NAV_PREV':
      return state.foreground.totalSlides <= 0
        ? state
        : applySlideTransition(state, Math.max(state.foreground.slideIndex - 1, 0), version, timestamp);

    case 'NAV_GOTO': {
      if (!Number.isFinite(action.slideIndex)) return state;
      const targetIndex = Math.max(0, Math.min(Math.trunc(action.slideIndex), maxSlideIndex));
      return applySlideTransition(state, targetIndex, version, timestamp);
    }

    case 'TOGGLE_OUTPUT_CONTROL':
      return {
        ...state,
        version,
        timestamp,
        outputControl: {
          ...state.outputControl,
          [action.target]: !state.outputControl[action.target],
        },
      };

    case 'SET_OUTPUT_CONTROL':
      return {
        ...state,
        version,
        timestamp,
        outputControl: {
          ...state.outputControl,
          ...action.mask,
        },
      };

    case 'CLEAR_OUTPUT_CONTROL':
      return {
        ...state,
        version,
        timestamp,
        outputControl: {
          blackout: false,
          clearText: false,
          clearBg: false,
          showWallpaper: false,
          freeze: false,
        },
      };

    case 'PRESENT_ITEM':
      return applyPresentItem(state, action, version, timestamp);

    case 'SET_BACKGROUND':
      return {
        ...state,
        version,
        timestamp,
        background: action.background,
        worshipBackground: action.background,
      };

    case 'CLEAR_SCREEN':
      return {
        ...state,
        version,
        timestamp,
        projectedAt: null,
        mode: 'EMPTY',
        activeItemId: null,
        background: state.mode === 'MEDIA' ? state.worshipBackground : state.background,
        foreground: {
          content: [],
          slideIndex: 0,
          totalSlides: 0,
        },
      };

    default:
      return state;
  }
}
