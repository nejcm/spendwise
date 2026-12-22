import { easeOutTiming } from './motion';

it('never runs backwards when the first frame predates the start', () => {
  expect(easeOutTiming(-0.1)).toBe(0);
  expect(easeOutTiming(0.5)).toBeGreaterThan(0);
});
