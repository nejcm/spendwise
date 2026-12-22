import type { AccountWithBalance } from '../types';
import * as React from 'react';
import { View } from 'react-native';
import { AmountText, Card, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { translate } from '@/lib/i18n';
import { useAppStore } from '@/lib/store/store';
import { allocationByType } from '../helpers';
import { ACCOUNT_TYPE_COLORS, ACCOUNT_TYPE_LABELS } from '../types';

export function NetWorthCard({ accounts }: { accounts: AccountWithBalance[] }) {
  const currency = useAppStore.use.currency();
  const total = accounts.reduce((sum, account) => sum + account.baseBalance, 0);
  const shares = React.useMemo(
    () => allocationByType(accounts).map(({ type, share }) => ({
      type,
      share,
      label: `${type === 'debt' ? translate('accounts.debts') : ACCOUNT_TYPE_LABELS[type]} ${Math.round(share * 100)}%`,
      color: type === 'debt' ? undefined : ACCOUNT_TYPE_COLORS[type],
    })),
    [accounts],
  );

  return (
    <Card variant="hero" className="gap-3.5 p-5">
      <View className="gap-1">
        <Text className="text-sm text-muted-foreground">{translate('accounts.net_worth')}</Text>
        <AmountText size="hero" value={total} currency={currency} numberOfLines={1} adjustsFontSizeToFit />
      </View>
      {shares.length > 0 && (
        <>
          <View accessible accessibilityRole="image" accessibilityLabel={shares.map(({ label }) => label).join(', ')} className="h-2.5 flex-row gap-0.75 overflow-hidden rounded-full">
            {/* Native clears the class colour when the style has an undefined backgroundColor; web ignores it. */}
            {shares.map(({ type, share, color }) => (
              <View key={type} className={cn(!color && 'bg-negative/70 dark:bg-negative')} style={{ flex: share, minWidth: 4, ...(color && { backgroundColor: color }) }} />
            ))}
          </View>
          <View className="flex-row flex-wrap gap-x-4 gap-y-1">
            {shares.map(({ type, label, color }) => (
              <View key={type} className="flex-row items-center gap-1.5">
                <View className={cn('size-2 rounded-full', !color && 'bg-negative/70 dark:bg-negative')} style={color ? { backgroundColor: color } : undefined} />
                <Text className="text-meta text-muted-foreground">{label}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </Card>
  );
}
