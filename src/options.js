export const DEFAULTS = Object.freeze({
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

export function resolveOptions(input = {}) {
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
