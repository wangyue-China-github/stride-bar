export const TRICKLE_CEILING = 0.994;

export function clamp01(value) {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

export function nextTrickle(progress, elapsed, tau = 4200, jitter = 0, random = Math.random) {
  const current = clamp01(progress);
  const dt = Math.max(0, elapsed);
  const eased = TRICKLE_CEILING - (TRICKLE_CEILING - current) * Math.exp(-dt / tau);
  const noise = jitter > 0 ? (random() - 0.5) * jitter : 0;
  return clamp01(Math.min(TRICKLE_CEILING, Math.max(current, eased + noise)));
}

export function incAmount(progress) {
  const current = clamp01(progress);
  const step = (TRICKLE_CEILING - current) * 0.12;
  return Math.min(TRICKLE_CEILING - current, Math.max(0.005, step));
}
