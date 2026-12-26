import { render, screen } from '@/lib/test-utils';
import { AccountForm } from './account-form';

jest.mock('@/features/accounts/api', () => ({
  useCreateAccount: () => ({ isPending: false }),
  useUpdateAccount: () => ({ isPending: false }),
}));

const account = { name: 'Main', type: 'cash', currency: 'EUR', color: '#333333', description: null, budget: null, opening_balance: null } as const;

it.each([['1', true], ['💳', false], [null, false]])('says why saving is blocked for a stored icon of %s', (icon: string | null, blocked: boolean) => {
  render(<AccountForm accountId="a1" initialData={{ ...account, icon }} />);
  expect(screen.queryByText('That icon isn\'t an emoji. Pick one to save.') !== null).toBe(blocked);
});
