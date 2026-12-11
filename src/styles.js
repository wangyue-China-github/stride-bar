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

export function buildCss(host = ':host') {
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
