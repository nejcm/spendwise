import { fireEvent, render, screen } from '@/lib/test-utils';
import AccountStep from './index';

const mockSetup = jest.fn();

jest.mock('@/features/accounts/hooks', () => ({
  useSetupFirstAccount: () => ({ mutate: mockSetup, isPending: false }),
}));
jest.mock('@/features/currencies/components/currency-sheet', () => ({ CurrencySheet: () => null }));

const warning = 'That icon isn\'t an emoji. Pick one to save.';
const typeIcon = (icon: string) => fireEvent.changeText(screen.getByLabelText('Account emoji'), icon);
const add = () => fireEvent.press(screen.getByText('Add account'));

beforeEach(() => mockSetup.mockClear());

it('blocks an icon the account editor would reject', () => {
  render(<AccountStep onBack={jest.fn()} onNext={jest.fn()} />);
  typeIcon('1');
  add();
  expect(screen.getByText(warning)).toBeOnTheScreen();
  expect(mockSetup).not.toHaveBeenCalled();
  fireEvent.press(screen.getByText('Skip for now'));
  expect(mockSetup.mock.calls[0][0].data).toBeNull();
});

it.each([['1️⃣', '1️⃣'], [' ', null]])('saves %j as %j', (typed: string, saved: string | null) => {
  render(<AccountStep onBack={jest.fn()} onNext={jest.fn()} />);
  typeIcon('1');
  typeIcon(typed);
  add();
  expect(screen.queryByText(warning)).toBeNull();
  expect(mockSetup.mock.calls[0][0].data.icon).toBe(saved);
});
