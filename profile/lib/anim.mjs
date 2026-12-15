// Loop animation helpers. Every card's base markup is the finished state;
// keyframes only exist inside @media (prefers-reduced-motion: no-preference)
// and run from hidden -> built -> hold -> clear -> hidden.
import { keyframes, animRule, pct } from './svg.mjs';

export { keyframes, pct };

/** Add one animation class + @keyframes. Class name equals animation name. */
export function animate(ctx, T, name, stops, ease = 'cubic-bezier(.22,.85,.3,1)') {
  ctx.animate(animRule(T, name, name, keyframes(T, name, stops), ease));
  return name;
}

export const HIDDEN = 'opacity:0;transform:scale(.22)';
export const SHOWN = 'opacity:1;transform:scale(1)';
