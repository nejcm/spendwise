import { render, screen } from '@/lib/test-utils';
import { CategoryForm } from './category-form';

jest.mock('./hooks', () => ({
  useCategories: () => ({ data: [] }),
  useCreateCategory: () => ({ isPending: false }),
  useUpdateCategory: () => ({ isPending: false }),
}));

const category = { id: 'c1', name: 'Food', color: '#333333', kind: 'income', budget: null } as const;

it.each([['1', true], ['🍕', false], [null, false]])('says why saving is blocked for a stored icon of %s', (icon: string | null, blocked: boolean) => {
  render(<CategoryForm initialValues={{ ...category, icon }} />);
  expect(screen.queryByText('That icon isn\'t an emoji. Pick one to save.') !== null).toBe(blocked);
});
