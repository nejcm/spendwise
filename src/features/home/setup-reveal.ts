import type { SetupStep } from './helpers';
import { useIsFocused } from 'expo-router/react-navigation';
import * as React from 'react';

// Lets the closing form or budget sheet and its scrim clear the checklist before a tick plays.
const REVEAL_DELAY_MS = 600;
// The tick's 500ms spring plus a 600ms beat on the completed list.
const COMPLETED_HOLD_MS = 1100;
export const COLLAPSE_MS = 250;

type Reveal = { steps: SetupStep[] | null | undefined; leaving: boolean };

/** What the checklist shows next and after how long, or null once it matches `live`. */
export function nextReveal({ steps, leaving }: Reveal, live: Reveal['steps'], hidden: boolean): { delay: number; next: Reveal } | null {
  if (live === undefined || (live === steps && !leaving)) return null;
  if (live) return { delay: steps ? REVEAL_DELAY_MS : 0, next: { steps: live, leaving: false } };
  if (!steps) return null;
  if (leaving) return { delay: COLLAPSE_MS, next: { steps: null, leaving: false } };
  if (hidden) return { delay: 0, next: { steps, leaving: true } };
  if (steps.every((step) => step.done)) return { delay: COMPLETED_HOLD_MS, next: { steps, leaving: true } };
  return { delay: REVEAL_DELAY_MS, next: { steps: steps.map((step) => ({ ...step, done: true })), leaving: false } };
}

/** Holds changes back until the screen is focused, so a step finished on another screen is seen ticking off. */
export function useSetupReveal(live: Reveal['steps'], hidden: boolean): Reveal {
  const isFocused = useIsFocused();
  const [reveal, setReveal] = React.useState<Reveal>({ steps: live, leaving: false });

  React.useEffect(() => {
    const change = isFocused ? nextReveal(reveal, live, hidden) : null;
    if (!change) return;
    const timer = setTimeout(setReveal, change.delay, change.next);
    return () => clearTimeout(timer);
  }, [isFocused, reveal, live, hidden]);

  return reveal;
}
