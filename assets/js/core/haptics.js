/** Tiny haptic feedback. Android Chrome only; iOS and desktop quietly ignore it. */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function haptic(ms = 6) {
  if (reduceMotion.matches || !('vibrate' in navigator)) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try {
    navigator.vibrate(ms);
  } catch {
    /* some browsers throw outside a user gesture */
  }
}

/** A light tick whenever a .dp-btn is pressed by touch. */
export function bindButtonHaptics(root = document) {
  root.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'touch') return;
      const btn = e.target instanceof Element ? e.target.closest('.dp-btn') : null;
      if (btn && !btn.disabled) haptic(6);
    },
    { passive: true },
  );
}
