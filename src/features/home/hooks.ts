import { useCategories } from '@/features/categories/api';
import { useGlobalBudget } from '@/features/stats/hooks';
import { useAppStore } from '@/lib/store/store';
import { getSetupSteps } from './helpers';

/** The setup checklist's steps, or null when the checklist is not shown. */
export function useSetupSteps({ accountCount, hasTransactions }: { accountCount: number; hasTransactions: boolean }) {
  const profileName = useAppStore.use.profile().name;
  const hidden = useAppStore((state) => !!state.setupChecklistHidden);
  const { data: globalBudget } = useGlobalBudget();
  const { data: categories = [] } = useCategories();
  const hasBudget = !!globalBudget?.amountCents || categories.some((category) => (category.budget ?? 0) > 0);
  const steps = getSetupSteps({ profileName, hasTransactions, hasBudget, accountCount });
  return steps.every((step) => step.done) || (hasTransactions && hidden) ? null : steps;
}
