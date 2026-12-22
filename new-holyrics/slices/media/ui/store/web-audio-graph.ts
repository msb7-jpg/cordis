/**
 * @module slices/media/ui/store/web-audio-graph
 * @description Encapsula o grafo Web Audio API (3-band EQ, GainNode e AnalyserNode FFT) para o player de áudio.
 */

import type { EqualizerSettings } from '../../contracts/media-contracts';

/** Callbacks de eventos emitidos pelo elemento HTMLAudio interno. */
interface WebAudioGraphCallbacks {
  onTimeUpdate: (currentTime: number) => void;
  onLoadedMetadata: (duration: number) => void;
  onEnded: () => void;
}

function resolveFiniteDuration(rawDuration: number): number {
  return Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 0;
}

/**
 * Gerenciador lazy do grafo de nós Web Audio API com equalização paramétrica de 3 bandas.
 */
export class WebAudioGraph {
  private audioElement: HTMLAudioElement | null = null;
  private audioContext: AudioContext | null = null;
  private lowFilter: BiquadFilterNode | null = null;
  private midFilter: BiquadFilterNode | null = null;
  private highFilter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private analyserNode: AnalyserNode | null = null;
  private loadedTrackUrl: string | null = null;
  private pendingSeekSeconds: number | null = null;

  /**
   * Inicializa o grafo Web Audio uma única vez sob demanda no navegador.
   *
   * @param initialVolume - Volume mestre inicial entre 0 e 1.
   * @param initialEq - Ganhos iniciais do equalizador.
   * @param callbacks - Ouvintes de progresso, metadados e término.
   */
  public ensureInitialized(
    initialVolume: number,
    initialEq: EqualizerSettings,
    callbacks: WebAudioGraphCallbacks,
  ): void {
    if (this.audioContext || typeof window === 'undefined') return;
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const context = new AudioContextClass();
    const audioElement = new Audio();
    audioElement.crossOrigin = 'anonymous';

    const lowFilter = context.createBiquadFilter();
    lowFilter.type = 'lowshelf';
    lowFilter.frequency.value = 120;
    lowFilter.gain.value = initialEq.low;

    const midFilter = context.createBiquadFilter();
    midFilter.type = 'peaking';
    midFilter.frequency.value = 1000;
    midFilter.Q.value = 1.0;
    midFilter.gain.value = initialEq.mid;

    const highFilter = context.createBiquadFilter();
    highFilter.type = 'highshelf';
    highFilter.frequency.value = 6000;
    highFilter.gain.value = initialEq.high;

    const masterGain = context.createGain();
    masterGain.gain.value = initialVolume;

    const analyser = context.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.8;

    const source = context.createMediaElementSource(audioElement);
    source.connect(lowFilter);
    lowFilter.connect(midFilter);
    midFilter.connect(highFilter);
    highFilter.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(context.destination);

    this.audioContext = context;
    this.audioElement = audioElement;
    this.lowFilter = lowFilter;
    this.midFilter = midFilter;
    this.highFilter = highFilter;
    this.masterGain = masterGain;
    this.analyserNode = analyser;

    const emitDuration = () => {
      const duration = resolveFiniteDuration(audioElement.duration);
      if (duration > 0) callbacks.onLoadedMetadata(duration);
      this.flushPendingSeek(audioElement);
    };

    audioElement.addEventListener('timeupdate', () => callbacks.onTimeUpdate(audioElement.currentTime));
    audioElement.addEventListener('loadedmetadata', emitDuration);
    audioElement.addEventListener('durationchange', emitDuration);
    audioElement.addEventListener('canplay', emitDuration);
    audioElement.addEventListener('ended', () => callbacks.onEnded());
  }

  /**
   * Retoma o AudioContext caso esteja suspenso pela política de autoplay.
   *
   * @returns Promise resolvida após tentativa de retomada.
   */
  public async resumeContext(): Promise<void> {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  /**
   * Carrega a URL da faixa no elemento HTMLAudio se ainda não estiver carregada ou se forçada.
   *
   * @param url - URL do stream de áudio.
   * @param forceReload - Quando verdadeiro, recarrega mesmo sendo a mesma URL.
   * @returns Elemento HTMLAudio pronto ou null em ambiente sem DOM.
   */
  public loadSource(url: string, forceReload = false): HTMLAudioElement | null {
    if (!this.audioElement) return null;
    if (forceReload || this.loadedTrackUrl !== url) {
      this.loadedTrackUrl = url;
      this.pendingSeekSeconds = null;
      this.audioElement.src = url;
      this.audioElement.load();
    }
    return this.audioElement;
  }

  /**
   * Pausa a reprodução do elemento HTMLAudio se inicializado.
   */
  public pause(): void {
    this.audioElement?.pause();
  }

  /**
   * Reposiciona o tempo atual do áudio em segundos.
   *
   * @param seconds - Posição alvo em segundos.
   */
  public seek(seconds: number): void {
    const safeSeconds = Math.max(0, seconds);
    if (!this.audioElement) return;
    if (this.audioElement.readyState <= 0) {
      this.pendingSeekSeconds = safeSeconds;
      return;
    }
    const validDuration = resolveFiniteDuration(this.audioElement.duration);
    this.audioElement.currentTime = validDuration > 0 ? Math.min(safeSeconds, validDuration) : safeSeconds;
    this.pendingSeekSeconds = null;
  }

  private flushPendingSeek(audioElement: HTMLAudioElement): void {
    if (this.pendingSeekSeconds === null || audioElement.readyState <= 0) return;
    const validDuration = resolveFiniteDuration(audioElement.duration);
    const target = validDuration > 0 ? Math.min(this.pendingSeekSeconds, validDuration) : this.pendingSeekSeconds;
    audioElement.currentTime = target;
    this.pendingSeekSeconds = null;
  }

  /**
   * Reinicia a faixa atual do início e dispara reprodução.
   */
  public restartCurrent(): void {
    if (!this.audioElement) return;
    this.audioElement.currentTime = 0;
    void this.audioElement.play().catch(() => {});
  }

  /**
   * Ajusta o ganho mestre com rampa linear suave de 50ms.
   *
   * @param clampedLevel - Volume entre 0 e 1.
   */
  public setVolume(clampedLevel: number): void {
    if (this.masterGain && this.audioContext) {
      const now = this.audioContext.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(clampedLevel, now + 0.05);
    }
  }

  /**
   * Aplica ganhos em decibéis nos três filtros Biquad do equalizador.
   *
   * @param settings - Ganhos validados para graves, médios e agudos.
   */
  public applyEqualizer(settings: EqualizerSettings): void {
    if (this.lowFilter) this.lowFilter.gain.value = settings.low;
    if (this.midFilter) this.midFilter.gain.value = settings.mid;
    if (this.highFilter) this.highFilter.gain.value = settings.high;
  }

  /**
   * Preenche o buffer fornecido com dados de frequência FFT.
   *
   * @param outputArray - Array Uint8Array de saída.
   * @param isPlaying - Indica se há reprodução ativa.
   */
  public getFrequencyData(outputArray: Uint8Array<ArrayBuffer>, isPlaying: boolean): void {
    if (this.analyserNode && isPlaying) {
      this.analyserNode.getByteFrequencyData(outputArray);
    } else {
      outputArray.fill(0);
    }
  }
}
