import { act, renderHook } from '@testing-library/react-native';
import { useDebouncedValue } from './use-debounced-value';

describe('useDebouncedValue', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('returns the first value at once and later values only after they settle', () => {
    const { result, rerender } = renderHook(({ value }: { value: string }) => useDebouncedValue(value, 500), { initialProps: { value: '' } });
    expect(result.current).toBe('');

    rerender({ value: 'c' });
    act(() => jest.advanceTimersByTime(499));
    rerender({ value: 'co' });
    act(() => jest.advanceTimersByTime(499));
    expect(result.current).toBe('');

    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe('co');
  });
});
