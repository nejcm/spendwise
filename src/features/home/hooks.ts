import { useMemo } from 'react';
import { useCategories } from '@/features/categories/api';
import { useGlobalBudget } from '@/features/stats/hooks';
import { useAppStore } from '@/lib/store/store';
import { getSetupSteps } from './helpers';

/** The setup checklist's steps, null when the checklist is not shown, undefined until the data has loaded. */
export function useSetupSteps({ accountCount, hasTransactions }: { accountCount: number; hasTransactions: boolean }) {
  const profileName = useAppStore.use.profile().name;
  const hidden = useAppStore((state) => !!state.setupChecklistHidden);
  const { data: globalBudget, isPending: budgetPending } = useGlobalBudget();
  const { data: categories = [], isPending: categoriesPending } = useCategories();
  const hasBudget = !!globalBudget?.amountCents || categories.some((category) => (category.budget ?? 0) > 0);
  const steps = useMemo(() => getSetupSteps({ profileName, hasTransactions, hasBudget, accountCount }), [profileName, hasTransactions, hasBudget, accountCount]);
  if (budgetPending || categoriesPending) return undefined;
  return steps.every((step) => step.done) || (hasTransactions && hidden) ? null : steps;
}
