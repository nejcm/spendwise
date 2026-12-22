import { useCategories } from '@/features/categories/api';
import { useGlobalBudget } from '@/features/stats/hooks';
import { clearAppStore, hideSetupChecklist, updateProfile } from '@/lib/store/store';
import { renderHook } from '@/lib/test-utils';
import { useSetupSteps } from './hooks';

jest.mock('@/features/categories/api', () => ({ useCategories: jest.fn() }));
jest.mock('@/features/stats/hooks', () => ({ useGlobalBudget: jest.fn() }));

const steps = () => renderHook(() => useSetupSteps({ accountCount: 2, hasTransactions: true })).result.current;

beforeEach(() => {
  clearAppStore();
  updateProfile({ name: 'Ada' });
  jest.mocked(useGlobalBudget).mockReturnValue({ data: null } as any);
  jest.mocked(useCategories).mockReturnValue({ data: [] } as any);
});

it('is null once a category budget completes the last step', () => {
  expect(steps()).not.toBeNull();
  jest.mocked(useCategories).mockReturnValue({ data: [{ budget: 5000 }] } as any);
  expect(steps()).toBeNull();
});

it('is null when the user hid the checklist', () => {
  hideSetupChecklist();
  expect(steps()).toBeNull();
});

it('is undefined while the budget or categories load', () => {
  jest.mocked(useCategories).mockReturnValue({ isPending: true } as any);
  expect(steps()).toBeUndefined();
});
