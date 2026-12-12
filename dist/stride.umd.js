/*! stride-bar v0.1.0 | MIT | zero dependencies */
(function (global, factory) {
  if (typeof exports === 'object' && typeof module !== 'undefined') module.exports = factory();
  else if (typeof define === 'function' && define.amd) define(factory);
  else {
    global = typeof globalThis !== 'undefined' ? globalThis : global || self;
    global.Stride = factory();
  }
})(this, function () {
  'use strict';

const TRICKLE_CEILING = 0.994;

function clamp01(value) {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

function nextTrickle(progress, elapsed, tau = 4200, jitter = 0, random = Math.random) {
  const current = clamp01(progress);
  const dt = Math.max(0, elapsed);
  const eased = TRICKLE_CEILING - (TRICKLE_CEILING - current) * Math.exp(-dt / tau);
  const noise = jitter > 0 ? (random() - 0.5) * jitter : 0;
  return clamp01(Math.min(TRICKLE_CEILING, Math.max(current, eased + noise)));
}

function incAmount(progress) {
  const current = clamp01(progress);
  const step = (TRICKLE_CEILING - current) * 0.12;
  return Math.min(TRICKLE_CEILING - current, Math.max(0.005, step));
}


const DEFAULTS = Object.freeze({
  container: null,
  parent: null,
  position: 'top',
  height: 3,
  zIndex: 9999,
  offset: 0,
  speed: 280,
  fadeSpeed: 180,
  minimum: 0.08,
  trickle: true,
  trickleSpeed: 240,
  trickleTau: 4200,
  jitter: 0,
  shadow: true,
  injectStyles: true,
  nonce: '',
  ariaLabel: 'Loading',
  ariaBusy: false,
  theme: null,
});

function num(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizeTheme(theme) {
  if (!theme || typeof theme !== 'object') return null;
  const out = {};
  for (const [key, value] of Object.entries(theme)) {
    if (key.startsWith('--stride-') && (typeof value === 'string' || typeof value === 'number')) {
      out[key] = String(value);
    }
  }
  return Object.keys(out).length > 0 ? out : null;
}

function resolveOptions(input = {}) {
  const options = { ...DEFAULTS, ...input };
  options.height = clamp(num(options.height, DEFAULTS.height), 1, 24);
  options.zIndex = Math.round(num(options.zIndex, DEFAULTS.zIndex));
  options.offset = Math.max(0, num(options.offset, DEFAULTS.offset));
  options.speed = Math.max(0, num(options.speed, DEFAULTS.speed));
  options.fadeSpeed = Math.max(0, num(options.fadeSpeed, DEFAULTS.fadeSpeed));
  options.minimum = clamp(num(options.minimum, DEFAULTS.minimum), 0.01, 0.99);
  options.trickleSpeed = Math.max(50, num(options.trickleSpeed, DEFAULTS.trickleSpeed));
  options.trickleTau = Math.max(400, num(options.trickleTau, DEFAULTS.trickleTau));
  options.jitter = clamp(num(options.jitter, DEFAULTS.jitter), 0, 0.05);
  options.position = options.position === 'bottom' ? 'bottom' : 'top';
  options.shadow = options.shadow !== false;
  options.injectStyles = options.injectStyles !== false;
  options.trickle = options.trickle !== false;
  options.ariaBusy = options.ariaBusy === true;
  options.ariaLabel = typeof options.ariaLabel === 'string' && options.ariaLabel.trim()
    ? options.ariaLabel
    : DEFAULTS.ariaLabel;
  options.nonce = typeof options.nonce === 'string' ? options.nonce : '';
  options.theme = normalizeTheme(options.theme);
  return options;
}


const TEMPLATE = String.raw`
{{base}} {
  all: initial;
  position: fixed;
  top: var(--stride-offset, 0px);
  left: 0;
  right: 0;
  height: var(--stride-height, 3px);
  z-index: var(--stride-z, 9999);
  pointer-events: none;
  box-sizing: border-box;
}
{{container}} {
  position: absolute;
}
{{bottom}} {
  top: auto;
  bottom: var(--stride-offset, 0px);
}
.stride-viewport {
  position: absolute;
  inset: 0;
  opacity: 1;
  transition: opacity var(--stride-fade, 180ms) ease;
}
{{fading}} .stride-viewport {
  opacity: 0;
}
.stride-bar {
  position: absolute;
  inset: 0;
  width: 0%;
  border-radius: 999px;
  background: var(--stride-gradient, linear-gradient(90deg, #2f6bff 0%, #4c9bff 46%, #7cc4ff 76%, #b7e3ff 100%));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4), inset 0 -1px 0 rgba(0, 0, 0, 0.22);
  transition: width var(--stride-speed, 280ms) cubic-bezier(0.22, 0.61, 0.36, 1);
}
.stride-head {
  position: absolute;
  top: 50%;
  right: 0;
  width: calc(var(--stride-height, 3px) * 26);
  height: calc(var(--stride-height, 3px) * 7);
  transform: translate(50%, -50%);
  background: radial-gradient(closest-side, var(--stride-glow-color, rgba(124, 196, 255, 0.5)), transparent);
  opacity: 1;
  transition: opacity 140ms ease;
}
.stride-head::after {
  content: "";
  position: absolute;
  top: 50%;
  left: 50%;
  width: calc(var(--stride-height, 3px) * 2.4);
  height: calc(var(--stride-height, 3px) * 2.4);
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: var(--stride-head-color, #f2f9ff);
  box-shadow: 0 0 calc(var(--stride-height, 3px) * 6) calc(var(--stride-height, 3px) * 0.9) var(--stride-glow-color, rgba(124, 196, 255, 0.45));
}
{{done}} .stride-head,
{{empty}} .stride-head {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .stride-viewport,
  .stride-bar,
  .stride-head {
    transition-duration: 0ms;
  }
}
`;

function buildCss(host = ':host') {
  const shadow = host === ':host';
  const attr = (selector) => (shadow ? `:host(${selector})` : `${host}${selector}`);
  return TEMPLATE
    .replaceAll('{{base}}', host)
    .replaceAll('{{container}}', attr('[data-mode="container"]'))
    .replaceAll('{{bottom}}', attr('[data-position="bottom"]'))
    .replaceAll('{{fading}}', attr('[data-state="fading"]'))
    .replaceAll('{{done}}', attr('[data-state="done"]'))
    .replaceAll('{{empty}}', attr('[data-empty]'));
}






const VERSION = '0.1.0';
const busyState = new WeakMap();

function hasDOM() {
  return typeof document !== 'undefined' && typeof document.createElement === 'function';
}

function timestamp() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function resolveEl(value) {
  if (!value) return null;
  if (typeof value === 'string') {
    try {
      return document.querySelector(value);
    } catch {
      return null;
    }
  }
  return typeof value === 'object' && value.nodeType === 1 ? value : null;
}

function ensureGlobalStyles(nonce) {
  if (!hasDOM() || document.getElementById('stride-styles')) return;
  const style = document.createElement('style');
  style.id = 'stride-styles';
  if (nonce) style.setAttribute('nonce', nonce);
  style.textContent = buildCss('.stride-root');
  (document.head || document.documentElement).appendChild(style);
}

function acquireBusy(target) {
  const state = busyState.get(target) || {
    count: 0,
    previous: target.getAttribute('aria-busy'),
  };
  state.count += 1;
  busyState.set(target, state);
  target.setAttribute('aria-busy', 'true');
}

function releaseBusy(target) {
  const state = busyState.get(target);
  if (!state) return;
  state.count -= 1;
  if (state.count > 0) return;
  if (state.previous == null) target.removeAttribute('aria-busy');
  else target.setAttribute('aria-busy', state.previous);
  busyState.delete(target);
}

class Bar {
  #options;
  #status = 'idle';
  #progress = 0;
  #host = null;
  #bar = null;
  #themeKeys = [];
  #listeners = new Map();
  #timer = 0;
  #removeTimer = 0;
  #fadeTimer = 0;
  #lastTick = 0;
  #busyTarget = null;
  #destroyed = false;

  constructor(options = {}) {
    this.#options = resolveOptions(options);
  }

  get progress() {
    return this.#progress;
  }

  get status() {
    return this.#status;
  }

  get active() {
    return this.#status === 'active';
  }

  get el() {
    return this.#host;
  }

  get options() {
    return { ...this.#options };
  }

  start() {
    if (this.#destroyed || this.#status === 'active') return this;
    this.#activate();
    this.#applyProgress(this.#options.minimum);
    return this;
  }

  set(value) {
    if (this.#destroyed) return this;
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return this;
    const progress = clamp01(parsed);
    if (progress >= 1) return this.done(true);
    this.#activate();
    this.#applyProgress(progress);
    return this;
  }

  inc(amount) {
    if (this.#destroyed) return this;
    this.#activate();
    let step;
    if (amount == null) {
      step = incAmount(this.#progress);
    } else {
      const parsed = Number(amount);
      step = Number.isFinite(parsed) ? clamp01(parsed) : incAmount(this.#progress);
    }
    this.#applyProgress(Math.min(0.994, this.#progress + step));
    return this;
  }

  done(force = false) {
    if (this.#destroyed) return this;
    if (this.#status !== 'active') {
      if (!force) return this;
      this.#activate();
    }
    this.#clearTimers();
    this.#progress = 1;
    this.#render();
    this.#status = 'done';
    if (this.#host) this.#host.setAttribute('data-state', 'done');
    this.#releaseAriaBusy();
    this.#emit('progress');
    this.#emit('done');
    if (this.#host) this.#scheduleRemoval();
    return this;
  }

  remove() {
    if (this.#destroyed) return this;
    this.#detach(true);
    return this;
  }

  destroy() {
    if (this.#destroyed) return this;
    this.#detach(true);
    this.#destroyed = true;
    this.#listeners.clear();
    return this;
  }

  configure(patch = {}) {
    if (this.#destroyed) return this;
    this.#options = resolveOptions({ ...this.#options, ...(patch || {}) });
    if (this.#host) {
      this.#host.setAttribute('data-position', this.#options.position);
      if (this.#bar) this.#bar.setAttribute('aria-label', this.#options.ariaLabel);
      this.#applyVars();
    }
    return this;
  }

  promise(input) {
    this.start();
    return Promise.resolve(input).then(
      (value) => {
        this.done();
        return value;
      },
      (error) => {
        this.done();
        throw error;
      }
    );
  }

  on(type, handler) {
    if (typeof handler !== 'function') return () => {};
    if (!this.#listeners.has(type)) this.#listeners.set(type, new Set());
    this.#listeners.get(type).add(handler);
    return () => this.off(type, handler);
  }

  off(type, handler) {
    const set = this.#listeners.get(type);
    if (set) set.delete(handler);
  }

  #activate() {
    if (this.#destroyed) return false;
    if (this.#status === 'active') return true;
    if (this.#status === 'done' && this.#host) this.#detach(false);
    const mounted = this.#mount();
    this.#clearTimers();
    this.#status = 'active';
    this.#progress = 0;
    if (mounted) {
      this.#host.setAttribute('data-state', 'active');
      this.#render();
      this.#lastTick = timestamp();
      if (this.#options.ariaBusy) {
        this.#busyTarget = resolveEl(this.#options.container) || document.body || document.documentElement;
        if (this.#busyTarget) acquireBusy(this.#busyTarget);
      }
      this.#scheduleTrickle();
    }
    this.#emit('start');
    return mounted;
  }

  #mount() {
    if (!hasDOM() || this.#destroyed) return false;
    if (this.#host) return true;
    const options = this.#options;
    const container = resolveEl(options.container);
    if (options.container && !container) {
      console.warn('[stride] container not found; falling back to the viewport');
    }
    const host = document.createElement('div');
    const shadow = options.shadow && typeof host.attachShadow === 'function';
    const root = shadow ? host.attachShadow({ mode: 'open' }) : host;
    host.className = 'stride-root';
    host.setAttribute('data-state', 'idle');
    host.setAttribute('data-position', options.position);
    host.setAttribute('data-mode', container ? 'container' : 'fixed');
    host.setAttribute('data-empty', '');
    if (shadow) {
      const style = document.createElement('style');
      if (options.nonce) style.setAttribute('nonce', options.nonce);
      style.textContent = buildCss(':host');
      root.appendChild(style);
    } else if (options.injectStyles) {
      ensureGlobalStyles(options.nonce);
    }
    const viewport = document.createElement('div');
    viewport.className = 'stride-viewport';
    const bar = document.createElement('div');
    bar.className = 'stride-bar';
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    bar.setAttribute('aria-valuenow', '0');
    bar.setAttribute('aria-label', options.ariaLabel);
    const head = document.createElement('div');
    head.className = 'stride-head';
    head.setAttribute('aria-hidden', 'true');
    bar.appendChild(head);
    viewport.appendChild(bar);
    root.appendChild(viewport);
    if (container && typeof getComputedStyle === 'function') {
      if (getComputedStyle(container).position === 'static') {
        container.style.position = 'relative';
      }
    }
    const parent = container || resolveEl(options.parent) || document.body || document.documentElement;
    parent.appendChild(host);
    this.#host = host;
    this.#bar = bar;
    this.#applyVars();
    return true;
  }

  #applyVars() {
    if (!this.#host) return;
    const options = this.#options;
    const style = this.#host.style;
    style.setProperty('--stride-height', `${options.height}px`);
    style.setProperty('--stride-z', String(options.zIndex));
    style.setProperty('--stride-offset', `${options.offset}px`);
    style.setProperty('--stride-speed', `${options.speed}ms`);
    style.setProperty('--stride-fade', `${options.fadeSpeed}ms`);
    const nextKeys = options.theme ? Object.keys(options.theme) : [];
    for (const key of this.#themeKeys) {
      if (!nextKeys.includes(key)) style.removeProperty(key);
    }
    if (options.theme) {
      for (const [key, value] of Object.entries(options.theme)) {
        style.setProperty(key, value);
      }
    }
    this.#themeKeys = nextKeys;
  }

  #render() {
    if (!this.#bar) return;
    const percent = this.#progress * 100;
    this.#bar.style.width = `${percent}%`;
    this.#bar.setAttribute('aria-valuenow', String(Math.round(percent)));
    if (this.#host) {
      if (this.#progress <= 0) this.#host.setAttribute('data-empty', '');
      else this.#host.removeAttribute('data-empty');
    }
  }

  #applyProgress(value) {
    this.#progress = clamp01(value);
    this.#render();
    this.#emit('progress');
  }

  #scheduleTrickle() {
    if (!this.#options.trickle || !this.#host) return;
    this.#timer = setTimeout(this.#trickle, this.#options.trickleSpeed);
  }

  #trickle = () => {
    this.#timer = 0;
    if (this.#status !== 'active' || !this.#host || this.#destroyed) return;
    const time = timestamp();
    const elapsed = Math.max(0, time - this.#lastTick);
    this.#lastTick = time;
    this.#applyProgress(nextTrickle(
      this.#progress,
      elapsed,
      this.#options.trickleTau,
      this.#options.jitter
    ));
    this.#scheduleTrickle();
  };

  #scheduleRemoval() {
    this.#removeTimer = setTimeout(() => {
      this.#removeTimer = 0;
      if (!this.#host || this.#destroyed) return;
      this.#host.setAttribute('data-state', 'fading');
      if (this.#options.fadeSpeed <= 0) {
        this.#detach(true);
        return;
      }
      this.#fadeTimer = setTimeout(() => {
        this.#fadeTimer = 0;
        this.#detach(true);
      }, this.#options.fadeSpeed);
    }, this.#options.speed);
  }

  #clearTimers() {
    if (this.#timer) clearTimeout(this.#timer);
    if (this.#removeTimer) clearTimeout(this.#removeTimer);
    if (this.#fadeTimer) clearTimeout(this.#fadeTimer);
    this.#timer = 0;
    this.#removeTimer = 0;
    this.#fadeTimer = 0;
  }

  #releaseAriaBusy() {
    if (!this.#busyTarget) return;
    releaseBusy(this.#busyTarget);
    this.#busyTarget = null;
  }

  #detach(emitRemove) {
    this.#clearTimers();
    this.#releaseAriaBusy();
    const host = this.#host;
    this.#progress = 0;
    this.#status = 'idle';
    if (emitRemove) this.#emit('remove');
    if (host) host.remove();
    this.#host = null;
    this.#bar = null;
    this.#themeKeys = [];
  }

  #emit(type) {
    const detail = { progress: this.#progress, status: this.#status };
    const set = this.#listeners.get(type);
    if (set) {
      for (const handler of [...set]) {
        try {
          handler(detail);
        } catch (error) {
          console.error('[stride] listener error', error);
        }
      }
    }
    if (this.#host && typeof CustomEvent === 'function') {
      this.#host.dispatchEvent(new CustomEvent(`stride:${type}`, { detail }));
    }
  }
}

function createBar(options = {}) {
  return new Bar(options);
}

const defaultState = { options: {}, bar: null };

function defaultBar() {
  if (!defaultState.bar) defaultState.bar = new Bar(defaultState.options);
  return defaultState.bar;
}

const Stride = {
  create: createBar,
  Bar,
  version: VERSION,
  configure(options = {}) {
    defaultState.options = { ...defaultState.options, ...options };
    if (defaultState.bar) defaultState.bar.configure(options);
    return Stride;
  },
  start() {
    defaultBar().start();
    return Stride;
  },
  set(value) {
    defaultBar().set(value);
    return Stride;
  },
  inc(amount) {
    defaultBar().inc(amount);
    return Stride;
  },
  done(force) {
    defaultBar().done(force);
    return Stride;
  },
  remove() {
    if (defaultState.bar) defaultState.bar.remove();
    return Stride;
  },
  promise(input) {
    return defaultBar().promise(input);
  },
  on(type, handler) {
    return defaultBar().on(type, handler);
  },
  off(type, handler) {
    if (defaultState.bar) defaultState.bar.off(type, handler);
  },
  get progress() {
    return defaultState.bar ? defaultState.bar.progress : 0;
  },
  get status() {
    return defaultState.bar ? defaultState.bar.status : 'idle';
  },
  get active() {
    return defaultState.bar ? defaultState.bar.active : false;
  },
};

// The UMD build returns this object from `require()`, so mirror the ESM named
// exports on it to keep both entry points consistent with the .d.ts.
Stride.createBar = createBar;
Stride.default = Stride;

const version = VERSION;



  return Stride;
});
