import { Easing, FadeIn, FadeInDown, FadeOut, FadeOutDown, LinearTransition, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

export const easeOut = Easing.bezier(0.23, 1, 0.32, 1);

const easeOutCurve = Easing.bezierFn(0.23, 1, 0.32, 1);
/** `easeOut` for `withTiming`: a first frame stamped before the start gives a negative `t`, which would move backwards. */
export function easeOutTiming(t: number) {
  'worklet';
  return easeOutCurve(Math.max(0, t));
}

export const itemEntering = FadeIn.duration(150);
export const itemExiting = FadeOut.duration(150);
export const itemLayout = LinearTransition.duration(200).easing(easeOut);

const RISE = { entering: FadeInDown.duration(220).easing(easeOut), exiting: FadeOutDown.duration(180) };
// Presets skip straight to the end under reduced motion; a plain fade is safe to keep.
const RISE_REDUCED = {
  entering: FadeIn.duration(150).reduceMotion(ReduceMotion.Never),
  exiting: FadeOut.duration(150).reduceMotion(ReduceMotion.Never),
};

/** Slides a surface up from the bottom edge and back; only fades under reduced motion. */
export function useRiseMotion() {
  return useReducedMotion() ? RISE_REDUCED : RISE;
}
