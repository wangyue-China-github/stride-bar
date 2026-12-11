export interface StrideOptions {
  /** Mount the bar inside this element (or selector). Omit for a full-viewport bar. */
  container?: Element | string | null;
  /** Mount point for the host element in viewport mode. Defaults to <body>. */
  parent?: Element | string | null;
  position?: 'top' | 'bottom';
  /** Bar thickness in px (1-24). Default 3. */
  height?: number;
  zIndex?: number;
  /** Distance from the viewport edge in px, viewport mode only. */
  offset?: number;
  /** Width transition duration in ms. */
  speed?: number;
  /** Fade-out duration in ms. */
  fadeSpeed?: number;
  /** Initial progress used by start(). Default 0.08. */
  minimum?: number;
  trickle?: boolean;
  /** Interval between trickle ticks in ms. */
  trickleSpeed?: number;
  /** Time constant of the eased trickle curve in ms. Larger = slower. */
  trickleTau?: number;
  /** Optional random noise per tick, 0-0.05. Default 0. */
  jitter?: number;
  /** Encapsulate styles in a shadow root. Default true. */
  shadow?: boolean;
  /** Inject the global stylesheet in light-DOM mode. Ignored in shadow mode. */
  injectStyles?: boolean;
  /** CSP nonce for injected <style> elements. */
  nonce?: string;
  ariaLabel?: string;
  /** Toggle aria-busy on the container (or <body>) while active. Default false. */
  ariaBusy?: boolean;
  /** CSS custom properties, keys must start with `--stride-`. */
  theme?: Record<string, string | number> | null;
}

export type StrideStatus = 'idle' | 'active' | 'done';
export type StrideEventName = 'start' | 'progress' | 'done' | 'remove';

export interface StrideEventDetail {
  progress: number;
  status: StrideStatus;
}

export declare class Bar {
  constructor(options?: StrideOptions);
  readonly progress: number;
  readonly status: StrideStatus;
  readonly active: boolean;
  readonly el: HTMLElement | null;
  readonly options: StrideOptions;
  start(): this;
  set(value: number): this;
  inc(amount?: number): this;
  done(force?: boolean): this;
  remove(): this;
  destroy(): this;
  configure(options?: StrideOptions): this;
  promise<T>(input: PromiseLike<T> | T): Promise<T>;
  on(name: StrideEventName, handler: (detail: StrideEventDetail) => void): () => void;
  off(name: StrideEventName, handler: (detail: StrideEventDetail) => void): void;
}

export declare function createBar(options?: StrideOptions): Bar;

export interface StrideFacade {
  readonly Bar: typeof Bar;
  create(options?: StrideOptions): Bar;
  configure(options?: StrideOptions): StrideFacade;
  start(): StrideFacade;
  set(value: number): StrideFacade;
  inc(amount?: number): StrideFacade;
  done(force?: boolean): StrideFacade;
  remove(): StrideFacade;
  promise<T>(input: PromiseLike<T> | T): Promise<T>;
  on(name: StrideEventName, handler: (detail: StrideEventDetail) => void): () => void;
  off(name: StrideEventName, handler: (detail: StrideEventDetail) => void): void;
  readonly progress: number;
  readonly status: StrideStatus;
  readonly active: boolean;
  readonly version: string;
}

declare const Stride: StrideFacade;
export default Stride;
export declare const version: string;
