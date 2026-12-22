import { getSetupSteps } from './helpers';
import { nextReveal } from './setup-reveal';

const three = getSetupSteps({ profileName: 'Ada', hasTransactions: true, hasBudget: false, accountCount: 2 });
const all = three.map((step) => ({ ...step, done: true }));

it('waits for loaded data and stays put when nothing changed', () => {
  expect(nextReveal({ steps: undefined, leaving: false }, undefined, false)).toBeNull();
  expect(nextReveal({ steps: three, leaving: false }, three, false)).toBeNull();
});

it('does not celebrate a checklist that was already complete on load', () => {
  expect(nextReveal({ steps: undefined, leaving: false }, null, false)).toBeNull();
});

it('ticks the last step, holds, then leaves', () => {
  const ticked = nextReveal({ steps: three, leaving: false }, null, false)!;
  expect(ticked.next).toEqual({ steps: all, leaving: false });
  const leaving = nextReveal(ticked.next, null, false)!;
  expect(leaving.delay).toBeGreaterThan(ticked.delay);
  expect(leaving.next).toEqual({ steps: all, leaving: true });
  const gone = nextReveal(leaving.next, null, false)!;
  expect(gone.next).toEqual({ steps: null, leaving: false });
  expect(nextReveal(gone.next, null, false)).toBeNull();
});

it('leaves at once without ticking when hidden', () => {
  expect(nextReveal({ steps: three, leaving: false }, null, true)).toEqual({ delay: 0, next: { steps: three, leaving: true } });
});

it('returns when a step is undone', () => {
  expect(nextReveal({ steps: null, leaving: false }, three, false)).toEqual({ delay: 0, next: { steps: three, leaving: false } });
});
