import * as React from 'react';
import { RefreshControl, View } from 'react-native';
import { ScrollView } from '@/components/ui';
import { useAccountsWithBalance } from '@/features/accounts/api';
import { todayUnix } from '@/features/formatting/helpers';
import { useScheduledTransactions } from '@/features/scheduled-transactions/hooks';
import { useHasUserTransactions, useRecentTransactions } from '@/features/transactions/api';
import { getCurrentMonthRange } from '@/lib/date/helpers';
import { useCurrentYearMonth } from '@/lib/hooks/use-current-year-month';
import { useRefresh } from '@/lib/hooks/use-refresh';
import { useAppStore } from '@/lib/store/store';
import { defaultStyles } from '@/lib/theme/styles';
import { CategorySpendingChartCard } from './category-spending-chart-card';
import { AccountsCarousel } from './components/accounts-carousel';
import { BalanceCard } from './components/balance-card';
import { HomeHeader } from './components/home-header';
import { InsightCard } from './components/insight-card';
import { MonthBudgetCard } from './components/month-budget-card';
import { NextBillRow } from './components/next-bill-row';
import { QuickActions } from './components/quick-actions';
import { RecentActivity } from './components/recent-activity';
import { SetupChecklist } from './components/setup-checklist';
import { selectNextBill } from './helpers';

const RECENT_LIMIT = 5;

export function HomeScreen() {
  const { refreshing, onRefresh } = useRefresh();
  const homeScreenChart = useAppStore.use.homeScreenChart();
  useAppStore.use.monthStartDay();
  const { data: accounts = [], isPending: accountsPending } = useAccountsWithBalance();
  const [monthStart, monthEnd] = getCurrentMonthRange(useCurrentYearMonth());
  const { data: recent = [], isPending: recentPending } = useRecentTransactions(monthStart, monthEnd, RECENT_LIMIT);
  const { data: hasUserTransactions, isPending: existsPending } = useHasUserTransactions();
  const { data: rules = [] } = useScheduledTransactions();

  const isEmpty = hasUserTransactions === false;
  const nextBill = selectNextBill(rules, new Set(accounts.map((account) => account.id)), todayUnix());
  const isLoading = accountsPending || recentPending || existsPending;

  return (
    <ScrollView className="flex-1" style={defaultStyles.transparentBg} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View pointerEvents="none" className="absolute inset-x-0 top-0 h-85 bg-linear-to-b from-wash to-background" />
      <View className="px-5 pt-4 pb-6">
        <HomeHeader isEmpty={!isLoading && isEmpty} />
        {!isLoading && (
          <View className="mt-5 gap-6">
            {isEmpty
              ? (
                  <>
                    <BalanceCard isEmpty />
                    <SetupChecklist accountCount={accounts.length} hasTransactions={false} />
                  </>
                )
              : (
                  <>
                    <View className="gap-3">
                      <BalanceCard isEmpty={false} />
                      <MonthBudgetCard accountCount={accounts.length} />
                    </View>
                    <QuickActions />
                    <SetupChecklist accountCount={accounts.length} hasTransactions />
                    <InsightCard />
                    {homeScreenChart === 'category_spending' && <CategorySpendingChartCard />}
                    {accounts.length > 0 && <AccountsCarousel accounts={accounts} />}
                    {nextBill && <NextBillRow bill={nextBill} />}
                    {recent.length > 0 && <RecentActivity transactions={recent} />}
                  </>
                )}
          </View>
        )}
      </View>
    </ScrollView>
  );
}
